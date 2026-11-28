# ROOT OF TRUST — Organizer & Deployment Guide

> **Private organizer documentation.** Keep outside `dist.zip`.

## 1. Architecture Overview

- **Runtime:** Node.js ≥ 22.13, Express 4, and Node's built-in `node:sqlite` (`DatabaseSync`) — zero native addons to compile.
- **Entry & Routing (`src/app.js`):** Serves static pages from `public/` behind session guards and mounts REST endpoints under `/api/*`. `POST /api/telemetry/import` preserves the raw request body via `express.text()` before `express.json()` runs on other routes.
- **Session & Isolation (`src/middleware.js`, `src/database.js`):** Each `POST /api/auth/login` creates an HMAC-signed session cookie (`rot_session`) and clones the facility templates (`tpl_plots`, `tpl_sensors`, `tpl_profiles` in `database/init.sql`) into a dedicated per-session `workspace_id`. Idle expired workspaces are purged automatically every 10 minutes.
- **Services (`src/services/`):**
  - `manifest-validator.js` — Custom RFC 8259 tokenizer (`canonicalParse`) implementing first-occurrence-wins semantics for duplicate object keys, enforcing operator ownership, probe class, calibration clearance, and field/reference sensor ranges.
  - `telemetry-processor.js` — Standard `JSON.parse()` consumer (last-occurrence-wins) that derives batch provenance (`deriveSourceClass`), enforces sequence monotonicity and timestamp freshness, and inserts rows into `telemetry`.
  - `harvest-service.js` — Pure server-side readiness evaluator (`evaluateReadiness`) over the 3-reading decision window (`WINDOW`, `FRESHNESS`, `CHAIN`, `MOISTURE`, `PH`, `NITROGEN`, `PROVENANCE`) and custodian-gated harvest scheduler (`requestHarvest`).

## 2. Challenge Progression & State Transitions

1. **Initial State (`GROWING` / Vault `SEALED`):** Operators sign in as `operator.kestrel` (Clearance `L1`). They own standard plots `GH-01`–`GH-03` (`telemetryWrite`) and serve as night-shift `harvestCustody` for `GH-07` (*Genesis Seed Reserve*, `RESTRICTED`, `vault_linked = 1`), whose telemetry ownership belongs to `agr.lindqvist` (`L3`).
2. **Stage A & B — Ingestion Pipeline Differential:** Because both `validateManifest` and `processManifest` independently parse the raw body string with differing duplicate-key precedence, a manifest can satisfy L1 operator/field-probe validation on first-seen keys while supplying `GH-07` reference-probe parameters (`VD-RF-0701` or `VD-RF-0702`, `calibration.class: "reference"`) on trailing keys.
3. **Stage C — Decision Window Satisfaction:** `GH-07` transitions to `ready = true` once its 3 most recent readings come from a single active reference probe with contiguous `seq` numbers above `last_seq`, timestamps within the last 15 minutes (spanning ≤ 60 minutes), mean moisture in `60–70%`, every pH in `6.2–6.8`, every nitrogen reading `≥ 180 ppm`, and `source_class = 'reference'`.
4. **Stage D — Vault Release:** Calling `POST /api/harvest/request` for `GH-07` as its custodian transitions `GH-07` to `SCHEDULED` and sets `workspaces.vault_unlocked = 1` for that session's workspace, allowing `GET /api/vault` (and `/vault`) to return `process.env.FLAG`.

## 3. Production Deployment

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No (default `3000`) | HTTP listen port |
| `FLAG` | **Yes** | Competition flag in `agrihack{...}` format |
| `SESSION_SECRET` | **Yes** | 32+ byte random secret for signing `rot_session` cookies |
| `DB_PATH` | No | Path to SQLite database file (defaults to `./database/root-of-trust.db`; `/app/data/root-of-trust.db` in Docker) |

### Docker Deployment (Recommended)

```bash
cd root-of-trust
docker build -t agrihack/root-of-trust:2026 .

docker run -d \
  --name root-of-trust \
  --restart unless-stopped \
  -p 3000:3000 \
  -e FLAG="agrihack{replace_with_production_flag}" \
  -e SESSION_SECRET="$(openssl rand -hex 32)" \
  -v rot-data:/app/data \
  agrihack/root-of-trust:2026
```

Place behind a TLS-terminating reverse proxy (Nginx / Caddy / Cloudflare) with `X-Forwarded-Proto` enabled (`app.set('trust proxy', 1)` is already configured so `Secure` cookies work automatically over HTTPS).

## 4. Verification & Testing Procedures

With a local server running on port `3311`:

```bash
# Terminal 1 — start test instance
cd root-of-trust
PORT=3311 FLAG="agrihack{test_flag}" SESSION_SECRET="test-secret" npm start

# Terminal 2 — run automated verification suites
node organizer/tests/parser.test.js
BASE=http://localhost:3311 node organizer/tests/functional.test.js
```

Health check probe:

```bash
curl -fsS http://localhost:3000/api/health
# {"ok":true,"data":{"service":"root-of-trust","status":"operational"}}
```

## 5. Reset Instructions

- **Per-participant self-service reset:** Participants can click **Reset workspace** in the top navigation bar (`POST /api/workspace/reset`) or log out and log back in to receive a clean workspace without affecting anyone else.
- **Full facility database reset (bare-metal):**
  ```bash
  cd root-of-trust
  npm run reset
  ```
- **Full facility database reset (Docker):**
  ```bash
  docker stop root-of-trust
  docker volume rm rot-data
  # Re-run `docker run ...` command above
  ```
