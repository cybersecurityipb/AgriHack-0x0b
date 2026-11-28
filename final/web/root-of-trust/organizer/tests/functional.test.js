// Functional tests: auth, pages, API, normal manifest + harvest workflow, isolation.
const { BASE, check, login, iso, done } = require('./harness');

(async () => {
  check('bad password rejected', (await login('operator.kestrel', 'nope')).status === 401);
  const A = await login();
  check('login succeeds', A.status === 200 && A.cookie.startsWith('rot_session='));
  check('API requires auth', (await fetch(`${BASE}/api/plots`)).status === 401);
  check('pages redirect when anonymous', (await fetch(`${BASE}/vault`, { redirect: 'manual' })).status === 302);

  for (const p of ['/dashboard', '/plots', '/telemetry', '/manifests', '/harvest', '/docs', '/vault']) {
    const r = await A.call(p); check(`page ${p}`, r.status === 200 && r.text.includes('</html>'));
  }
  for (const p of ['/api/user/profile', '/api/plots', '/api/plots/GH-07', '/api/telemetry/sensors',
    '/api/telemetry/history?plot=GH-07', '/api/harvest/status', '/api/overview', '/api/activity', '/api/telemetry/manifests']) {
    const r = await A.call(p); check(`api ${p}`, r.status === 200 && r.json && r.json.ok);
  }

  const v0 = await A.call('/api/vault');
  check('vault locked at start', v0.json.data.locked === true && !('secret' in v0.json.data));

  const m = (over) => ({ schema: 'vd.manifest/2', manifest_ref: 'MF-QA-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    operator: 'operator.kestrel', plot_id: 'GH-02', sensor_id: 'VD-SN-0201', calibration: { class: 'field' }, ...over });
  const rd = (seq, mins, n) => ({ seq, captured_at: iso(mins), moisture: 61, ph: 6.5, nitrogen: n, temperature: 22, humidity: 60 });

  let r = await A.call('/api/telemetry/import', 'POST', m({ readings: [rd(656, 3, 128), rd(657, 2, 128), rd(658, 1, 128)] }));
  check('valid manifest accepted', r.status === 201, r.text);
  r = await A.call('/api/telemetry/import', 'POST', m({ readings: [rd(658, 1, 128)] }));
  check('sequence replay rejected', r.status === 422, r.text);
  r = await A.call('/api/telemetry/import', 'POST', m({ readings: [rd(700, 1, 190)] }));
  check('field probe nitrogen range enforced', r.status === 422, r.text);
  r = await A.call('/api/telemetry/import', 'POST', m({ operator: 'agr.lindqvist', readings: [rd(700, 1, 100)] }));
  check('operator mismatch rejected', r.status === 403, r.text);
  r = await A.call('/api/telemetry/import', 'POST', m({ plot_id: 'GH-04', sensor_id: 'VD-SN-0401', readings: [rd(1875, 1, 100)] }));
  check('non-owned plot rejected', r.status === 403 && r.json.error.code === 'PLOT_WRITE_DENIED', r.text);
  r = await A.call('/api/telemetry/import', 'POST', m({ calibration: { class: 'reference' }, readings: [rd(700, 1, 100)] }));
  check('reference calibration denied for L1', r.status === 403, r.text);
  r = await A.call('/api/telemetry/import', 'POST', m({ readings: [rd(700, -30, 100)] }));
  check('future timestamp rejected', r.status === 422 && r.json.error.code === 'FUTURE_TIMESTAMP', r.text);
  r = await A.call('/api/telemetry/import', 'POST', '{"schema": ');
  check('malformed JSON rejected', r.status === 400, r.text);

  r = await A.call('/api/harvest/request', 'POST', { plot_id: 'GH-04' });
  check('non-custodian harvest rejected', r.status === 403, r.text);
  r = await A.call('/api/harvest/request', 'POST', { plot_id: 'GH-01' });
  check('GH-01 denied on stale baseline', r.json.data.status === 'DENIED', r.text);
  r = await A.call('/api/harvest/request', 'POST', { plot_id: 'GH-02' });
  check('GH-02 approved after fresh manifest', r.status === 201 && r.json.data.status === 'APPROVED' && !r.json.data.vault_sealed, r.text);
  r = await A.call('/api/harvest/request', 'POST', { plot_id: 'GH-02' });
  check('repeat harvest rejected', r.status === 409, r.text);
  r = await A.call('/api/harvest/request', 'POST', { plot_id: 'GH-07' });
  check('GH-07 denied on baseline', r.json.data.status === 'DENIED', r.text);
  check('vault still locked', (await A.call('/api/vault')).json.data.locked === true);

  // Isolation: second session sees a pristine workspace
  const B = await login();
  const hb = await B.call('/api/harvest/status');
  check('session B isolated from A', hb.json.data.requests.length === 0 && hb.json.data.plots.every((p) => p.harvestStatus === 'GROWING'));
  const mb = await B.call('/api/telemetry/manifests');
  check('session B has no manifests', mb.json.data.length === 0);

  // Reset
  r = await A.call('/api/workspace/reset', 'POST');
  check('workspace reset', r.status === 200);
  const ha = await A.call('/api/harvest/status');
  check('reset restores baseline', ha.json.data.requests.length === 0);

  // Logout
  await A.call('/api/auth/logout', 'POST');
  check('logout invalidates session', (await A.call('/api/plots')).status === 401);
  done();
})();
