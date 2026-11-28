'use strict';
/**
 * ROOT OF TRUST — application entry point
 * Verdant Dynamics · Autonomous Greenhouse Management Platform
 */
const path = require('path');
const fs = require('fs');

// Load .env if present (no dependency required)
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const express = require('express');
const database = require('./database');
const { loadSession, requirePageAuth, securityHeaders, fail } = require('./middleware');
const { authRouter, userRouter } = require('./routes/auth');
const plotsRouter = require('./routes/plots');
const telemetryRouter = require('./routes/telemetry');
const { harvestRouter, vaultRouter, systemRouter } = require('./routes/harvest');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

database.open();
setInterval(() => database.purgeStale(), 10 * 60e3).unref();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(loadSession);

// Manifest import keeps the body as raw text so that each pipeline stage can
// decode the original bytes independently. Must be registered before json().
app.use('/api/telemetry/import', express.text({ type: () => true, limit: '64kb' }));
app.use(express.json({ limit: '16kb' }));

// --- API ---------------------------------------------------------------------
app.get('/api/health', (_req, res) => res.json({ ok: true, data: { service: 'root-of-trust', status: 'operational' } }));
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/plots', plotsRouter);
app.use('/api/telemetry', telemetryRouter);
app.use('/api/harvest', harvestRouter);
app.use('/api/vault', vaultRouter);
app.use('/api', systemRouter);
app.use('/api', (_req, res) => fail(res, 404, 'NOT_FOUND', 'Unknown API endpoint'));

// --- Pages -------------------------------------------------------------------
const pages = ['dashboard', 'plots', 'telemetry', 'manifests', 'harvest', 'docs', 'vault'];
app.get('/', (req, res) => res.redirect(req.user ? '/dashboard' : '/login'));
app.get('/login', (req, res) => (req.user ? res.redirect('/dashboard') : res.sendFile(path.join(PUBLIC_DIR, 'login.html'))));
for (const page of pages) {
  app.get(`/${page}`, requirePageAuth, (_req, res) => res.sendFile(path.join(PUBLIC_DIR, `${page}.html`)));
}
app.use(express.static(PUBLIC_DIR, { index: false, extensions: [] }));

// --- Errors ------------------------------------------------------------------
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'INVALID_JSON', 'Request body is not valid JSON');
  if (err.type === 'entity.too.large') return fail(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body too large');
  console.error('[error]', err);
  return fail(res, 500, 'INTERNAL_ERROR', 'Internal server error');
});

const server = app.listen(PORT, HOST, () => {
  console.log(`\n  ROOT OF TRUST · Verdant Dynamics`);
  console.log(`  Listening on http://${HOST}:${PORT}\n`);
  if (!process.env.FLAG) console.warn('  [warn] FLAG is not set — using placeholder');
  if (!process.env.SESSION_SECRET) console.warn('  [warn] SESSION_SECRET is not set — using an ephemeral random secret');
});

for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
