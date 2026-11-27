# ROOT OF TRUST — Internal API Reference

Base URL: `http://<host>:<port>`
Authentication: session cookie `rot_session`, issued by `POST /api/auth/login`.

## Response envelope

```jsonc
// Success
{ "ok": true, "data": { /* ... */ } }

// Failure
{ "ok": false, "error": { "code": "MACHINE_CODE", "message": "Human readable", "details": [ /* optional */ ] } }
```

| HTTP | Meaning |
|------|---------|
| 200 / 201 | Success / resource created |
| 400 | Malformed request |
| 401 | Not authenticated |
| 403 | Authenticated but not authorised |
| 404 | Unknown resource |
| 409 | Conflict (state, replay) |
| 413 | Payload too large |
| 422 | Semantically invalid (out of spec) |
| 429 | Rate limited |

---

## Authentication

### `POST /api/auth/login`
```json
{ "username": "operator.kestrel", "password": "Greenhouse#2026" }
```
Sets the `rot_session` cookie and provisions a fresh private workspace.

### `POST /api/auth/logout`
Ends the session and deletes its workspace.

### `GET /api/user/profile`
```json
{
  "ok": true,
  "data": {
    "id": 1, "username": "operator.kestrel", "displayName": "R. Kestrel",
    "role": "operator", "clearance": "L1", "department": "Night Shift Operations",
    "permissions": { "telemetryWrite": ["GH-01","GH-02","GH-03"], "harvestCustody": ["..."], "referenceCalibration": false },
    "workspace": { "id": "…", "provisionedAt": "…" }
  }
}
```

---

## Plots

### `GET /api/plots`
Plot registry with latest reading and readiness score.

### `GET /api/plots/:id`
Plot detail: description, owner, custodian, harvest thresholds, installed probes (with sequence heads) and the full readiness evaluation.

---

## Telemetry

### `GET /api/telemetry/sensors`
Probe inventory: `id, plot, model, firmware, calibrationClass, lastSequence, status, lastSeen, writable`.

### `GET /api/telemetry/history?plot=GH-01&sensor=VD-SN-0101&limit=48`
Stored telemetry, newest first (`limit` 1–200).

### `GET /api/telemetry/manifests`
Last 50 manifest submissions in this workspace.

### `POST /api/telemetry/import`
Body: a raw `vd.manifest/2` JSON document (`Content-Type: application/json`). Max 32 KiB.

```json
{
  "schema": "vd.manifest/2",
  "manifest_ref": "MF-20261123-A1B2",
  "operator": "operator.kestrel",
  "plot_id": "GH-01",
  "sensor_id": "VD-SN-0101",
  "gateway": "VD-GW-01",
  "calibration": { "class": "field", "certificate": "VD-CAL-F-2026-118" },
  "readings": [
    { "seq": 1209, "captured_at": "2026-11-23T02:41:00Z", "moisture": 63.4, "ph": 6.41, "nitrogen": 118.2, "temperature": 21.7, "humidity": 64.0 }
  ]
}
```

The manifest goes through two stages:

1. **Validation**: `src/services/manifest-validator.js` (VD-CMS canonical decoder)
2. **Processing**: `src/services/telemetry-processor.js`

Success (`201`):
```json
{
  "ok": true,
  "data": {
    "validation": { "manifest_ref": "…", "plot_id": "GH-01", "sensor_id": "VD-SN-0101", "calibration": "field", "readings": 1 },
    "processing": { "manifest_ref": "…", "plot_id": "GH-01", "sensor_id": "VD-SN-0101", "source_class": "field",
                    "readings_ingested": 1, "sequence_head": 1209, "digest": "…" }
  }
}
```

Validation error codes: `EMPTY_MANIFEST`, `MANIFEST_TOO_LARGE`, `MALFORMED_MANIFEST`, `UNSUPPORTED_SCHEMA`, `INVALID_REFERENCE`, `OPERATOR_MISMATCH`, `UNKNOWN_PLOT`, `PLOT_WRITE_DENIED`, `SENSOR_PLOT_MISMATCH`, `SENSOR_INACTIVE`, `MISSING_CALIBRATION`, `UNKNOWN_CALIBRATION`, `CALIBRATION_DENIED`, `CALIBRATION_MISMATCH`, `NO_READINGS`, `TOO_MANY_READINGS`, `READING_OUT_OF_SPEC`.

Processing error codes: `UNKNOWN_PLOT`, `SENSOR_NOT_FOUND`, `NO_READINGS`, `SEQUENCE_REPLAY`, `BAD_TIMESTAMP`, `FUTURE_TIMESTAMP`, `STALE_TIMESTAMP`, `INCOMPLETE_READING`.

---

## Harvest

### `GET /api/harvest/status`
Readiness checks for every plot you own or hold custody of, plus your request history.

### `POST /api/harvest/request`
```json
{ "plot_id": "GH-01" }
```
Returns a decision report (`APPROVED` → `201`, `DENIED` → `200`):
```json
{
  "ok": true,
  "data": {
    "plot_id": "GH-01", "plot_name": "Lumen Lettuce Bay", "classification": "STANDARD", "status": "DENIED",
    "checks": [ { "id": "FRESHNESS", "label": "Telemetry is current", "passed": false, "detail": "…" } ],
    "vault_sealed": false
  }
}
```
Errors: `UNKNOWN_PLOT` (404), `NOT_CUSTODIAN` (403), `ALREADY_SCHEDULED` (409).

---

## Vault

### `GET /api/vault`
```json
{ "ok": true, "data": { "vault": "VD-SHV-01 · Secure Harvest Vault", "classification": "RESTRICTED // GERMPLASM",
  "linkedPlot": "GH-07", "requirements": ["…"], "locked": true } }
```
Once the vault is released for your workspace, the response also contains `unlockedAt` and `secret`.

---

## System

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Liveness probe (no auth) |
| GET | `/api/overview` | Facility aggregates for the dashboard |
| GET | `/api/activity` | Workspace event stream |
| POST | `/api/workspace/reset` | Replace your workspace with a fresh baseline copy |
