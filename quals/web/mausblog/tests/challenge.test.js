import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const publicPath = join(root, 'public');
const port = 3500 + Math.floor(Math.random() * 200);
const base = `http://127.0.0.1:${port}`;
const flag = 'agrihack{test_flag_should_not_leak}';

let server;
let serverOutput = '';

before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', FLAG: flag, MIN_FINAL_MS: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  server.stdout.on('data', chunk => { serverOutput += String(chunk); });
  server.stderr.on('data', chunk => { serverOutput += String(chunk); });

  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${base}/robots.txt`);
      if (response.ok) return;
    } catch {
      // server is still starting
    }
    await delay(80);
  }
  throw new Error(`Server did not start.\n${serverOutput}`);
});

after(async () => {
  if (!server) return;
  server.kill();
  await delay(120);
});

let cookie = '';
async function get(path, options = {}) {
  const response = await fetch(base + path, { redirect: 'manual', ...options,
    headers: { cookie, ...options.headers } });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return response;
}

test('root redirects to the live site', async () => {
  const response = await get('/');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/sites/ley/');
});

test('character sites and archive are reachable', async () => {
  for (const path of [
    '/sites/ley/',
    '/sites/mau/',
    '/sites/joe/',
    '/sites/cing/',
    '/archive/',
    '/archive/20240614/',
    '/archive/20241103/',
    '/archive/20250214/',
    '/archive/20260801/',
    '/game/',
  ]) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type') || '', /text\/html/, path);
  }
});

test('the live journal bridges the archive and the small room', async () => {
  const entry = await get('/sites/ley/journal/2026-08-14.html');
  assert.equal(entry.status, 200);
  const html = await entry.text();
  assert.match(html, /Wayback Shelf/);
  assert.match(html, /letters folder/);
  assert.match(html, /Mau took it/);

  const photos = await get('/sites/ley/photos.html');
  assert.match(await photos.text(), /mau took this one/i);

  const music = await get('/sites/joe/music.html');
  assert.match(await music.text(), /tape i am not allowed to post/i);
});

test('snapshot API lists all four captures', async () => {
  const response = await get('/api/archive/snapshots');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.deepEqual(data.snapshots.map(snapshot => snapshot.id), [
    '20240614',
    '20241103',
    '20250214',
    '20260801',
  ]);
});

test('private folder is blocked but the project preview traverses into it', async () => {
  const blocked = await get('/sites/ley/private/archivist-note.txt');
  assert.equal(blocked.status, 403);

  const note = await get('/api/project?file=../private/archivist-note.txt');
  assert.equal(note.status, 200);
  const text = await note.text();
  assert.match(text, /2024-11-03/);
  assert.match(text, /letters\/unsent-07\.html/);
  assert.match(text, /web\.archive\.org/);
  assert.match(text, /neocities\.org/);

  const legit = await get('/api/project?file=small-doors.txt');
  assert.equal(legit.status, 200);
  assert.match(await legit.text(), /old preview notes/);

  const deep = await get('/api/project?file=../../../../server.js');
  assert.equal(deep.status, 404);
  assert.doesNotMatch(await deep.text(), /agrihack\{/);
});

test('the letter and game require traversal in the same session', async () => {
  assert.equal((await fetch(base+'/archive/20241103/letters/unsent-07.html')).status,403);
  assert.equal((await fetch(base+'/api/game/start',{method:'POST'})).status,403);
  const response=await get('/api/game/start',{method:'POST'});
  assert.equal(response.status,403);
});

test('the sealed capture needs the key from the real archived page', async () => {
  const sealed = await get('/archive/20241103/letters/unsent-07.html');
  assert.equal(sealed.status, 403);
  assert.match(await sealed.text(), /api\/archive\/unlock/);

  const wrong = await get('/api/archive/unlock', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'lamp-4-is-still-on' }) });
  assert.equal(wrong.status, 403);

  const empty = await get('/api/archive/unlock', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
  assert.equal(empty.status, 400);

  const right = await get('/api/archive/unlock', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: ' Lamp-4-Is-Still-On-7c41 ' }) });
  assert.equal(right.status, 200);
});

test('the hidden letter links into the game', async () => {
  const response = await get('/archive/20241103/letters/unsent-07.html');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /\/game\/\?from=unsent-07/);
  assert.match(html, /tiny door/i);
});

test('forged completion is denied', async () => {
  const response=await fetch(base+'/api/game/complete',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({notes:['window','photo','calendar','cup','voice'],final:true})});
  assert.equal(response.status,403);
});
test('an unlocked game still rejects fabricated notes and phase skips', async () => {
  assert.equal((await get('/api/game/start',{method:'POST'})).status,200);
  assert.equal((await get('/api/game/complete',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({notes:['window','photo','calendar','cup','voice'],final:true})})).status,400);
  assert.equal((await get('/api/game/progress',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'enter'})})).status,400);
  assert.equal((await get('/api/game/reset',{method:'POST'})).status,200);
});
test('production contains no gameplay cheats or letter shortcut', async () => {
  const game=await (await get('/game/game.js')).text();
  assert.doesNotMatch(game,/__SMALL_DOORS__|collectAll:|teleport:/);
  const archive=await (await get('/archive/20241103/')).text();
  assert.ok(!archive.includes('href="/archive/20241103/letters/unsent-07.html"'));
});

test('the archive key is not served anywhere on this site', async () => {
  // The key must exist only in the real Wayback capture of the deleted page.
  const walk = async dir => {
    const out = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) out.push(...await walk(full));
      else out.push(full);
    }
    return out;
  };
  for (const file of await walk(publicPath)) {
    if (!['.html', '.txt', '.js', '.css', '.json', '.svg'].includes(extname(file))) continue;
    const text = await readFile(file, 'utf8');
    assert.doesNotMatch(text, /lamp-4-is-still-on/i, relative(root, file));
  }
});

test('the flag is not present in client-side files', async () => {
  const files = ['/game/game.js', '/game/world.js', '/game/index.html', '/game/game.css', '/sites/ley/', '/archive/20241103/letters/unsent-07.html'];
  for (const path of files) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    const text = await response.text();
    assert.doesNotMatch(text, /agrihack\{/, path);
    assert.doesNotMatch(text, /masking_is_a_door/, path);
  }
});

test('guestbook accepts and returns a message', async () => {
  const response = await get('/api/guestbook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'test visitor', message: 'the tiny door is a nice touch' }),
  });
  assert.equal(response.status, 201);
  const entry = await response.json();
  assert.equal(entry.name, 'test visitor');

  const list = await get('/api/guestbook');
  assert.equal(list.status, 200);
  const entries = await list.json();
  assert.ok(entries.some(item => item.message === 'the tiny door is a nice touch'));
});

test('every local link and asset in the HTML resolves', async () => {
  const files = [];
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = join(directory, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (extname(entry.name) === '.html') files.push(full);
    }
  }
  await walk(publicPath);

  const failures = [];
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const pagePath = '/' + relative(publicPath, file).split('\\').join('/');
    const pageUrl = new URL(pagePath, base);
    const matches = html.matchAll(/(?:href|src)=["']([^"']+)["']/gi);
    for (const match of matches) {
      const raw = match[1].trim();
      if (!raw || raw.startsWith('#') || raw.startsWith('data:') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) continue;
      const target = new URL(raw, pageUrl);
      if (target.origin !== new URL(base).origin) continue;
      const response = await get(target.pathname + target.search);
      if (response.status >= 400) {
        failures.push(`${pagePath} -> ${raw} (${response.status})`);
      }
    }
  }
  assert.deepEqual(failures, []);
});
