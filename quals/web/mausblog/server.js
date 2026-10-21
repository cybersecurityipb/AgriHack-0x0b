import express from 'express';
import { randomBytes } from 'node:crypto';
import { newRun, progress } from './progress.js';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.NODE_ENV === 'production' && (!process.env.FLAG || !process.env.PUBLIC_ORIGIN)) {
  throw new Error('Production requires FLAG and PUBLIC_ORIGIN.');
}
if (process.env.PUBLIC_ORIGIN) {
  const origin = new URL(process.env.PUBLIC_ORIGIN);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.origin !== process.env.PUBLIC_ORIGIN) {
    throw new Error('PUBLIC_ORIGIN must be an exact HTTP(S) origin.');
  }
}

const here = dirname(fileURLToPath(import.meta.url));
const publicPath = join(here, 'public');
const privatePath = join(publicPath, 'sites', 'ley', 'private');
const port = Number(process.env.PORT || 3200);
const host = process.env.HOST || '127.0.0.1';
const flag = process.env.FLAG || 'agrihack{masking_is_a_door_that_opens_inward}';
// Printed only in the real Wayback Machine capture of Ley's deleted page, so
// the key cannot be read anywhere on this server.
const archiveKey = (process.env.ARCHIVE_KEY || 'lamp-4-is-still-on-7c41').trim().toLowerCase();
const configuredMinFinalMs = Number(process.env.MIN_FINAL_MS ?? 15 * 60 * 1000);
const minFinalMs = Number.isFinite(configuredMinFinalMs) ? Math.max(0, configuredMinFinalMs) : 15 * 60 * 1000;

const sessions = new Map();
const app = express();
app.use((req, res, next) => {
  const now = Date.now();
  for (const [id, session] of sessions) if (session.expires < now) sessions.delete(id);
  const id = /(?:^|;\s*)planet=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  req.session = sessions.get(id);
  next();
});
const requireSession = (req, res, next) => req.session ? next()
  : res.status(403).json({ error: 'Find the archive letter first.' });
app.get(['/archive/20241103/letters/unsent-07.html', '/archive/20241103/letters/unsent-07'], requireSession, (req, res, next) => {
  if (!req.session.archiveKey) {
    return res.status(403).type('text/plain').send([
      'This capture is sealed.',
      '',
      'The volunteer kept the key on the page she deleted. Her site is gone,',
      'but it was crawled before she took it down.',
      '',
      'When you have it:  POST /api/archive/unlock  {"key":"..."}',
    ].join('\n'));
  }
  req.session.letter = true;
  res.set('Cache-Control', 'no-store');
  next();
});
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));

const snapshots = [
  {
    id: '20240614',
    date: '14 Jun 2024',
    time: '21:42:07',
    note: 'first version of the site',
    status: '200',
  },
  {
    id: '20241103',
    date: '03 Nov 2024',
    time: '02:16:44',
    note: 'journal entries + letters folder',
    status: '200',
  },
  {
    id: '20250214',
    date: '14 Feb 2025',
    time: '19:08:12',
    note: 'layout cleanup',
    status: '200',
  },
  {
    id: '20260801',
    date: '01 Aug 2026',
    time: '11:30:55',
    note: 'current version',
    status: '200',
  },
];

const guestbook = [
  {
    name: 'joe',
    message: 'the cloud background is still broken on my phone and i refuse to fix it. 10/10 website',
    at: '2026-07-28T20:14:00+07:00',
  },
  {
    name: 'mau',
    message: 'the tiny door on the links page is still my favourite thing here. i keep finding new rooms in your site.',
    at: '2026-07-30T01:06:00+07:00',
  },
  {
    name: 'cing',
    message: 'mrrp. (left a paw print on the guestbook)',
    at: '2026-08-02T07:41:00+07:00',
  },
];

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send([
    'User-agent: *',
    'Disallow: /sites/ley/private/',
    'Disallow: /archive/',
    'Disallow: /api/',
    '',
    '# ley.neocities.example',
  ].join('\n'));
});

app.get('/api/archive/snapshots', (_req, res) => {
  res.json({ url: 'ley.neocities.example', snapshots });
});

app.get('/api/guestbook', (_req, res) => {
  res.json(guestbook);
});

