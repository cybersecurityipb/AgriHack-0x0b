'use strict';
/**
 * ROOT OF TRUST — HTTP middleware
 *
 * Sessions are opaque random identifiers stored server-side in SQLite.
 * The cookie value is `<sessionId>.<hmac>` signed with SESSION_SECRET.
 */
const crypto = require('crypto');
const database = require('./database');

const COOKIE_NAME = 'rot_session';
const SESSION_TTL_MS = 8 * 3600e3;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// ---------------------------------------------------------------------------
//  Response helpers — every API response uses the same envelope
// ---------------------------------------------------------------------------
function ok(res, data, status = 200) {
  return res.status(status).json({ ok: true, data });
}

function fail(res, status, code, message, details) {
  const error = { code, message };
  if (details !== undefined) error.details = details;
  return res.status(status).json({ ok: false, error });
}

// ---------------------------------------------------------------------------
//  Cookie signing
// ---------------------------------------------------------------------------
function sign(value) {
  const mac = crypto.createHmac('sha256', SESSION_SECRET).update(value).digest('base64url');
  return `${value}.${mac}`;
}

function unsign(signed) {
  if (typeof signed !== 'string') return null;
  const idx = signed.lastIndexOf('.');
  if (idx < 1) return null;
  const value = signed.slice(0, idx);
  const expected = Buffer.from(sign(value));
  const actual = Buffer.from(signed);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual) ? value : null;
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (k) out[k] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// ---------------------------------------------------------------------------
//  Session lifecycle
// ---------------------------------------------------------------------------
function startSession(res, userId, secure) {
  const db = database.get();
  const sessionId = crypto.randomBytes(24).toString('base64url');
  const workspaceId = database.createWorkspace(userId);
  const now = Date.now();
  db.prepare('INSERT INTO sessions (id, user_id, workspace_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(sessionId, userId, workspaceId, now, now + SESSION_TTL_MS);
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(sign(sessionId))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_MS / 1000}${secure ? '; Secure' : ''}`);
  return { sessionId, workspaceId };
}

function endSession(req, res) {
  if (req.session) {
    database.get().prepare('DELETE FROM sessions WHERE id = ?').run(req.session.id);
    database.deleteWorkspace(req.session.workspaceId);
  }
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

/** Attaches req.session / req.user when a valid session cookie is present. */
function loadSession(req, _res, next) {
  const raw = parseCookies(req.headers.cookie)[COOKIE_NAME];
  const sessionId = unsign(raw);
  if (!sessionId) return next();

  const db = database.get();
  const row = db.prepare(`
    SELECT s.id, s.workspace_id, s.expires_at, u.id AS user_id, u.username, u.display_name, u.role, u.clearance, u.department
    FROM sessions s JOIN users u ON u.id = s.user_id
    JOIN workspaces w ON w.id = s.workspace_id
    WHERE s.id = ?`).get(sessionId);
  if (!row || row.expires_at < Date.now()) return next();

  req.session = { id: row.id, workspaceId: row.workspace_id };
  req.user = {
    id: row.user_id, username: row.username, displayName: row.display_name,
    role: row.role, clearance: row.clearance, department: row.department,
  };
  db.prepare('UPDATE workspaces SET last_active = ? WHERE id = ?').run(Date.now(), row.workspace_id);
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return fail(res, 401, 'UNAUTHENTICATED', 'Authentication required');
  next();
}

/** Static pages (other than login) redirect to /login when not signed in. */
function requirePageAuth(req, res, next) {
  if (!req.user) return res.redirect('/login');
  next();
}

// ---------------------------------------------------------------------------
//  Hardening
// ---------------------------------------------------------------------------
function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'");
  next();
}

/** Minimal fixed-window rate limiter keyed by IP (no external dependency). */
function rateLimit({ windowMs, max }) {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, res, next) => {
    const key = req.ip;
    const count = (hits.get(key) || 0) + 1;
    hits.set(key, count);
    if (count > max) return fail(res, 429, 'RATE_LIMITED', 'Too many requests, slow down');
    next();
  };
}

module.exports = {
  ok, fail, loadSession, requireAuth, requirePageAuth, startSession, endSession,
  securityHeaders, rateLimit,
};
