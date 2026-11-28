'use strict';
/**
 * ROOT OF TRUST — persistence layer
 *
 * Uses the SQLite engine bundled with Node.js (`node:sqlite`, Node >= 22.13),
 * so the platform has no native build dependencies.
 *
 *  - Schema + facility templates live in database/init.sql
 *  - Every login provisions an isolated workspace cloned from the templates
 *  - `npm run reset` deletes the database file and rebuilds it from scratch
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'database', 'root-of-trust.db');
const INIT_SQL = path.join(__dirname, '..', 'database', 'init.sql');

const HISTORY_POINTS = 24;              // baseline readings per sensor
const HISTORY_INTERVAL_MS = 20 * 60e3;  // 20 minutes between baseline readings
const WORKSPACE_TTL_MS = 12 * 3600e3;   // idle workspaces are purged after 12h

let db = null;

// ---------------------------------------------------------------------------
//  Password hashing (scrypt)
// ---------------------------------------------------------------------------
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(String(password), salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

// ---------------------------------------------------------------------------
//  Bootstrap
// ---------------------------------------------------------------------------
function open({ reset = false } = {}) {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  if (reset) {
    for (const suffix of ['', '-journal', '-wal', '-shm']) {
      if (fs.existsSync(DB_PATH + suffix)) fs.rmSync(DB_PATH + suffix);
    }
  }
  db = new DatabaseSync(DB_PATH);
  db.exec(fs.readFileSync(INIT_SQL, 'utf8'));
  seedUsers();
  return db;
}

function get() {
  return db || open();
}

/**
 * Staff accounts. Only the night-shift operator account is issued to
 * contractors; agronomy and administrator credentials are generated randomly
 * at first boot and never leave the server.
 */
function seedUsers() {
  const accounts = [
    { username: 'operator.kestrel', display_name: 'R. Kestrel',       role: 'operator',      clearance: 'L1', department: 'Night Shift Operations', password: 'Greenhouse#2026' },
    { username: 'agr.lindqvist',    display_name: 'Dr. E. Lindqvist', role: 'agronomist',    clearance: 'L3', department: 'Agronomy & Genetics',    password: null },
    { username: 'sys.root',         display_name: 'Platform Root',    role: 'administrator', clearance: 'L4', department: 'Infrastructure',         password: null },
  ];
  const exists = db.prepare('SELECT 1 FROM users WHERE username = ?');
  const insert = db.prepare(`INSERT INTO users (username, display_name, role, clearance, department, password_hash, created_at)
                             VALUES (?, ?, ?, ?, ?, ?, ?)`);
  for (const a of accounts) {
    if (exists.get(a.username)) continue;
    const pw = a.password || crypto.randomBytes(24).toString('base64url');
    insert.run(a.username, a.display_name, a.role, a.clearance, a.department, hashPassword(pw), Date.now());
  }
}

// ---------------------------------------------------------------------------
//  Workspaces
// ---------------------------------------------------------------------------

/** Small deterministic PRNG so every fresh workspace has identical history. */
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * Clone the facility templates into a brand new, private workspace.
 * Baseline telemetry ends 20 minutes before provisioning time.
 */
