'use strict';
/**
 * Harvest + vault + workspace routes
 *   POST /api/harvest/request   { "plot_id": "GH-01" }
 *   GET  /api/harvest/status
 *   GET  /api/vault
 *   GET  /api/overview
 *   GET  /api/activity
 *   POST /api/workspace/reset
 */
const express = require('express');
const database = require('../database');
const { ok, fail, requireAuth } = require('../middleware');
const { evaluateReadiness, requestHarvest, HarvestError } = require('../services/harvest-service');

const harvestRouter = express.Router();
const vaultRouter = express.Router();
const systemRouter = express.Router();
harvestRouter.use(requireAuth);
vaultRouter.use(requireAuth);
systemRouter.use(requireAuth);

// ---------------------------------------------------------------------------
//  Harvest
// ---------------------------------------------------------------------------
harvestRouter.post('/request', (req, res) => {
  const plotId = req.body && req.body.plot_id;
  if (typeof plotId !== 'string') return fail(res, 400, 'INVALID_REQUEST', 'plot_id is required');
  const db = database.get();
  const ws = req.session.workspaceId;
  try {
    const report = requestHarvest(db, ws, req.user, plotId);
    database.logActivity(ws, report.status === 'APPROVED' ? 'success' : 'warn', 'HARVEST',
      `Harvest request for ${report.plot_id} ${report.status.toLowerCase()}`);
    if (report.vault_sealed) database.logActivity(ws, 'success', 'VAULT', 'Harvest output sealed — Secure Harvest Vault released');
    return ok(res, report, report.status === 'APPROVED' ? 201 : 200);
  } catch (err) {
    if (err instanceof HarvestError) return fail(res, err.status, err.code, err.message);
    throw err;
  }
});

harvestRouter.get('/status', (req, res) => {
  const db = database.get();
  const ws = req.session.workspaceId;
  const plots = db.prepare('SELECT * FROM plots WHERE workspace_id = ? AND (custodian_username = ? OR owner_username = ?) ORDER BY code')
    .all(ws, req.user.username, req.user.username);
  const requests = db.prepare('SELECT id, plot_code, requested_at, status, report FROM harvest_requests WHERE workspace_id = ? ORDER BY id DESC LIMIT 25').all(ws);
  return ok(res, {
    plots: plots.map((p) => {
      const ev = evaluateReadiness(db, ws, p);
      return {
        id: p.code, name: p.name, crop: p.crop, classification: p.classification, vaultLinked: Boolean(p.vault_linked),
        harvestStatus: p.harvest_status, custodian: p.custodian_username === req.user.username,
        ready: ev.ready, checks: ev.checks,
      };
    }),
    requests: requests.map((r) => ({
      id: r.id, plot: r.plot_code, requestedAt: new Date(r.requested_at).toISOString(), status: r.status, report: JSON.parse(r.report),
    })),
  });
});

// ---------------------------------------------------------------------------
//  Secure Harvest Vault
// ---------------------------------------------------------------------------
vaultRouter.get('/', (req, res) => {
  const ws = database.get().prepare('SELECT vault_unlocked, unlocked_at FROM workspaces WHERE id = ?').get(req.session.workspaceId);
  const base = {
    vault: 'VD-SHV-01 · Secure Harvest Vault',
    classification: 'RESTRICTED // GERMPLASM',
    linkedPlot: 'GH-07',
    requirements: [
      'Approved harvest of the vault-linked plot',
      'Reference-grade telemetry provenance',
      'Current, contiguous sensor sequence',
      'Nutrient maturity above seal threshold',
    ],
  };
  if (!ws || !ws.vault_unlocked) return ok(res, { ...base, locked: true });
  return ok(res, {
    ...base,
    locked: false,
    unlockedAt: new Date(ws.unlocked_at).toISOString(),
    secret: process.env.FLAG || 'agrihack{flag_not_configured}',
  });
});

// ---------------------------------------------------------------------------
//  Overview / activity / workspace
// ---------------------------------------------------------------------------
systemRouter.get('/overview', (req, res) => {
  const db = database.get();
  const ws = req.session.workspaceId;
  const plots = db.prepare('SELECT * FROM plots WHERE workspace_id = ?').all(ws);
  const env = db.prepare(`
    SELECT AVG(moisture) AS moisture, AVG(ph) AS ph, AVG(nitrogen) AS nitrogen, AVG(temperature) AS temperature, AVG(humidity) AS humidity
    FROM telemetry WHERE workspace_id = ? AND captured_at > ?`).get(ws, Date.now() - 3 * 3600e3);
  const sensors = db.prepare(`SELECT status, COUNT(*) AS n FROM sensors WHERE workspace_id = ? GROUP BY status`).all(ws);
  const frames = db.prepare('SELECT COUNT(*) AS n FROM telemetry WHERE workspace_id = ?').get(ws).n;
  const lastSync = db.prepare('SELECT MAX(captured_at) AS t FROM telemetry WHERE workspace_id = ?').get(ws).t;
  const trend = db.prepare(`
    SELECT (captured_at / 1200000) AS bucket, AVG(moisture) AS moisture, AVG(temperature) AS temperature, AVG(humidity) AS humidity
    FROM telemetry WHERE workspace_id = ? AND manifest_id IS NULL GROUP BY bucket ORDER BY bucket DESC LIMIT 24`).all(ws).reverse();
  const vault = db.prepare('SELECT vault_unlocked FROM workspaces WHERE id = ?').get(ws);

  return ok(res, {
    environment: env,
    plots: {
      total: plots.length,
      ready: plots.filter((p) => evaluateReadiness(db, ws, p).ready).length,
      scheduled: plots.filter((p) => p.harvest_status === 'SCHEDULED').length,
      areaM2: plots.reduce((a, p) => a + p.area_m2, 0),
    },
    sensors: Object.fromEntries(sensors.map((s) => [s.status, s.n])),
    telemetry: { frames, lastSync: lastSync ? new Date(lastSync).toISOString() : null },
    trend: trend.map((t) => ({ t: new Date(t.bucket * 1200000).toISOString(), moisture: t.moisture, temperature: t.temperature, humidity: t.humidity })),
    vaultLocked: !vault.vault_unlocked,
  });
});

systemRouter.get('/activity', (req, res) => {
  const rows = database.get().prepare('SELECT ts, level, category, message FROM activity WHERE workspace_id = ? ORDER BY id DESC LIMIT 30')
    .all(req.session.workspaceId);
  return ok(res, rows.map((r) => ({ ...r, ts: new Date(r.ts).toISOString() })));
});

/** Discard this session's workspace and provision a fresh one. */
systemRouter.post('/workspace/reset', (req, res) => {
  const db = database.get();
  const oldWs = req.session.workspaceId;
  const newWs = database.createWorkspace(req.user.id);
  db.prepare('UPDATE sessions SET workspace_id = ? WHERE id = ?').run(newWs, req.session.id);
  database.deleteWorkspace(oldWs);
  database.logActivity(newWs, 'info', 'SYSTEM', 'Workspace reset to facility baseline');
  return ok(res, { workspace: newWs });
});

module.exports = { harvestRouter, vaultRouter, systemRouter };
