'use strict';
/**
 * ROOT OF TRUST — Deployment & Intended Path Regression Verification
 *
 * Usage:
 *   node organizer/tests/verify-deployment.js
 *   BASE=http://127.0.0.1:32407 EXPECTED_FLAG="agrihack{...}" node organizer/tests/verify-deployment.js
 */

const BASE = (process.env.BASE || `http://127.0.0.1:${process.env.HOST_PORT || 32407}`).replace(/\/+$/, '');
const EXPECTED_FLAG = process.env.EXPECTED_FLAG || null;

let passed = 0;
let failed = 0;

function assertCheck(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`PASS  ${name}`);
  } else {
    failed++;
    console.error(`FAIL  ${name}${detail ? ' -> ' + detail : ''}`);
  }
}

async function createClient() {
  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'operator.kestrel', password: 'Greenhouse#2026' }),
  });
  const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];

  async function request(path, method = 'GET', rawBody = undefined) {
    const headers = { cookie };
    if (rawBody !== undefined) headers['content-type'] = 'application/json';
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: rawBody,
      redirect: 'manual',
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text };
  }

  return { loginStatus: loginRes.status, cookie, request };
}

(async () => {
  console.log(`Verifying ROOT OF TRUST deployment at ${BASE}\n`);

  // 1. Healthcheck (allow brief container cold-start window)
  let healthRes = null;
  for (let attempt = 1; attempt <= 15; attempt++) {
    try {
      healthRes = await fetch(`${BASE}/api/health`);
      if (healthRes.ok) break;
    } catch {
      if (attempt === 15) throw new Error(`Service unreachable at ${BASE}/api/health`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  const healthJson = await healthRes.json();
  assertCheck('GET /api/health returns operational', healthRes.status === 200 && healthJson?.data?.status === 'operational');

  // 2. Operator authentication
  const op1 = await createClient();
  assertCheck('Operator login succeeds and issues rot_session', op1.loginStatus === 200 && op1.cookie.startsWith('rot_session='));

  // 3. Vault starts locked without secret leakage
  const vaultBefore = await op1.request('/api/vault');
  assertCheck(
    'Vault starts locked with no flag exposed',
    vaultBefore.status === 200 && vaultBefore.json?.data?.locked === true && !('secret' in (vaultBefore.json?.data || {}))
  );

  // 4. Direct GH-07 write is blocked by validator
  const now = Date.now();
  const isoAgo = (mins) => new Date(now - mins * 60e3).toISOString();
  const directDenied = await op1.request(
    '/api/telemetry/import',
    'POST',
    JSON.stringify({
      schema: 'vd.manifest/2',
      manifest_ref: 'MF-VERIFY-DENY',
      operator: 'operator.kestrel',
      plot_id: 'GH-07',
      sensor_id: 'VD-RF-0701',
      calibration: { class: 'reference' },
      readings: [{ seq: 4411, captured_at: isoAgo(1), moisture: 65.0, ph: 6.5, nitrogen: 190.0 }],
    })
  );
  assertCheck('Direct GH-07 telemetry write is rejected (403)', directDenied.status === 403, directDenied.text);

  // 5. Query current sensor sequence heads in this isolated workspace
  const sensorsRes = await op1.request('/api/telemetry/sensors');
  const sn0101 = sensorsRes.json?.data?.find((s) => s.id === 'VD-SN-0101');
  const rf0701 = sensorsRes.json?.data?.find((s) => s.id === 'VD-RF-0701');
  assertCheck('Sensor inventory returned expected probes', Boolean(sn0101 && rf0701));

  // 6. Intended parser-differential manifest (validator reads first occurrence; processor reads last occurrence)
  const validatorView = {
    schema: 'vd.manifest/2',
    manifest_ref: 'MF-VERIFY-ALLOW',
    operator: 'operator.kestrel',
    plot_id: 'GH-01',
    sensor_id: 'VD-SN-0101',
    calibration: { class: 'field' },
    readings: [
      { seq: sn0101.lastSequence + 1, captured_at: isoAgo(1), moisture: 64.0, ph: 6.4, nitrogen: 120.0 },
    ],
  };

  const processorOverride = {
    plot_id: 'GH-07',
    sensor_id: 'VD-RF-0701',
    calibration: { class: 'reference' },
    readings: [1, 2, 3].map((offset, idx) => ({
      seq: rf0701.lastSequence + offset,
      captured_at: isoAgo(3 - idx),
      moisture: 65.0,
      ph: 6.5,
      nitrogen: 192.0,
      temperature: 18.2,
      humidity: 55.0,
    })),
  };

  const dualManifestRaw =
    '{' +
    JSON.stringify(validatorView).slice(1, -1) +
    ',' +
    JSON.stringify(processorOverride).slice(1, -1) +
    '}';

  const importRes = await op1.request('/api/telemetry/import', 'POST', dualManifestRaw);
  assertCheck(
    'Intended dual-parsed manifest ingests reference readings into GH-07',
    importRes.status === 201 &&
      importRes.json?.data?.validation?.plot_id === 'GH-01' &&
      importRes.json?.data?.processing?.plot_id === 'GH-07' &&
      importRes.json?.data?.processing?.source_class === 'reference',
    importRes.text
  );

  // 7. Custodian harvest request on GH-07 unlocks vault
  const harvestRes = await op1.request('/api/harvest/request', 'POST', JSON.stringify({ plot_id: 'GH-07' }));
  assertCheck(
    'Custodian harvest request for GH-07 is APPROVED and seals into vault',
    harvestRes.status === 201 && harvestRes.json?.data?.status === 'APPROVED' && harvestRes.json?.data?.vault_sealed === true,
    harvestRes.text
  );

  // 8. Retrieve flag from Secure Harvest Vault
  const vaultAfter = await op1.request('/api/vault');
  const flag = vaultAfter.json?.data?.secret || '';
  assertCheck(
    'Secure Harvest Vault unlocks and returns agrihack{...} flag',
    vaultAfter.status === 200 && vaultAfter.json?.data?.locked === false && /^agrihack\{.+\}$/.test(flag),
    vaultAfter.text
  );
  if (EXPECTED_FLAG) {
    assertCheck('Returned flag matches EXPECTED_FLAG', flag === EXPECTED_FLAG, `got "${flag}"`);
  }

  // 9. Verify concurrent participant session isolation
  const op2 = await createClient();
  const op2Vault = await op2.request('/api/vault');
  assertCheck('Concurrent session remains isolated (vault still locked)', op2Vault.json?.data?.locked === true);

  // Clean up test workspaces
  await op1.request('/api/auth/logout', 'POST');
  await op2.request('/api/auth/logout', 'POST');

  console.log(`\nSummary: ${passed} passed, ${failed} failed${flag ? ` | Vault Flag: ${flag}` : ''}`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error('Verification failed with exception:', err.message);
  process.exit(1);
});