function createWorkspace(userId) {
  const conn = get();
  const id = crypto.randomUUID();
  const now = Date.now();

  conn.exec('BEGIN');
  try {
    conn.prepare('INSERT INTO workspaces (id, user_id, created_at, last_active) VALUES (?, ?, ?, ?)').run(id, userId, now, now);

    conn.prepare(`
      INSERT INTO plots (workspace_id, code, name, crop, zone, area_m2, owner_username, custodian_username,
                         classification, vault_linked, growth_stage, planted_at, moisture_min, moisture_max,
                         ph_min, ph_max, nitrogen_min, requires_reference, description)
      SELECT ?, code, name, crop, zone, area_m2, owner_username, custodian_username,
             classification, vault_linked, growth_stage, ? - planted_days_ago * 86400000, moisture_min, moisture_max,
             ph_min, ph_max, nitrogen_min, requires_reference, description
      FROM tpl_plots`).run(id, now);

    conn.prepare(`
      INSERT INTO sensors (workspace_id, sensor_id, plot_code, model, firmware, calibration_class, last_seq, status)
      SELECT ?, sensor_id, plot_code, model, firmware, calibration_class, last_seq, status FROM tpl_sensors`).run(id);

    const sensors = conn.prepare(`
      SELECT s.sensor_id, s.plot_code, s.calibration_class, s.last_seq, p.moisture_base, p.ph_base,
             p.nitrogen_base, p.temp_base, p.humidity_base
      FROM tpl_sensors s JOIN tpl_profiles p ON p.plot_code = s.plot_code
      ORDER BY s.sensor_id`).all();

    const insertReading = conn.prepare(`
      INSERT INTO telemetry (workspace_id, plot_code, sensor_id, seq, captured_at, moisture, ph, nitrogen,
                             temperature, humidity, source_class, manifest_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`);

    sensors.forEach((s, idx) => {
      const rand = mulberry32(1000 + idx * 7919);
      const offset = idx * 37e3; // stagger sensors by a few seconds
      for (let i = HISTORY_POINTS - 1; i >= 0; i--) {
        const phase = (HISTORY_POINTS - i) / 4;
        const capturedAt = now - HISTORY_INTERVAL_MS * (i + 1) - offset;
        insertReading.run(
          id, s.plot_code, s.sensor_id, s.last_seq - i, capturedAt,
          round(s.moisture_base + Math.sin(phase) * 3.2 + (rand() - 0.5) * 2.4, 1),
          round(s.ph_base + Math.cos(phase * 0.7) * 0.08 + (rand() - 0.5) * 0.06, 2),
          round(s.nitrogen_base + Math.sin(phase * 0.5) * 6 + (rand() - 0.5) * 5, 1),
          round(s.temp_base + Math.sin(phase * 0.9) * 1.4 + (rand() - 0.5) * 0.6, 1),
          round(s.humidity_base + Math.cos(phase) * 4 + (rand() - 0.5) * 2, 1),
          s.calibration_class
        );
      }
    });

    const log = conn.prepare('INSERT INTO activity (workspace_id, ts, level, category, message) VALUES (?, ?, ?, ?, ?)');
    log.run(id, now - 5400e3, 'info',    'SYSTEM',    'Nightly firmware attestation completed for 9 probes');
    log.run(id, now - 3900e3, 'warn',    'SENSOR',    'VD-SN-0302 placed into MAINTENANCE (drift > 4%)');
    log.run(id, now - 2700e3, 'info',    'HARVEST',   'GH-07 Genesis Seed Reserve entered maturation window');
    log.run(id, now - 1800e3, 'alert',   'TELEMETRY', 'GH-07 nitrogen below seal threshold (141 ppm < 180 ppm)');
    log.run(id, now - 600e3,  'info',    'SYNC',      'Edge gateway VD-GW-02 synchronised 214 telemetry frames');
    log.run(id, now,          'success', 'AUTH',      'Operator workspace provisioned');

    conn.exec('COMMIT');
  } catch (err) {
    conn.exec('ROLLBACK');
    throw err;
  }
  return id;
}

function logActivity(workspaceId, level, category, message) {
  get().prepare('INSERT INTO activity (workspace_id, ts, level, category, message) VALUES (?, ?, ?, ?, ?)')
    .run(workspaceId, Date.now(), level, category, message);
}

function deleteWorkspace(workspaceId) {
  get().prepare('DELETE FROM workspaces WHERE id = ?').run(workspaceId);
}

/** Remove expired sessions and idle workspaces. */
function purgeStale() {
  const conn = get();
  const now = Date.now();
  conn.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  conn.prepare(`DELETE FROM workspaces WHERE last_active < ? AND id NOT IN (SELECT workspace_id FROM sessions)`)
    .run(now - WORKSPACE_TTL_MS);
}

module.exports = {
  open, get, hashPassword, verifyPassword,
  createWorkspace, deleteWorkspace, logActivity, purgeStale,
};

// `node src/database.js --reset` rebuilds the database from init.sql
if (require.main === module) {
  const reset = process.argv.includes('--reset');
  open({ reset });
  console.log(`[database] ${reset ? 'Reset and re-initialised' : 'Initialised'}: ${DB_PATH}`);
}