app.post('/api/guestbook', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!name || !message) return res.status(400).json({ error: 'Name and message are required.' });
  if (name.length > 32 || message.length > 240) {
    return res.status(400).json({ error: 'That message is a little too big for this page.' });
  }
  const entry = { name, message, at: new Date().toISOString() };
  guestbook.unshift(entry);
  guestbook.splice(40);
  res.status(201).json(entry);
});

// The old preview endpoint was removed from the navigation, not from the server.
// It still resolves file names relative to the projects folder.
app.get('/api/project', async (req, res) => {
  const file = typeof req.query.file === 'string' ? req.query.file : '';
  if (!file) return res.status(400).type('text/plain').send('Missing file.');
  const siteRoot = join(publicPath, 'sites', 'ley');
  const base = join(siteRoot, 'projects');
  const target = resolve(base, file);
  // Keep the legacy preview inside Ley's site. It may climb into her private
  // folder, but it must not become a file-read primitive for the whole server.
  if (!target.startsWith(siteRoot + sep)) {
    return res.status(404).type('text/plain').send('Preview not found.');
  }
  try {
    const contents = await readFile(target, 'utf8');
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    if (target === join(privatePath, 'archivist-note.txt') && !req.session) {
      if (sessions.size >= 1000) return res.status(503).send('The archive is busy. Try again later.');
      const id = randomBytes(32).toString('hex');
      sessions.set(id, { expires: Date.now() + 4 * 60 * 60 * 1000, archiveKey: false, letter: false, run: null });
      res.cookie('planet', id, { httpOnly: true, sameSite: 'strict',
        secure: process.env.PUBLIC_ORIGIN?.startsWith('https://') || false, maxAge: 4 * 60 * 60 * 1000 });
    }
    res.type('text/plain').send(contents);
  } catch {
    res.status(404).type('text/plain').send('Preview not found.');
  }
});

// The key itself lives only in the real Wayback capture of Ley's deleted page.
app.post('/api/archive/unlock', requireSession, (req, res) => {
  const key = typeof req.body?.key === 'string' ? req.body.key.trim().toLowerCase() : '';
  if (!key) return res.status(400).json({ error: 'Which key?' });
  if (key !== archiveKey) {
    return res.status(403).json({ error: 'That is not what she wrote on the back of it.' });
  }
  req.session.archiveKey = true;
  res.set('Cache-Control', 'no-store').json({ ok: true, next: '/archive/20241103/letters/unsent-07.html' });
});

app.post('/api/game/start', requireSession, (req, res) => {
  if (!req.session.letter) return res.status(403).json({ error: 'Read the archive letter first.' });
  req.session.run = newRun(Date.now(), minFinalMs);
  res.set('Cache-Control', 'no-store').json({ ok: true });
});
app.post('/api/game/reset', requireSession, (req, res) => {
  if (!req.session.letter) return res.status(403).json({ error: 'Read the archive letter first.' });
  req.session.run = newRun(Date.now(), minFinalMs);
  res.set('Cache-Control', 'no-store').json({ ok: true });
});
app.post('/api/game/progress', requireSession, (req, res) => {
  if (!req.session.run) return res.status(403).json({ error: 'Open the small door first.' });
  try {
    progress(req.session.run, req.body || {});
    res.set('Cache-Control', 'no-store').json({ ok: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});
app.post('/api/game/complete', requireSession, (req, res) => {
  if (!req.session.run) return res.status(403).json({ error: 'Open the small door first.' });
  try {
    progress(req.session.run, { action: 'complete' });
    res.set('Cache-Control', 'no-store').json({ flag, line: 'You read the last page. That is all she left open.' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Direct access to the hidden folder is denied; the preview endpoint is the crack.
app.use('/sites/ley/private', (_req, res) => res.status(403).type('text/plain').send('Forbidden.'));
app.use('/private', (_req, res) => res.status(404).type('text/plain').send('Not found.'));

app.use(express.static(publicPath, {
  extensions: ['html'],
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) res.set('Cache-Control', 'no-cache');
  },
}));

app.get('/', (_req, res) => res.redirect('/sites/ley/'));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found.' });
  res.status(404).type('text/plain').send('This page has not been made yet.');
});

app.listen(port, host, () => {
  console.log(`Ley's Little Planet: http://${host}:${port}`);
});
