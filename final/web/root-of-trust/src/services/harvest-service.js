'use strict';
/**
 * ROOT OF TRUST — Harvest Service
 * --------------------------------------------------------------------------
 * Computes harvest readiness exclusively from server-side telemetry and
 * records harvest decisions. Clients can only *ask* for a harvest; they can
 * never set readiness directly.
 *
 * Readiness is evaluated over the "decision window": the three most recent
 * telemetry readings recorded for the plot.
 */

const WINDOW_SIZE = 3;
const FRESHNESS_MS = 15 * 60e3;   // newest reading must be < 15 min old
const WINDOW_SPAN_MS = 60 * 60e3; // whole window must fall inside 60 min

const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const fmt = (v, d = 1) => Number(v).toFixed(d);

/**
 * Pure readiness evaluation (no side effects).
 * @returns {{ ready: boolean, checks: Array<{id, label, passed, detail}>, window: object[] }}
 */
function evaluateReadiness(db, workspaceId, plot, now = Date.now()) {
  const window = db.prepare(`
    SELECT sensor_id, seq, captured_at, moisture, ph, nitrogen, source_class, manifest_id
    FROM telemetry WHERE workspace_id = ? AND plot_code = ?
    ORDER BY captured_at DESC, id DESC LIMIT ?`).all(workspaceId, plot.code, WINDOW_SIZE);

  const checks = [];
  const add = (id, label, passed, detail) => checks.push({ id, label, passed: Boolean(passed), detail });

  const full = window.length === WINDOW_SIZE;
  add('WINDOW', 'Decision window populated', full, `${window.length}/${WINDOW_SIZE} readings available`);

  if (full) {
    const newest = window[0].captured_at;
    const oldest = window[WINDOW_SIZE - 1].captured_at;
    add('FRESHNESS', 'Telemetry is current',
      now - newest <= FRESHNESS_MS && newest - oldest <= WINDOW_SPAN_MS,
      `newest ${Math.round((now - newest) / 60e3)} min ago, window spans ${Math.round((newest - oldest) / 60e3)} min`);

    const sameSensor = window.every((r) => r.sensor_id === window[0].sensor_id);
    const contiguous = window.every((r, i) => i === 0 || window[i - 1].seq - r.seq === 1);
    add('CHAIN', 'Contiguous single-probe sequence', sameSensor && contiguous,
      `${[...new Set(window.map((r) => r.sensor_id))].join(', ')} · seq ${window.map((r) => r.seq).reverse().join(' → ')}`);

    const moisture = avg(window.map((r) => r.moisture));
    add('MOISTURE', 'Soil moisture in harvest band', moisture >= plot.moisture_min && moisture <= plot.moisture_max,
      `avg ${fmt(moisture)}% (target ${plot.moisture_min}–${plot.moisture_max}%)`);

    add('PH', 'Soil pH stable in band', window.every((r) => r.ph >= plot.ph_min && r.ph <= plot.ph_max),
      `${window.map((r) => fmt(r.ph, 2)).join(' / ')} (target ${plot.ph_min}–${plot.ph_max})`);

    add('NITROGEN', 'Nutrient maturity reached', window.every((r) => r.nitrogen >= plot.nitrogen_min),
      `min ${fmt(Math.min(...window.map((r) => r.nitrogen)))} ppm (required ≥ ${plot.nitrogen_min} ppm)`);

    if (plot.requires_reference) {
      add('PROVENANCE', 'Reference-grade provenance', window.every((r) => r.source_class === 'reference'),
        `classes: ${window.map((r) => r.source_class).join(', ')} (reference required for ${plot.classification})`);
    }
  }

  return { ready: checks.every((c) => c.passed), checks, window };
}

class HarvestError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

/**
 * Submit a harvest request. Approved requests on vault-linked plots seal the
 * harvest output into the Secure Harvest Vault for this workspace.
 */
function requestHarvest(db, workspaceId, user, plotCode) {
  const plot = db.prepare('SELECT * FROM plots WHERE workspace_id = ? AND code = ?').get(workspaceId, String(plotCode));
  if (!plot) throw new HarvestError(404, 'UNKNOWN_PLOT', `Plot ${plotCode} does not exist`);
  if (plot.custodian_username !== user.username) {
    throw new HarvestError(403, 'NOT_CUSTODIAN', `You are not the harvest custodian of ${plot.code}`);
  }
  if (plot.harvest_status === 'SCHEDULED') {
    throw new HarvestError(409, 'ALREADY_SCHEDULED', `Harvest for ${plot.code} is already scheduled`);
  }

  const evaluation = evaluateReadiness(db, workspaceId, plot);
  const status = evaluation.ready ? 'APPROVED' : 'DENIED';
  const report = {
    plot_id: plot.code,
    plot_name: plot.name,
    classification: plot.classification,
    status,
    checks: evaluation.checks,
    vault_sealed: Boolean(evaluation.ready && plot.vault_linked),
  };

  db.exec('BEGIN');
  try {
    db.prepare('INSERT INTO harvest_requests (workspace_id, plot_code, requested_at, status, report) VALUES (?, ?, ?, ?, ?)')
      .run(workspaceId, plot.code, Date.now(), status, JSON.stringify(report));
    if (evaluation.ready) {
      db.prepare("UPDATE plots SET harvest_status = 'SCHEDULED' WHERE workspace_id = ? AND code = ?").run(workspaceId, plot.code);
      if (plot.vault_linked) {
        db.prepare('UPDATE workspaces SET vault_unlocked = 1, unlocked_at = ? WHERE id = ?').run(Date.now(), workspaceId);
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return report;
}

module.exports = { evaluateReadiness, requestHarvest, HarvestError, WINDOW_SIZE };
