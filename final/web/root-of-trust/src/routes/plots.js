'use strict';
/**
 * Plot routes
 *   GET /api/plots       — facility plot registry
 *   GET /api/plots/:id   — plot detail with sensors, thresholds and readiness
 */
const express = require('express');
const database = require('../database');
const { ok, fail, requireAuth } = require('../middleware');
const { evaluateReadiness } = require('../services/harvest-service');

const router = express.Router();
router.use(requireAuth);

function latestReading(db, ws, code) {
  return db.prepare(`SELECT sensor_id, seq, captured_at, moisture, ph, nitrogen, temperature, humidity, source_class
                     FROM telemetry WHERE workspace_id = ? AND plot_code = ? ORDER BY captured_at DESC, id DESC LIMIT 1`).get(ws, code);
}

function shape(plot, user) {
  return {
    id: plot.code,
    name: plot.name,
    crop: plot.crop,
    zone: plot.zone,
    areaM2: plot.area_m2,
    classification: plot.classification,
    growthStage: plot.growth_stage,
    plantedAt: new Date(plot.planted_at).toISOString(),
    owner: plot.owner_username,
    custodian: plot.custodian_username,
    vaultLinked: Boolean(plot.vault_linked),
    harvestStatus: plot.harvest_status,
    access: {
      telemetryWrite: plot.owner_username === user.username,
      harvestCustody: plot.custodian_username === user.username,
    },
  };
}

router.get('/', (req, res) => {
  const db = database.get();
  const ws = req.session.workspaceId;
  const plots = db.prepare('SELECT * FROM plots WHERE workspace_id = ? ORDER BY code').all(ws);
  const sensorCount = db.prepare('SELECT COUNT(*) AS n FROM sensors WHERE workspace_id = ? AND plot_code = ?');
  return ok(res, plots.map((p) => {
    const evaluation = evaluateReadiness(db, ws, p);
    return {
      ...shape(p, req.user),
      sensors: sensorCount.get(ws, p.code).n,
      latest: latestReading(db, ws, p.code) || null,
      readiness: {
        ready: evaluation.ready,
        score: Math.round((evaluation.checks.filter((c) => c.passed).length / evaluation.checks.length) * 100),
      },
    };
  }));
});

router.get('/:id', (req, res) => {
  const db = database.get();
  const ws = req.session.workspaceId;
  const plot = db.prepare('SELECT * FROM plots WHERE workspace_id = ? AND code = ?').get(ws, req.params.id);
  if (!plot) return fail(res, 404, 'UNKNOWN_PLOT', `Plot ${req.params.id} does not exist`);

  const sensors = db.prepare('SELECT sensor_id, model, firmware, calibration_class, last_seq, status FROM sensors WHERE workspace_id = ? AND plot_code = ? ORDER BY sensor_id')
    .all(ws, plot.code);
  const evaluation = evaluateReadiness(db, ws, plot);

  return ok(res, {
    ...shape(plot, req.user),
    description: plot.description,
    thresholds: {
      moisture: [plot.moisture_min, plot.moisture_max],
      ph: [plot.ph_min, plot.ph_max],
      nitrogenMin: plot.nitrogen_min,
      requiresReference: Boolean(plot.requires_reference),
    },
    sensors: sensors.map((s) => ({
      id: s.sensor_id, model: s.model, firmware: s.firmware,
      calibrationClass: s.calibration_class, lastSequence: s.last_seq, status: s.status,
    })),
    latest: latestReading(db, ws, plot.code) || null,
    readiness: evaluation,
  });
});

module.exports = router;
