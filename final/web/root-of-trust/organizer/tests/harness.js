// Organizer functional test harness for ROOT OF TRUST (private, not distributed).
const BASE = process.env.BASE || 'http://localhost:3311';
let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) passed++; else failed++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond || !extra ? '' : '  -> ' + extra}`);
}
async function login(username = 'operator.kestrel', password = 'Greenhouse#2026') {
  const r = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  async function call(path, method = 'GET', body) {
    const opts = { method, headers: { cookie }, redirect: 'manual' };
    if (body !== undefined) { opts.headers['content-type'] = 'application/json'; opts.body = typeof body === 'string' ? body : JSON.stringify(body); }
    const res = await fetch(BASE + path, opts);
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text };
  }
  return { status: r.status, cookie, call };
}
const iso = (minsAgo) => new Date(Date.now() - minsAgo * 60e3).toISOString();
const done = () => { console.log(`\n${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0; };
module.exports = { BASE, check, login, iso, done };
