'use strict';
(async () => {
  const { $, $$, api, esc, fx, ago, drawer, checksHtml, classBadge, sparkline } = RoT;
  await RoT.shell('Agricultural Plots');

  const res = await api('/api/plots');
  const plots = res.data;
  let filter = 'all';

  const art = `<svg class="plot-art" viewBox="0 0 100 100" fill="none" stroke="#2fd58b" stroke-width="1.2">
    <path d="M50 95V50M50 50C50 30 35 18 15 18c0 20 15 32 35 32zM50 55c0-16 12-28 32-28 0 16-12 28-32 28z"/></svg>`;

  function render() {
    const list = plots.filter((p) =>
      filter === 'all' ? true : filter === 'mine' ? (p.access.telemetryWrite || p.access.harvestCustody) : p.classification !== 'STANDARD');
    $('#plots').innerHTML = list.map((p) => `
      <div class="card plot-card" data-id="${esc(p.id)}">${art}
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="code">${esc(p.id)} · ${esc(p.zone)}</span>
          <span class="badge ${classBadge(p.classification)}">${esc(p.classification)}</span>
        </div>
        <div class="title">${esc(p.name)}</div>
        <div class="crop">${esc(p.crop)} · ${esc(p.growthStage)}</div>
        <div class="metrics">
          <div class="metric"><div class="k">Moisture</div><div class="v">${fx(p.latest?.moisture)}<span class="dim" style="font-size:11px">%</span></div></div>
          <div class="metric"><div class="k">pH</div><div class="v">${fx(p.latest?.ph, 2)}</div></div>
          <div class="metric"><div class="k">Nitrogen</div><div class="v">${fx(p.latest?.nitrogen, 0)}<span class="dim" style="font-size:11px">ppm</span></div></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:6px">
          <span class="dim">Harvest readiness</span><span class="mono">${p.harvestStatus === 'SCHEDULED' ? 'SCHEDULED' : p.readiness.score + '%'}</span>
        </div>
        <div class="progress ${p.readiness.ready ? '' : 'warn'}"><span style="width:0" data-w="${p.harvestStatus === 'SCHEDULED' ? 100 : p.readiness.score}"></span></div>
        <div style="display:flex;gap:6px;margin-top:14px;flex-wrap:wrap">
          ${p.access.telemetryWrite ? '<span class="badge b-green">Telemetry owner</span>' : ''}
          ${p.access.harvestCustody ? '<span class="badge b-lime">Harvest custodian</span>' : ''}
          ${p.vaultLinked ? '<span class="badge b-red">Vault-linked</span>' : ''}
          <span class="badge b-gray">${p.sensors} probe${p.sensors > 1 ? 's' : ''}</span>
        </div>
      </div>`).join('') || '<div class="empty">No plots match this filter</div>';
    $$('.plot-card').forEach((c) => c.addEventListener('click', () => openPlot(c.dataset.id)));
    setTimeout(() => $$('[data-w]').forEach((s) => { s.style.width = `${s.dataset.w}%`; }), 80);
  }

  async function openPlot(id) {
    const dr = drawer('<div class="skel" style="height:400px;margin-top:30px"></div>');
    const [d, hist] = await Promise.all([api(`/api/plots/${encodeURIComponent(id)}`), api(`/api/telemetry/history?plot=${encodeURIComponent(id)}&limit=36`)]);
    if (!d.ok) { dr.innerHTML = `<div class="empty">${esc(d.error.message)}</div>`; return; }
    const p = d.data;
    const h = hist.data.slice().reverse();
    dr.innerHTML = `<button class="btn btn-ghost btn-sm close">${RoT.icon('x')}</button>
      <div class="eyebrow">${esc(p.id)} · ${esc(p.zone)}</div>
      <h1 style="font-size:24px">${esc(p.name)}</h1>
      <p class="muted" style="margin-top:8px">${esc(p.description)}</p>
      <div class="classif" style="margin-top:12px"><span class="badge ${classBadge(p.classification)}">${esc(p.classification)}</span>
        <span class="badge b-gray">${esc(p.growthStage)}</span>${p.vaultLinked ? '<span class="badge b-red">Vault-linked</span>' : ''}
        <span class="badge ${p.harvestStatus === 'SCHEDULED' ? 'b-green' : 'b-gray'}">${esc(p.harvestStatus)}</span></div>
      <dl class="kv">
        <dt>Crop</dt><dd>${esc(p.crop)}</dd>
        <dt>Area</dt><dd>${fx(p.areaM2)} m²</dd>
        <dt>Planted</dt><dd>${new Date(p.plantedAt).toLocaleDateString()}</dd>
        <dt>Telemetry owner</dt><dd>${esc(p.owner)}</dd>
        <dt>Harvest custodian</dt><dd>${esc(p.custodian)}</dd>
      </dl>
      <div class="section-title">Harvest thresholds</div>
      <dl class="kv" style="margin-top:0">
        <dt>Soil moisture</dt><dd>${p.thresholds.moisture[0]} – ${p.thresholds.moisture[1]} % (window mean)</dd>
        <dt>Soil pH</dt><dd>${p.thresholds.ph[0]} – ${p.thresholds.ph[1]} (every reading)</dd>
        <dt>Nitrogen</dt><dd>≥ ${p.thresholds.nitrogenMin} ppm (every reading)</dd>
        <dt>Provenance</dt><dd>${p.thresholds.requiresReference ? 'reference-grade required' : 'field-grade accepted'}</dd>
      </dl>
      <div class="section-title">Moisture · last ${h.length} readings</div>
      <div style="padding:10px;border:1px solid var(--line);border-radius:10px;background:rgba(5,9,7,.45)">${sparkline(h.map((r) => r.moisture), '#2fd58b', 500, 60)}</div>
      <div class="section-title">Installed probes</div>
      <div class="table-wrap" style="margin:0;border:1px solid var(--line);border-radius:10px"><table>
        <thead><tr><th>Probe</th><th>Class</th><th>Seq head</th><th>Status</th></tr></thead>
        <tbody>${p.sensors.map((s) => `<tr><td><div class="mono">${esc(s.id)}</div><div class="dim" style="font-size:11px">${esc(s.model)} · ${esc(s.firmware)}</div></td>
          <td><span class="badge ${s.calibrationClass === 'reference' ? 'b-cyan' : 'b-gray'}">${esc(s.calibrationClass)}</span></td>
          <td class="mono">${s.lastSequence}</td><td><span class="badge ${s.status === 'ACTIVE' ? 'b-green' : 'b-amber'}">${esc(s.status)}</span></td></tr>`).join('')}</tbody>
      </table></div>
      <div class="section-title">Readiness evaluation · decision window</div>
      ${checksHtml(p.readiness.checks)}
      <div class="dim" style="font-size:11.5px;margin-top:12px">Latest reading ${p.latest ? ago(new Date(p.latest.captured_at).toISOString()) : '—'}</div>`;
    $('.close', dr).addEventListener('click', RoT.closeDrawer);
  }

  $$('#filter button').forEach((b) => b.addEventListener('click', () => {
    $$('#filter button').forEach((x) => x.classList.toggle('on', x === b));
    filter = b.dataset.f; render();
  }));

  render();
  if (location.hash.length > 1) openPlot(decodeURIComponent(location.hash.slice(1)));
})();
