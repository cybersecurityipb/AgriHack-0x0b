import express from 'express';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { visitReport } from './bot.js';
import {
  defaultProfile, notificationCount, availableKrsCourses, sscServices, assignmentById,
  renderBiodata, renderPassword, renderSchedule, renderExams, renderTranscript,
  renderAdvising, renderKrs, renderStudentLife, renderSpp, renderNotifications,
  renderAnnouncements, renderActivity, renderHelp, renderSsc, renderNewLms,
  renderEvieta, renderAssignment, renderQuiz, renderMessages, renderAbout,
  renderNotFound,
} from './portal-pages.js';

if (process.env.NODE_ENV === 'production' && (!process.env.FLAG || !process.env.PUBLIC_ORIGIN)) {
  throw new Error('Production requires FLAG and PUBLIC_ORIGIN.');
}

const publicPath = fileURLToPath(new URL('./public/', import.meta.url));
const randomToken = () => randomBytes(32).toString('hex');
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const equal = (a, b) => typeof a === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
const parseBodyString = (value, maxLength) => typeof value === 'string'
  ? value.trim().slice(0, maxLength) : '';
const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export async function createChallenge({ port = Number(process.env.PORT || 3000),
  host = process.env.HOST || '127.0.0.1',
  flag = process.env.FLAG || 'agrihack{reflected_xss_steals_ur_data_just_from_opening_a_url}',
  playerUsername = process.env.PLAYER_USERNAME || 'curiousjalvin',
  playerPassword = process.env.PLAYER_PASSWORD || 'aduhenakbanget!' } = {}) {
  if (typeof playerUsername !== 'string' || typeof playerPassword !== 'string' ||
      !playerUsername || !playerPassword) {
    throw new Error('PLAYER_USERNAME and PLAYER_PASSWORD must be non-empty strings.');
  }
  const app = express();
  app.disable('x-powered-by');
  const portalShell = await readFile(new URL('./public/portal-shell.html', import.meta.url), 'utf8');
  const sessions = new Map();
  const ipReports = new Map();
  const adminTokens = new Set();
  let activeBots = 0;
  let origin;
  let allowedOrigins;
  const playerCookie = () => ({ httpOnly: true, sameSite: 'lax',
    secure: origin?.startsWith('https:') });
  const isAdmin = req => adminTokens.has(req.cookies.admin);
  const newSession = maxAge => ({
    expires: Date.now() + maxAge,
    reports: [], loot: [], busy: false,
    createdAt: new Date().toISOString(),
    nim: 'H0403260001',
    profile: { ...defaultProfile },
    notificationsRead: false,
    activity: [],
    advisingRequests: [], krsRequests: [], sscRequests: [],
    tickets: [], messages: [], submissions: {},
  });
  const pushActivity = (player, text, icon = 'circle') => {
    if (!player || !Array.isArray(player.activity)) return;
    player.activity.unshift({ at: new Date().toISOString(), text, icon });
    player.activity = player.activity.slice(0, 40);
  };
  const notificationBadge = player => player.notificationsRead ? ''
    : `<span id="notification-badge" class="badge badge-danger navbar-badge text-bold">${notificationCount}</span>`;
  const sendPortalPage = (res, player, title, page, content) => {
    const html = portalShell
      .replaceAll('{{TITLE}}', escape(title))
      .replaceAll('{{PAGE}}', escape(page))
      .replaceAll('{{NAME}}', escape(player.profile?.name || 'Mahasiswa Demo'))
      .replaceAll('{{NIM}}', escape(player.nim || 'H0403260001'))
      .replaceAll('{{NOTIF_BADGE}}', notificationBadge(player))
      .replaceAll('{{CONTENT}}', content);
    res.type('html').send(html);
  };
  const portalRoute = (path, title, page, render) => {
    app.get(path, requirePlayer, (req, res) => {
      sendPortalPage(res, req.player, title, page,
        render({ player: req.player, nim: req.player.nim, query: req.query }));
    });
  };
  const requirePlayer = (req, res, next) => {
    if (req.player) return next();
    if (req.path.startsWith('/api/')) {
      return res.status(401).json({ message: 'Silakan masuk terlebih dahulu.' });
    }
    return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  };
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    // Keep a normal same-origin Origin header. `no-referrer` makes Chromium
    // send `Origin: null` on same-origin form posts, which breaks login.
    res.set('Referrer-Policy', 'same-origin');
    if (req.method !== 'GET' && req.headers.origin && !allowedOrigins?.has(req.headers.origin)) {
      return res.status(403).json({ message: 'Origin tidak diizinkan.' });
    }
    // Parse only our token-shaped cookies; malformed third-party cookies are ignored.
    req.cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(part =>
      part.trim().split('=')).filter(parts => parts.length === 2 && /^[a-f0-9]{64}$/.test(parts[1])));
    const now = Date.now();
    for (const [id, state] of sessions) if (state.expires < now && !state.busy) sessions.delete(id);
    for (const [ip, state] of ipReports) if (now - state.since >= 60000) ipReports.delete(ip);
    const player = req.cookies.player ? sessions.get(req.cookies.player) : undefined;
    if (player && player.expires >= now) req.player = player;
    next();
  });
  app.use(express.json({ limit: '12kb' }));
  app.use(express.urlencoded({ extended: false, limit: '12kb' }));
  app.use('/assets', express.static(publicPath + 'assets', { dotfiles: 'deny' }));

  app.get('/robots.txt', (req, res) => res.type('text/plain').send(
    'User-agent: *\nDisallow: /api/\nDisallow: /steal\n'));

  app.get('/login', (req, res) => {
    if (req.player) return res.redirect('/');
    res.sendFile(publicPath + 'login.html');
  });
  app.post('/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!equal(username, playerUsername) || !equal(password, playerPassword)) {
      return res.redirect('/login?error=1');
    }
    if (sessions.size >= 1000) return res.status(503).send('Portal sedang penuh. Coba lagi nanti.');
    const remember = req.body?.remember === '1';
    const maxAge = remember ? 7 * 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
    const id = randomToken();
    const player = newSession(maxAge);
    pushActivity(player, 'Masuk ke HamPORTAL', 'sign-in-alt');
    sessions.set(id, player);
    res.cookie('player', id, { ...playerCookie(), maxAge });
    res.redirect('/');
  });
  app.get('/logout', (req, res) => {
    if (req.cookies.player) sessions.delete(req.cookies.player);
    res.clearCookie('player');
    res.redirect('/login?logout=1');
  });

  app.get('/', requirePlayer, (req, res) => res.sendFile(publicPath + 'index.html'));
  app.get('/search', requirePlayer, (req, res) => {
    const q = req.query.q ?? '';
    if (typeof q !== 'string' || q.length > 4096) return res.status(400).send('Query tidak valid.');
    // Deliberate challenge vulnerability: only the result text reflects raw HTML.
    res.type('html').send(`<!doctype html><html lang="id"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Pencarian - HamPORTAL</title><link rel="icon" href="/assets/avatar.svg">
      <link rel="stylesheet" href="/assets/fonts/poppins.css">
      <link rel="stylesheet" href="/assets/challenge.css"><body class="search-page">
      <header><a href="/">HamPORTAL</a><span>Pencarian Global</span></header><main>
      <a href="/">← Kembali ke Beranda</a><section class="search-card"><h1>Pencarian Global</h1>
      <form action="/search"><label for="query">Kata pencarian</label>
      <input id="query" name="q" maxlength="4096" value="${escape(q)}"><button>Cari</button></form>
      <h2>Hasil pencarian untuk:</h2><div id="search-result">${q}</div>
      <p class="muted">Tidak ada dokumen yang cocok.</p></section></main></body></html>`);
  });
  app.get('/api/admin/secret', (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ message: 'Akses khusus administrator.' });
    res.json({ flag });
  });
  app.get('/steal', (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ message: 'Log audit menunggu kunjungan admin.' });
    if (!req.player) return res.status(401).json({ message: 'Sesi pemain tidak ditemukan.' });
    if (typeof req.query.data !== 'string' || !req.query.data.length || req.query.data.length > 4096) {
      return res.status(400).json({ message: 'Data tidak valid.' });
    }
    req.player.loot.push({ at: new Date().toISOString(), data: req.query.data });
    req.player.loot = req.player.loot.slice(-20);
    pushActivity(req.player, 'Menerima data dari sesi administrator', 'shield-alt');
    res.sendStatus(204);
  });
  app.get('/api/loot', requirePlayer, (req, res) => res.json(req.player.loot));
  app.post('/api/report-admin', requirePlayer, async (req, res) => {
    const now = Date.now();
    req.player.reports = req.player.reports.filter(time => now - time < 60000);
    const ip = req.socket.remoteAddress;
    const bucket = ipReports.get(ip) || { since: now, count: 0 };
    if (!ipReports.has(ip) && ipReports.size >= 1000) {
      return res.status(503).json({ message: 'Antrean penuh.' });
    }
    ipReports.set(ip, bucket);
    const retryAt = req.player.reports.length >= 3 ? req.player.reports[0] + 60000 :
      bucket.count >= 30 ? bucket.since + 60000 : 0;
    if (retryAt) {
      const retryAfter = Math.max(1, Math.ceil((retryAt - now) / 1000));
      return res.set('Retry-After', String(retryAfter)).status(429).json({
        message: 'Admin: Sabar. Maksimal tiga laporan per menit.', retryAfter,
      });
    }
    req.player.reports.push(now);
    bucket.count++;
    pushActivity(req.player, 'Mengirim laporan tautan ke administrator', 'paper-plane');
    const raw = req.body?.url;
    if (typeof raw !== 'string' || raw.length > 8192 || /[<>]|javascript:/i.test(raw)) {
      return res.status(400).json({ message: 'Admin: Link-nya mencurigakan. Saya tidak mau membuka itu.' });
    }
    let target;
    try { target = new URL(raw); } catch {
      return res.status(400).json({ message: 'Admin: Kirim URL lengkap, bukan pesan teka-teki.' });
    }
    if (!allowedOrigins.has(target.origin) || target.pathname !== '/search' ||
        target.username || target.password || target.hash) {
      return res.status(400).json({ message: 'Admin: Saya hanya memeriksa halaman /search di portal ini.' });
    }
    if (req.player.busy || activeBots >= 2) {
      return res.status(409).json({ message: 'Admin sedang memeriksa laporan. Coba lagi sebentar.' });
    }
    req.player.busy = true;
    activeBots++;
    const adminToken = randomToken();
    adminTokens.add(adminToken);
    try {
      await visitReport({ origin: target.origin, url: target.href,
        sessionId: req.cookies.player, adminToken });
      res.json({ message: 'Admin: Oke, link-nya sudah saya buka. Kelihatannya cuma halaman pencarian biasa.' });
    } catch (error) {
      console.error('Admin browser:', error.message);
      res.status(503).json({ message: 'Browser admin gagal membuka laporan. Hubungi penyelenggara.' });
    } finally {
      adminTokens.delete(adminToken);
      req.player.busy = false;
      activeBots--;
    }
  });
  app.get('/api/notifications/status', requirePlayer, (req, res) => res.json({
    unread: !req.player.notificationsRead,
    count: req.player.notificationsRead ? 0 : notificationCount,
  }));
  app.post('/api/notifications/read-all', requirePlayer, (req, res) => {
    req.player.notificationsRead = true;
    pushActivity(req.player, 'Menandai semua notifikasi sudah dibaca', 'bell-slash');
    res.json({ ok: true });
  });

  portalRoute('/biodata', 'Biodata', 'biodata', renderBiodata);
  app.post('/biodata', requirePlayer, (req, res) => {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const phone = parseBodyString(req.body?.phone, 30);
    const address = parseBodyString(req.body?.address, 240);
    if (!rawName || !rawEmail) return res.redirect('/biodata?error=missing');
    if (!isEmail(rawEmail)) return res.redirect('/biodata?error=email');
    if (rawName.length > 80 || rawEmail.length > 120 || (req.body?.phone || '').length > 30 ||
        (req.body?.address || '').length > 240) return res.redirect('/biodata?error=length');
    req.player.profile = { ...req.player.profile, name: rawName, email: rawEmail, phone, address };
    pushActivity(req.player, 'Memperbarui biodata', 'user-edit');
    res.redirect('/biodata?saved=1');
  });

  portalRoute('/ubah-password', 'Ubah Password', 'ubah-password', renderPassword);
  app.post('/ubah-password', requirePlayer, (req, res) => {
    res.status(403).send('Password akun challenge bersama tidak dapat diubah.');
  });

  portalRoute('/akademik/jadwal-kuliah', 'Jadwal Kuliah', 'jadwal-kuliah', renderSchedule);
  portalRoute('/akademik/jadwal-ujian', 'Jadwal Ujian', 'jadwal-ujian', renderExams);
  portalRoute('/akademik/rekapitulasi-studi', 'Rekapitulasi Studi', 'rekap-studi', renderTranscript);

  portalRoute('/rencana-studi/perwalian', 'Perwalian', 'perwalian', renderAdvising);
  app.post('/rencana-studi/perwalian', requirePlayer, (req, res) => {
    const date = parseBodyString(req.body?.date, 10);
    const topic = parseBodyString(req.body?.topic, 500);
    if (!date || Number.isNaN(Date.parse(date + 'T00:00:00+07:00')) || !topic) {
      return res.redirect('/rencana-studi/perwalian?error=1');
    }
    req.player.advisingRequests.unshift({ date, topic, at: new Date().toISOString() });
    req.player.advisingRequests = req.player.advisingRequests.slice(0, 20);
    pushActivity(req.player, 'Mengajukan pertemuan perwalian', 'calendar-plus');
    res.redirect('/rencana-studi/perwalian?sent=1');
  });

  portalRoute('/rencana-studi/krs', 'Pengisian KRS', 'krs', renderKrs);
  app.post('/rencana-studi/krs', requirePlayer, (req, res) => {
    const raw = req.body?.course;
    const requested = (Array.isArray(raw) ? raw : raw ? [raw] : [])
      .filter(code => availableKrsCourses.some(course => course.code === code));
    const reason = parseBodyString(req.body?.reason, 1000);
    if (!requested.length || !reason) return res.redirect('/rencana-studi/krs?error=1');
    req.player.krsRequests.unshift({ courses: requested, reason, at: new Date().toISOString() });
    req.player.krsRequests = req.player.krsRequests.slice(0, 20);
    pushActivity(req.player, 'Mengajukan perubahan KRS', 'clipboard-list');
    res.redirect('/rencana-studi/krs?sent=1');
  });

  portalRoute('/kemahasiswaan', 'Kemahasiswaan', 'kemahasiswaan', renderStudentLife);
  portalRoute('/spp', 'SPP', 'spp', renderSpp);
  portalRoute('/notifikasi', 'Notifikasi', 'notifikasi', renderNotifications);
  portalRoute('/pengumuman', 'Pengumuman', 'pengumuman', renderAnnouncements);
  portalRoute('/aktivitas', 'Aktivitas', 'aktivitas', renderActivity);

  portalRoute('/bantuan', 'Help Center', 'bantuan', renderHelp);
  app.post('/bantuan', requirePlayer, (req, res) => {
    const categories = new Set(['Akademik', 'Keuangan', 'Akun dan Password', 'LMS', 'Lainnya']);
    const category = categories.has(req.body?.category) ? req.body.category : 'Lainnya';
    const subject = parseBodyString(req.body?.subject, 120);
    const message = parseBodyString(req.body?.message, 2000);
    if (!subject || !message) return res.redirect('/bantuan?error=1');
    req.player.tickets.unshift({ category, subject, message, at: new Date().toISOString() });
    req.player.tickets = req.player.tickets.slice(0, 20);
    pushActivity(req.player, 'Mengirim tiket bantuan', 'life-ring');
    res.redirect('/bantuan?sent=1');
  });

  portalRoute('/ssc', 'Student Service Center', 'ssc', renderSsc);
  app.post('/ssc', requirePlayer, (req, res) => {
    const service = sscServices.find(item => item.id === req.body?.service);
    const details = parseBodyString(req.body?.details, 2000);
    if (!service || !details) return res.redirect('/ssc?error=1');
    req.player.sscRequests.unshift({ service: service.name, details, at: new Date().toISOString() });
    req.player.sscRequests = req.player.sscRequests.slice(0, 20);
    pushActivity(req.player, `Mengajukan layanan SSC: ${service.name}`, 'headset');
    res.redirect('/ssc?sent=1');
  });

  portalRoute('/lms/newlms', 'NewLMS', 'newlms', renderNewLms);
  portalRoute('/lms/evieta', 'Evieta', 'evieta', renderEvieta);
  app.get('/lms/newlms/tugas/:id', requirePlayer, (req, res) => {
    sendPortalPage(res, req.player, 'Detail Tugas', 'newlms',
      renderAssignment({ player: req.player, id: req.params.id, query: req.query }));
  });
  app.post('/lms/newlms/tugas/:id', requirePlayer, (req, res) => {
    const assignment = assignmentById[req.params.id];
    if (!assignment) {
      res.status(404);
      return sendPortalPage(res, req.player, 'Halaman Tidak Ditemukan', 'not-found', renderNotFound());
    }
    const link = parseBodyString(req.body?.link, 1000);
    const note = parseBodyString(req.body?.note, 500);
    let parsed;
    try { parsed = new URL(link); } catch { parsed = null; }
    if (!parsed || !['http:', 'https:'].includes(parsed.protocol)) {
      return res.redirect(`/lms/newlms/tugas/${assignment.id}?error=link`);
    }
    req.player.submissions[`newlms:${assignment.id}`] = { link, note, at: new Date().toISOString() };
    pushActivity(req.player, `Mengumpulkan tugas: ${assignment.title}`, 'upload');
    res.redirect(`/lms/newlms/tugas/${assignment.id}?submitted=1`);
  });
  app.get('/lms/evieta/kuis/:id', requirePlayer, (req, res) => {
    sendPortalPage(res, req.player, 'Detail Kuis', 'evieta',
      renderQuiz({ id: req.params.id }));
  });

  portalRoute('/pesan', 'Pesan', 'pesan', renderMessages);
  app.post('/pesan', requirePlayer, (req, res) => {
    const recipients = new Set(['Dr. Rani Prameswari (Dosen Wali)', 'Admin Akademik', 'Helpdesk HamPORTAL']);
    const to = recipients.has(req.body?.to) ? req.body.to : 'Admin Akademik';
    const subject = parseBodyString(req.body?.subject, 120);
    const message = parseBodyString(req.body?.message, 2000);
    if (!subject || !message) return res.redirect('/pesan?error=1');
    req.player.messages.unshift({ to, subject, message, at: new Date().toISOString() });
    req.player.messages = req.player.messages.slice(0, 20);
    pushActivity(req.player, 'Mengirim pesan melalui portal', 'comment-dots');
    res.redirect('/pesan?sent=1');
  });

  portalRoute('/tentang', 'Tentang', 'tentang', renderAbout);

  app.use((req, res) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/assets/')) {
      return res.status(404).json({ message: 'Halaman tidak ditemukan.' });
    }
    if (!req.player) return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
    res.status(404);
    sendPortalPage(res, req.player, 'Halaman Tidak Ditemukan', 'not-found', renderNotFound());
  });
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    res.status(error.status === 413 ? 413 : 400).json({ message: 'Permintaan tidak valid.' });
  });
  const server = await new Promise((resolve, reject) => {
    const server = app.listen(port, host, () => resolve(server));
    server.once('error', reject);
  });
  origin = process.env.PUBLIC_ORIGIN || `http://127.0.0.1:${server.address().port}`;
  try {
    const parsed = new URL(origin);
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) throw new Error();
  } catch {
    server.close();
    throw new Error('PUBLIC_ORIGIN must be an exact HTTP(S) origin without a trailing slash.');
  }
  allowedOrigins = new Set([origin]);
  if (!process.env.PUBLIC_ORIGIN) allowedOrigins.add(`http://localhost:${server.address().port}`);
  return { server, origin, close: () => new Promise(resolve => server.close(resolve)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const challenge = await createChallenge();
  console.log(`HamPORTAL: ${challenge.origin}`);
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => {
    await challenge.close();
    process.exit(0);
  });
}
