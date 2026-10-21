// End-to-end solver for "mau's blog".
// Walks the whole chain: traversal -> real Wayback lock -> unlock -> letter ->
// 2D room -> 3D house -> all ten notes -> final door -> flag.
import { ROOMS3, OBSTACLES3, NOTE_SPOTS, NOTE_IDS, FINAL_SPOT, START3, WORLD_BOUNDS }
  from './public/game/world.js';

const BASE = process.env.CHALLENGE_URL || 'http://chall.agrihack.my.id:32001';
const WAYBACK = 'https://web.archive.org/web/2/https://mausblog.neocities.org/journal/2024-11-02';
const log = (...a) => console.log(...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let cookie = '';
async function req(path, options = {}) {
  const res = await fetch(BASE + path, { redirect: 'manual', ...options,
    headers: { cookie, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } });
  const sc = res.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  return res;
}
const post = (p, body) => req(p, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

/* ---------- geometry (mirrors the server's own checks) ---------- */
const inside = (x, z) => ROOMS3.some(r => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
const hitsFurniture = (x, z) => OBSTACLES3.some(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
// Keep a margin so interpolated steps between waypoints never clip a corner.
const M = 0.6;
const free = (x, z) => inside(x, z) &&
  !hitsFurniture(x, z) && !hitsFurniture(x + M, z) && !hitsFurniture(x - M, z) &&
  !hitsFurniture(x, z + M) && !hitsFurniture(x, z - M) &&
  inside(x + M, z) && inside(x - M, z) && inside(x, z + M) && inside(x, z - M);

const STEP = 1;
const key = (x, z) => `${Math.round(x / STEP)},${Math.round(z / STEP)}`;
function astar(from, to) {
  const snap = p => [Math.round(p[0] / STEP) * STEP, Math.round(p[1] / STEP) * STEP];
  const [sx, sz] = snap(from); let [gx, gz] = snap(to);
  if (!free(gx, gz)) {                      // nudge the goal to the nearest free cell
    let best = null, bd = 1e9;
    for (let dx = -12; dx <= 12; dx++) for (let dz = -12; dz <= 12; dz++) {
      const x = gx + dx * STEP, z = gz + dz * STEP;
      if (!free(x, z)) continue;
      const d = Math.hypot(x - to[0], z - to[1]);
      if (d < bd) { bd = d; best = [x, z]; }
    }
    if (!best) throw new Error('no free cell near ' + to);
    [gx, gz] = best;
  }
  const h = (x, z) => Math.hypot(x - gx, z - gz);
  const open = new Map([[key(sx, sz), { x: sx, z: sz, g: 0, f: h(sx, sz), parent: null }]]);
  const seen = new Set();
  while (open.size) {
    let cur = null;
    for (const n of open.values()) if (!cur || n.f < cur.f) cur = n;
    open.delete(key(cur.x, cur.z));
    if (Math.hypot(cur.x - gx, cur.z - gz) < STEP * 0.9) {
      const path = []; for (let n = cur; n; n = n.parent) path.unshift([n.x, n.z]); return path;
    }
    seen.add(key(cur.x, cur.z));
    for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const x = cur.x + dx, z = cur.z + dz;
      if (x < WORLD_BOUNDS.minX || x > WORLD_BOUNDS.maxX || z < WORLD_BOUNDS.minZ || z > WORLD_BOUNDS.maxZ) continue;
      if (seen.has(key(x, z)) || !free(x, z)) continue;
      const g = cur.g + STEP, k = key(x, z), ex = open.get(k);
      if (!ex || g < ex.g) open.set(k, { x, z, g, f: g + h(x, z), parent: cur });
    }
  }
  throw new Error(`no path to ${to}`);
}

/* ---------- movement with the server's speed budget ---------- */
let pos = { x: 0, z: 0 };
async function walk3(target, label) {
  const path = astar([pos.x, pos.z], target);
  let batch = [], spent = 0;
  const flush = async () => {
    if (!batch.length) return;
    // 3D regenerates 20 credit/sec (cap 200). Wait for the budget before moving.
    await sleep((spent / 20) * 1000 + 700);
    const r = await post('/api/game/progress', { action: 'move', path: batch });
    if (!r.ok) throw new Error(`move rejected (${r.status}): ${(await r.json()).error}`);
    pos = { x: batch.at(-1).x, z: batch.at(-1).z };
    batch = []; spent = 0;
  };
  for (const [x, z] of path.slice(1)) {
    const d = Math.hypot(x - (batch.at(-1)?.x ?? pos.x), z - (batch.at(-1)?.z ?? pos.z));
    if (spent + d > 70 || batch.length >= 120) await flush();
    batch.push({ x, z }); spent += d;
  }
  await flush();
  log(`   walked to ${label} (${pos.x.toFixed(1)}, ${pos.z.toFixed(1)})`);
}

/* ---------- the run ---------- */
const t0 = Date.now();
log('1. path traversal ->');
const note = await req('/api/project?file=../private/archivist-note.txt');
if (!note.ok) throw new Error('traversal failed');
const noteText = await note.text();
log('   got session + archivist note; it names:',
  /web\.archive\.org — (\S+)/.exec(noteText)?.[1], '/', /(\d+ Nov \d+)/.exec(noteText)?.[1]);

log('2. sealed capture before the lock ->',
  (await req('/archive/20241103/letters/unsent-07.html')).status, '(expect 403)');

log('3. fetching the lock from the REAL Wayback Machine ->');
const wb = await (await fetch(WAYBACK)).text();
const lock = /lock: ([a-z0-9-]+)/.exec(wb)?.[1];
if (!lock) throw new Error('lock not found in the Wayback capture');
log('   recovered:', lock);

log('4. unlock ->', (await post('/api/archive/unlock', { key: lock })).status, '(expect 200)');
log('5. sealed capture after the lock ->',
  (await req('/archive/20241103/letters/unsent-07.html')).status, '(expect 200)');

log('6. starting the run ->', (await post('/api/game/start')).status);

/* 2D room: no collision, generous budget */
const friends = { ley: [510, 178], joe: [244, 244], cing: [186, 122] };
let p2 = { x: 342, z: 300 };
const move2 = async (tx, tz) => {
  const d = Math.hypot(tx - p2.x, tz - p2.z);
  await sleep((d / 150) * 1000 + 800);       // 2D regenerates 150 credit/sec
  const r = await post('/api/game/progress', { action: 'move', x: tx, z: tz });
  if (!r.ok) throw new Error(`2D move rejected: ${(await r.json()).error}`);
  p2 = { x: tx, z: tz };
};
for (const [id, [fx, fz]] of Object.entries(friends)) {
  await move2(fx + 20, fz + 20);
  const t = await post('/api/game/progress', { action: 'talk', id });
  if (!t.ok) throw new Error(`talk ${id} rejected: ${(await t.json()).error}`);
  log(`   talked to ${id} ->`, t.status);
}
await move2(314, 100);
log('7. entering the house ->', (await post('/api/game/progress', { action: 'enter' })).status);
pos = { x: START3.x, z: START3.z };
const entered = Date.now();

/* 3D house: ten notes, in a sane walking order */
const order = ['window', 'photo', 'calendar', 'cup', 'drawing', 'key', 'chair', 'garden', 'voice', 'mirror'];
let n = 0;
for (const id of order) {
  await walk3(NOTE_SPOTS[id], id);
  const r = await post('/api/game/progress', { action: 'note', id });
  if (!r.ok) throw new Error(`note ${id} rejected: ${(await r.json()).error}`);
  log(`8. note ${++n}/10: ${id}`);
}

await walk3(FINAL_SPOT, 'the final door');
log('9. at the final door. elapsed inside:', ((Date.now() - entered) / 60000).toFixed(1), 'min');

let early = await post('/api/game/complete');
log('   completing early ->', early.status, (await early.json()).error || '');

const MIN = 15 * 60 * 1000;
while (Date.now() - entered < MIN + 4000) {
  const left = Math.ceil((MIN + 4000 - (Date.now() - entered)) / 1000);
  process.stdout.write(`\r   time gate: ${left}s remaining   `);
  await sleep(10000);
}
process.stdout.write('\n');

const done = await post('/api/game/complete');
const body = await done.json();
log('10. complete ->', done.status);
log('\nFLAG:', body.flag);
log('line:', body.line);
log('total wall time:', ((Date.now() - t0) / 60000).toFixed(1), 'min');
