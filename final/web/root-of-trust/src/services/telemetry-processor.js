'use strict';
/**
 * ROOT OF TRUST — Telemetry Processing Module
 * --------------------------------------------------------------------------
 * Receives manifests that have already passed the validation gate and turns
 * them into telemetry rows. Processing runs on the ORIGINAL request body so
 * this module stays independent of the validator's internal representation
 * (see routes/telemetry.js).
 *
 * The processor uses the platform-standard JSON.parse() decoder.
 *
 * Responsibilities:
 *   - resolve the target plot and sensor
 *   - derive the data-quality class of the batch (field / reference)
 *   - enforce replay protection on sequence numbers
 *   - enforce timestamp sanity
 *   - persist readings and advance the sensor sequence counter
 */
const crypto = require('crypto');

const MAX_FUTURE_SKEW_MS = 2 * 60e3;   // gateway clocks may drift slightly ahead
const MAX_BACKFILL_MS = 24 * 3600e3;   // older frames belong to the archive service

class ProcessingError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/**
 * Data-quality class of a batch.
 * A batch is reference-grade only when the manifest declares a reference
 * calibration AND the physical probe is a reference instrument; a field
 * probe can never be upgraded by paperwork alone.
 */
function deriveSourceClass(declaredClass, sensor) {
  return declaredClass === 'reference' && sensor.calibration_class === 'reference' ? 'reference' : 'field';
}

/**
 * @param {string} rawBody  untouched request body (already validated)
 * @param {object} ctx      { db, workspaceId, user }
 */
function processManifest(rawBody, ctx) {
  const { db, workspaceId } = ctx;
  const manifest = JSON.parse(rawBody);
  const now = Date.now();

  const plot = db.prepare('SELECT * FROM plots WHERE workspace_id = ? AND code = ?').get(workspaceId, String(manifest.plot_id));
  if (!plot) throw new ProcessingError(404, 'UNKNOWN_PLOT', `Plot ${manifest.plot_id} does not exist`);

  const sensor = db.prepare('SELECT * FROM sensors WHERE workspace_id = ? AND sensor_id = ? AND plot_code = ?')
    .get(workspaceId, String(manifest.sensor_id), plot.code);
  if (!sensor) throw new ProcessingError(422, 'SENSOR_NOT_FOUND', `Sensor ${manifest.sensor_id} not found in ${plot.code}`);

  const sourceClass = deriveSourceClass(manifest.calibration && manifest.calibration.class, sensor);
  const readings = Array.isArray(manifest.readings) ? manifest.readings : [];
  if (readings.length === 0) throw new ProcessingError(400, 'NO_READINGS', 'Manifest contains no readings');

  // Normalise + replay protection --------------------------------------------
  let lastSeq = sensor.last_seq;
  const rows = readings.map((r, i) => {
    const seq = Number(r && r.seq);
    if (!Number.isInteger(seq) || seq <= lastSeq) {
      throw new ProcessingError(409, 'SEQUENCE_REPLAY', `readings[${i}] sequence ${r && r.seq} is not after ${lastSeq} for ${sensor.sensor_id}`);
    }
    lastSeq = seq;

    const capturedAt = Date.parse(r.captured_at);
    if (Number.isNaN(capturedAt)) throw new ProcessingError(400, 'BAD_TIMESTAMP', `readings[${i}].captured_at is invalid`);
    if (capturedAt > now + MAX_FUTURE_SKEW_MS) throw new ProcessingError(422, 'FUTURE_TIMESTAMP', `readings[${i}] is timestamped in the future`);
    if (capturedAt < now - MAX_BACKFILL_MS) throw new ProcessingError(422, 'STALE_TIMESTAMP', `readings[${i}] is older than 24h`);

    const moisture = num(r.moisture), ph = num(r.ph), nitrogen = num(r.nitrogen);
    if (moisture === null || ph === null || nitrogen === null) {
      throw new ProcessingError(400, 'INCOMPLETE_READING', `readings[${i}] is missing moisture, ph or nitrogen`);
    }
    return {
      seq, capturedAt, moisture, ph, nitrogen,
      temperature: num(r.temperature), humidity: num(r.humidity),
    };
  });

  // Persist ------------------------------------------------------------------
  const manifestRef = String(manifest.manifest_ref);
  const insert = db.prepare(`
    INSERT INTO telemetry (workspace_id, plot_code, sensor_id, seq, captured_at, moisture, ph, nitrogen,
                           temperature, humidity, source_class, manifest_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  db.exec('BEGIN');
  try {
    for (const row of rows) {
      insert.run(workspaceId, plot.code, sensor.sensor_id, row.seq, row.capturedAt, row.moisture, row.ph,
        row.nitrogen, row.temperature, row.humidity, sourceClass, manifestRef);
    }
    db.prepare('UPDATE sensors SET last_seq = ? WHERE workspace_id = ? AND sensor_id = ?').run(lastSeq, workspaceId, sensor.sensor_id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    manifest_ref: manifestRef,
    plot_id: plot.code,
    sensor_id: sensor.sensor_id,
    source_class: sourceClass,
    readings_ingested: rows.length,
    sequence_head: lastSeq,
    digest: crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 16),
  };
}

module.exports = { processManifest, deriveSourceClass, ProcessingError };
