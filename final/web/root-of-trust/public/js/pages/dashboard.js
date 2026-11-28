'use strict';
(async () => {
  const { $, api, esc, fx, ago, time, icon, lineChart, sparkline, gauge, animateGauges, classBadge } = RoT;
  const profile = await RoT.shell('Overview');

  const h = new Date().getHours();
  $('#greeting').textContent = `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${profile ? profile.displayName : 'operator'}`;

  const [ov, plots, act] = await Promise.all([api('/api/overview'), api('/api/plots'), api('/api/activity')]);
  const o = ov.data;

  // ---- stat cards --------------------------------------------------------
  const sensorsActive = o.sensors.ACTIVE || 0;
  const sensorsTotal = Object.values(o.sensors).reduce((a, b) => a + b, 0);
  const mo = o.trend.map((t) => t.moisture);
  $('#stats').innerHTML = `
    <div class="card stat"><div class="icon">${icon('plots')}</div><div class="label">Active plots</div>
      <div class="value">${o.plots.total}<small>plots</small></div><div class="delta">${fx(o.plots.areaM2, 0)} m² under cultivation</div>
      <div class="spark">${sparkline([3, 4, 4, 5, 5, 6, 6, o.plots.total])}</div></div>
    <div class="card stat"><div class="icon">${icon('cpu')}</div><div class="label">Sensor mesh</div>
      <div class="value">${sensorsActive}<small>/ ${sensorsTotal}</small></div><div class="delta">${o.sensors.MAINTENANCE || 0} probe(s) in maintenance</div>
      <div class="spark">${sparkline(o.trend.map((t) => t.humidity), '#5cc8d6')}</div></div>
    <div class="card stat"><div class="icon">${icon('drop')}</div><div class="label">Soil moisture</div>
      <div class="value">${fx(o.environment.moisture)}<small>%</small></div><div class="delta">Facility mean · 3h</div>
      <div class="spark">${sparkline(mo)}</div></div>
    <div class="card stat"><div class="icon">${icon('harvest')}</div><div class="label">Harvest readiness</div>
      <div class="value">${o.plots.ready}<small>/ ${o.plots.total} ready</small></div><div class="delta">${o.plots.scheduled} harvest(s) scheduled</div>
      <div class="spark">${sparkline(o.trend.map((t) => t.temperature), '#e8b04a')}</div></div>`;

  // ---- trend chart -------------------------------------------------------
  lineChart($('#trend-chart'), {
    labels: o.trend.map((t) => time(t.t)),
    series: [
      { name: 'Moisture', color: '#2fd58b', values: o.trend.map((t) => t.moisture) },
      { name: 'Humidity', color: '#5cc8d6', values: o.trend.map((t) => t.humidity) },
      { name: 'Canopy', color: '#e8b04a', values: o.trend.map((t) => t.temperature) },
    ],
  });

  // ---- gauges ------------------------------------------------------------
  const e = o.environment;
  $('#gauges').innerHTML =
    gauge(e.moisture, { label: 'Soil moisture', unit: '%' }) +
    gauge(e.ph, { min: 4, max: 9, label: 'Soil pH', unit: 'pH', color: '#b5d96a', d: 2 }) +
    gauge(e.nitrogen, { max: 250, label: 'Nitrogen', unit: 'ppm', color: '#5cc8d6', d: 0 }) +
    gauge(e.temperature, { max: 40, label: 'Canopy temp', unit: '°C', color: '#e8b04a' }) +
    gauge(e.humidity, { label: 'Air humidity', unit: '%RH', color: '#2fd58b' });
  animateGauges($('#gauges'));

  // ---- plots table -------------------------------------------------------
  $('#plot-rows').innerHTML = plots.data.map((p) => `
    <tr class="clickable" data-href="/plots#${esc(p.id)}">
      <td><div style="font-weight:600">${esc(p.name)}</div><div class="mono dim" style="font-size:11px">${esc(p.id)} · ${esc(p.zone)}</div></td>
      <td class="muted">${esc(p.crop)}</td>
      <td><span class="badge ${classBadge(p.classification)}">${esc(p.classification)}</span></td>
      <td class="mono">${fx(p.latest?.moisture)}%</td>
      <td class="mono">${fx(p.latest?.ph, 2)}</td>
      <td class="mono">${fx(p.latest?.nitrogen, 0)}</td>
      <td style="min-width:130px"><div class="progress ${p.readiness.ready ? '' : 'warn'}"><span style="width:0" data-w="${p.readiness.score}"></span></div>
        <div class="dim mono" style="font-size:10.5px;margin-top:4px">${p.harvestStatus === 'SCHEDULED' ? 'HARVEST SCHEDULED' : p.readiness.ready ? 'READY' : `${p.readiness.score}% of checks`}</div></td>
    </tr>`).join('');
  document.querySelectorAll('tr[data-href]').forEach((tr) => tr.addEventListener('click', () => { location.href = tr.dataset.href; }));
  setTimeout(() => document.querySelectorAll('[data-w]').forEach((s) => { s.style.width = `${s.dataset.w}%`; }), 100);

  // ---- activity feed -----------------------------------------------------
  $('#feed').innerHTML = act.data.map((a, i) => `
    <div class="feed-item ${esc(a.level)}" style="animation-delay:${i * 0.03}s"><div class="pip"></div>
      <div><div class="msg">${esc(a.message)}</div><div class="meta">${esc(a.category)} · ${ago(a.ts)}</div></div></div>`).join('');

  // ---- sync panel --------------------------------------------------------
  $('#sync-pill').innerHTML = `<span class="dot"></span>Last sync ${ago(o.telemetry.lastSync)}`;
  const gws = [['VD-GW-01', 'North Atrium', 'online', 18], ['VD-GW-02', 'East Wing', 'online', 23], ['VD-GW-03', 'Climate Vault B', 'online', 41], ['VD-GW-07', 'Root Vault', 'sealed', 0]];
  $('#sync').innerHTML = `
    <dl class="kv" style="margin-top:0">
      <dt>Frames stored</dt><dd>${o.telemetry.frames.toLocaleString()}</dd>
      <dt>Last frame</dt><dd>${o.telemetry.lastSync ? RoT.dateTime(o.telemetry.lastSync) : '—'}</dd>
      <dt>Manifest schema</dt><dd>vd.manifest/2</dd>
      <dt>Vault state</dt><dd style="color:${o.vaultLocked ? 'var(--red)' : 'var(--emerald)'}">${o.vaultLocked ? 'SEALED' : 'RELEASED'}</dd>
    </dl>
    <div class="section-title">Edge gateways</div>
    ${gws.map(([id, zone, st, lat]) => `<div class="req"><span class="dot ${st === 'sealed' ? 'warn' : ''}"></span>
      <div style="flex:1"><div class="mono">${id}</div><div class="dim" style="font-size:11.5px">${zone}</div></div>
      <span class="badge ${st === 'sealed' ? 'b-amber' : 'b-green'}">${st}</span><span class="mono dim" style="width:48px;text-align:right">${lat ? lat + 'ms' : '—'}</span></div>`).join('')}`;
})();
