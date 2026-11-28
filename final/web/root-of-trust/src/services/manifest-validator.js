'use strict';
/**
 * ROOT OF TRUST — Manifest Validation Module
 * --------------------------------------------------------------------------
 * Implements the Verdant Canonical Manifest Specification (VD-CMS v2).
 *
 * The validator deliberately does NOT use JSON.parse(). Manifests arrive from
 * edge gateways that may append fields while relaying, so VD-CMS §4.2 states:
 *
 *     "When a member name is repeated within an object, the FIRST definition
 *      is authoritative. Subsequent definitions are ignored."
 *
 * To honour that rule exactly, this module ships its own small, strict,
 * RFC 8259-compatible tokenizer (`canonicalParse`).
 *
 * The validator is purely a gatekeeper: it returns a verdict and never writes
 * to the database. Accepted raw manifests are handed to the telemetry
 * processor (services/telemetry-processor.js).
 */

const MAX_MANIFEST_BYTES = 32 * 1024;
const MAX_READINGS = 12;

// Physical limits of each probe class (manufacturer datasheets).
const PROBE_LIMITS = {
  field:     { nitrogen: [0, 150] },   // Terrasense TS series saturates at 150 ppm
  reference: { nitrogen: [0, 400] },   // Halcyon RX-9 laboratory-grade range
};
const COMMON_LIMITS = {
  moisture:    [0, 100],
  ph:          [3, 10],
  temperature: [-10, 60],
  humidity:    [0, 100],
};

// Reference calibration certificates are only issued to L3+ staff.
const REFERENCE_ROLES = new Set(['agronomist', 'administrator']);

// ---------------------------------------------------------------------------
//  Canonical JSON parser (first-occurrence-wins)
// ---------------------------------------------------------------------------
class CanonicalParseError extends Error {}

function canonicalParse(text) {
  let pos = 0;

  const fail = (msg) => { throw new CanonicalParseError(`${msg} at offset ${pos}`); };
  const skipWs = () => { while (pos < text.length && ' \t\n\r'.includes(text[pos])) pos++; };

  function parseValue() {
    skipWs();
    const ch = text[pos];
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === '"') return parseString();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    if (text.startsWith('true', pos))  { pos += 4; return true; }
    if (text.startsWith('false', pos)) { pos += 5; return false; }
    if (text.startsWith('null', pos))  { pos += 4; return null; }
    return fail('Unexpected token');
  }

  function parseObject() {
    pos++; // {
    const obj = {};
    const seen = new Set();
    skipWs();
    if (text[pos] === '}') { pos++; return obj; }
    for (;;) {
      skipWs();
      if (text[pos] !== '"') fail('Expected member name');
      const key = parseString();
      skipWs();
      if (text[pos] !== ':') fail('Expected ":"');
      pos++;
      const value = parseValue();
      // VD-CMS §4.2 — first definition is authoritative.
      if (!seen.has(key)) {
        seen.add(key);
        Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true });
      }
      skipWs();
      if (text[pos] === ',') { pos++; continue; }
      if (text[pos] === '}') { pos++; return obj; }
      fail('Expected "," or "}"');
    }
  }

  function parseArray() {
    pos++; // [
    const arr = [];
    skipWs();
    if (text[pos] === ']') { pos++; return arr; }
    for (;;) {
      arr.push(parseValue());
      skipWs();
      if (text[pos] === ',') { pos++; continue; }
      if (text[pos] === ']') { pos++; return arr; }
      fail('Expected "," or "]"');
    }
  }

  function parseString() {
    pos++; // opening quote
    let out = '';
    while (pos < text.length) {
      const ch = text[pos++];
      if (ch === '"') return out;
      if (ch === '\\') {
        const esc = text[pos++];
        const map = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (esc in map) out += map[esc];
        else if (esc === 'u') {
          const hex = text.slice(pos, pos + 4);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('Invalid unicode escape');
          out += String.fromCharCode(parseInt(hex, 16));
          pos += 4;
        } else fail('Invalid escape');
      } else if (ch < ' ') {
        fail('Control character in string');
      } else {
        out += ch;
      }
    }
    return fail('Unterminated string');
  }

  function parseNumber() {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(pos));
    if (!m) fail('Invalid number');
    pos += m[0].length;
    return Number(m[0]);
  }

  const result = parseValue();
  skipWs();
  if (pos !== text.length) fail('Trailing data');
  return result;
}

// ---------------------------------------------------------------------------
//  Validation rules
// ---------------------------------------------------------------------------
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const inRange = (v, [min, max]) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/**
 * @param {string} rawBody  untouched request body
 * @param {object} ctx      { db, workspaceId, user }
 * @returns {{ valid: boolean, status?: number, code?: string, errors: string[], summary?: object }}
 */
