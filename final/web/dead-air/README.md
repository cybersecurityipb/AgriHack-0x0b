# DEAD AIR: SIGNAL 0

> Somewhere in the silence, something is still transmitting.

Agrihack 2026 final web exploitation challenge. ORPHEUS-9 is an interactive, anonymous radio observatory. Recover both pieces of SIGNAL 0 and restore the transmission.

## Run locally

Requires Node.js 20 or newer.

```sh
cp .env.example .env
# Set FLAG and SESSION_SECRET in .env (or export them in your shell)
npm install
npm start
```

Open `http://localhost:32619`. No account is needed. The signed anonymous session cookie isolates receiver progress. WebSocket protocol is available at `/ws`; the browser connects automatically after obtaining its session from `/session`.

For the competition deployment, publish the service at `chall.agrihack.my.id:32619` after pointing DNS at the VPS and allowing inbound TCP 32619.

## Docker

```sh
docker build -t dead-air .
docker run --rm -p 32619:32619 \
  -e PORT=32619 -e NODE_ENV=production \
  -e SESSION_SECRET='replace-with-a-long-random-secret' \
  -e FLAG='agrihack{your_competition_flag}' dead-air
```

Or set `FLAG` and `SESSION_SECRET` in the deployment environment and run `docker compose up -d --build`. The service binds to `0.0.0.0`; put a TLS reverse proxy in front when exposing it publicly. Forward WebSocket upgrades and set `X-Forwarded-Proto: https` so the cookie receives `Secure`.

## Source map

- `src/server.js`: HTTP routes and WebSocket protocol.
- `src/session.js`: signed anonymous cookie and per-participant state.
- `src/signal-engine.js`: calibration ticket and capture lifecycle.
- `src/decoder.js`: fragment transform and reconstruction check.
- `public/`: participant interface and visualizations.

Challenge state is held in memory and resets when the process restarts. Do not run multiple replicas without sticky routing and shared state.
