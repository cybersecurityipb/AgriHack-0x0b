'use strict';
/**
 * Telemetry routes
 *   GET  /api/telemetry/sensors
 *   POST /api/telemetry/import     — manifest ingestion pipeline
 *   GET  /api/telemetry/history    — ?plot=GH-01&sensor=VD-SN-0101&limit=48
 *   GET  /api/telemetry/manifests  — manifest submission log
 */
const crypto = require('crypto');
const express = require('express');
const database = require('../database');
const { ok, fail, requireAuth, rateLimit } = require('../middleware');
const { validateManifest } = require('../services/manifest-validator');
const { processManifest, ProcessingError } = require('../services/telemetry-processor');

const router = express.Router();
router.use(requireAuth);

router.get('/sensors', (req, res) => {
  const db = database.get();
  const ws = req.session.workspaceId;
  const rows = db.prepare(`
    SELECT s.sensor_id, s.plot_code, s.model, s.firmware, s.calibration_class, s.last_seq, s.status,
           p.name AS plot_name, p.owner_username,
           (SELECT MAX(captured_at) FROM telemetry t WHERE t.workspace_id = s.workspace_id AND t.sensor_id = s.sensor_id) AS last_seen
    FROM sensors s JOIN plots p ON p.workspace_id = s.workspace_id AND p.code = s.plot_code
    WHERE s.workspace_id = ? ORDER BY s.sensor_id`).all(ws);
  return ok(res, rows.map((r) => ({
    id: r.sensor_id, plot: r.plot_code, plotName: r.plot_name, model: r.model, firmware: r.firmware,
    calibrationClass: r.calibration_class, lastSequence: r.last_seq, status: r.status,
    lastSeen: r.last_seen ? new Date(r.last_seen).toISOString() : null,
    writable: r.owner_username === req.user.username,
  })));
});

/**
 * Manifest ingestion pipeline.
 *
 * The body is received as raw text (see app.js) so that the validator and the
 * processor each decode the exact bytes sent by the gateway:
 *
 *     raw body ──► manifest-validator (VD-CMS canonical decoder) ──► verdict
 *        └──────► telemetry-processor (JSON.parse)               ──► telemetry
 */
router.post('/import', rateLimit({ windowMs: 60e3, max: 60 }), (req, res) => {
  const db = database.get();
  const ws = req.session.workspaceId;
  const rawBody = typeof req.body === 'string' ? req.body : '';
  const digest = crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 16);
  const ctx = { db, workspaceId: ws, user: req.user };

  const logManifest = (status, ref, plot, sensor, readings, detail) => db.prepare(`
    INSERT INTO manifests (workspace_id, manifest_ref, submitted_at, plot_code, sensor_id, readings, status, digest, detail)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(ws, ref || 'UNREFERENCED', Date.now(), plot || null, sensor || null, readings || 0, status, digest, detail);

  // Stage 1 — validation gate
  const verdict = validateManifest(rawBody, ctx);
  if (!verdict.valid) {
    logManifest('REJECTED', null, null, null, 0, `${verdict.code}: ${verdict.errors[0]}`);
    database.logActivity(ws, 'warn', 'MANIFEST', `Manifest rejected by validator (${verdict.code})`);
    return fail(res, verdict.status, verdict.code, 'Manifest failed validation', verdict.errors);
  }

  // Stage 2 — telemetry processing
  try {
    const result = processManifest(rawBody, ctx);
    logManifest('ACCEPTED', result.manifest_ref, result.plot_id, result.sensor_id, result.readings_ingested,
      `${result.readings_ingested} reading(s) · ${result.source_class} grade · seq head ${result.sequence_head}`);
    database.logActivity(ws, 'success', 'TELEMETRY',
      `${result.readings_ingested} reading(s) ingested for ${result.plot_id} via ${result.sensor_id}`);
    return ok(res, { validation: verdict.summary, processing: result }, 201);
  } catch (err) {
    if (err instanceof ProcessingError) {
      logManifest('REJECTED', verdict.summary.manifest_ref, null, null, 0, `${err.code}: ${err.message}`);
      database.logActivity(ws, 'warn', 'TELEMETRY', `Processing aborted (${err.code})`);
      return fail(res, err.status, err.code, err.message);
    }
    throw err;
  }
});

router.get('/history', (req, res) => {
  const db = database.get();
  const ws = req.session.workspaceId;
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 48, 1), 200);
  const where = ['workspace_id = ?'];
  const params = [ws];
  if (req.query.plot) { where.push('plot_code = ?'); params.push(String(req.query.plot)); }
  if (req.query.sensor) { where.push('sensor_id = ?'); params.push(String(req.query.sensor)); }
  const rows = db.prepare(`
    SELECT plot_code, sensor_id, seq, captured_at, moisture, ph, nitrogen, temperature, humidity, source_class, manifest_id
    FROM telemetry WHERE ${where.join(' AND ')} ORDER BY captured_at DESC, id DESC LIMIT ?`).all(...params, limit);
  return ok(res, rows.map((r) => ({
    plot: r.plot_code, sensor: r.sensor_id, seq: r.seq, capturedAt: new Date(r.captured_at).toISOString(),
    moisture: r.moisture, ph: r.ph, nitrogen: r.nitrogen, temperature: r.temperature, humidity: r.humidity,
    sourceClass: r.source_class, manifest: r.manifest_id,
  })));
});

router.get('/manifests', (req, res) => {
  const rows = database.get().prepare(`
    SELECT manifest_ref, submitted_at, plot_code, sensor_id, readings, status, digest, detail
    FROM manifests WHERE workspace_id = ? ORDER BY id DESC LIMIT 50`).all(req.session.workspaceId);
  return ok(res, rows.map((r) => ({
    ref: r.manifest_ref, submittedAt: new Date(r.submitted_at).toISOString(), plot: r.plot_code, sensor: r.sensor_id,
    readings: r.readings, status: r.status, digest: r.digest, detail: r.detail,
  })));
});

module.exports = router;