function validateManifest(rawBody, ctx) {
  const { db, workspaceId, user } = ctx;
  const errors = [];
  const reject = (status, code, message) => ({ valid: false, status, code, errors: errors.length ? errors : [message] });

  if (typeof rawBody !== 'string' || rawBody.length === 0) return reject(400, 'EMPTY_MANIFEST', 'Manifest body is empty');
  if (Buffer.byteLength(rawBody) > MAX_MANIFEST_BYTES) return reject(413, 'MANIFEST_TOO_LARGE', 'Manifest exceeds 32 KiB');

  let manifest;
  try {
    manifest = canonicalParse(rawBody);
  } catch (err) {
    return reject(400, 'MALFORMED_MANIFEST', `Canonical parse failed: ${err.message}`);
  }
  if (!isObject(manifest)) return reject(400, 'MALFORMED_MANIFEST', 'Manifest must be a JSON object');

  // §2 Envelope -------------------------------------------------------------
  if (manifest.schema !== 'vd.manifest/2') return reject(400, 'UNSUPPORTED_SCHEMA', 'schema must be "vd.manifest/2"');
  if (typeof manifest.manifest_ref !== 'string' || !/^MF-[A-Z0-9-]{4,32}$/.test(manifest.manifest_ref)) {
    return reject(400, 'INVALID_REFERENCE', 'manifest_ref must match MF-[A-Z0-9-]{4,32}');
  }
  if (manifest.operator !== user.username) {
    return reject(403, 'OPERATOR_MISMATCH', 'operator must match the authenticated session');
  }

  // §3 Write authority ------------------------------------------------------
  const plot = db.prepare('SELECT * FROM plots WHERE workspace_id = ? AND code = ?').get(workspaceId, String(manifest.plot_id));
  if (!plot) return reject(404, 'UNKNOWN_PLOT', `Plot ${manifest.plot_id} does not exist`);
  if (plot.owner_username !== user.username) {
    return reject(403, 'PLOT_WRITE_DENIED', `Telemetry for ${plot.code} may only be submitted by its owner`);
  }

  const sensor = db.prepare('SELECT * FROM sensors WHERE workspace_id = ? AND sensor_id = ?').get(workspaceId, String(manifest.sensor_id));
  if (!sensor || sensor.plot_code !== plot.code) {
    return reject(422, 'SENSOR_PLOT_MISMATCH', `Sensor ${manifest.sensor_id} is not installed in ${plot.code}`);
  }
  if (sensor.status !== 'ACTIVE') return reject(409, 'SENSOR_INACTIVE', `Sensor ${sensor.sensor_id} is ${sensor.status}`);

  // §4 Calibration ----------------------------------------------------------
  const calibration = manifest.calibration;
  if (!isObject(calibration) || typeof calibration.class !== 'string') {
    return reject(400, 'MISSING_CALIBRATION', 'calibration.class is required');
  }
  if (!(calibration.class in PROBE_LIMITS)) return reject(400, 'UNKNOWN_CALIBRATION', `Unknown calibration class "${calibration.class}"`);
  if (calibration.class === 'reference' && !REFERENCE_ROLES.has(user.role)) {
    return reject(403, 'CALIBRATION_DENIED', 'Reference calibration requires agronomist clearance (L3)');
  }
  if (calibration.class !== sensor.calibration_class) {
    return reject(422, 'CALIBRATION_MISMATCH', `Sensor ${sensor.sensor_id} is a ${sensor.calibration_class}-class probe`);
  }

  // §5 Readings -------------------------------------------------------------
  const readings = manifest.readings;
  if (!Array.isArray(readings) || readings.length === 0) return reject(400, 'NO_READINGS', 'readings must be a non-empty array');
  if (readings.length > MAX_READINGS) return reject(400, 'TOO_MANY_READINGS', `At most ${MAX_READINGS} readings per manifest`);

  const limits = { ...COMMON_LIMITS, ...PROBE_LIMITS[calibration.class] };
  let previousSeq = sensor.last_seq;
  readings.forEach((r, i) => {
    const at = `readings[${i}]`;
    if (!isObject(r)) { errors.push(`${at} must be an object`); return; }
    if (!Number.isInteger(r.seq)) errors.push(`${at}.seq must be an integer`);
    else if (r.seq <= previousSeq) errors.push(`${at}.seq ${r.seq} must be greater than ${previousSeq}`);
    else previousSeq = r.seq;
    if (typeof r.captured_at !== 'string' || Number.isNaN(Date.parse(r.captured_at))) errors.push(`${at}.captured_at must be an ISO-8601 timestamp`);
    for (const field of ['moisture', 'ph', 'nitrogen']) {
      if (!inRange(r[field], limits[field])) errors.push(`${at}.${field} must be within [${limits[field].join(', ')}]`);
    }
    for (const field of ['temperature', 'humidity']) {
      if (r[field] !== undefined && !inRange(r[field], limits[field])) errors.push(`${at}.${field} must be within [${limits[field].join(', ')}]`);
    }
  });
  if (errors.length) return { valid: false, status: 422, code: 'READING_OUT_OF_SPEC', errors };

  return {
    valid: true,
    errors: [],
    summary: {
      manifest_ref: manifest.manifest_ref,
      plot_id: plot.code,
      sensor_id: sensor.sensor_id,
      calibration: calibration.class,
      readings: readings.length,
    },
  };
}

module.exports = { validateManifest, canonicalParse, CanonicalParseError, PROBE_LIMITS, COMMON_LIMITS };
