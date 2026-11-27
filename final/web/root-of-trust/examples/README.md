# Example manifests

| File | Description |
|------|-------------|
| `01-single-reading.json` | One reading from a field probe in GH-01 |
| `02-batch-readings.json` | A three-reading batch from GH-03 |

Before you submit an example:

1. Set `captured_at` to the current time (UTC). Readings older than 24 h or more than 2 min in the future are rejected.
2. Set `seq` above the probe's current sequence head (see `GET /api/telemetry/sensors`).
3. Use a new `manifest_ref` each time.

The **Manifest Management** page has a template generator and a *Restamp* button that do steps 1–3 for you.

```bash
curl -b cookies.txt -H 'Content-Type: application/json' \
     --data-binary @examples/01-single-reading.json \
     http://localhost:3000/api/telemetry/import
```
