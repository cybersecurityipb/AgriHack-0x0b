'use strict';
(async () => {
  const { $, $$, api, esc, ago, checksHtml, classBadge, toast, drawer } = RoT;
  await RoT.shell('Harvest Management');

  async function load() {
    const r = await api('/api/harvest/status');
    const { plots, requests } = r.data;

    $('#plots').innerHTML = plots.map((p) => {
      const passed = p.checks.filter((c) => c.passed).length;
      const scheduled = p.harvestStatus === 'SCHEDULED';
      return `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="mono dim" style="font-size:11.5px">${esc(p.id)}</span>
          <span class="badge ${classBadge(p.classification)}">${esc(p.classification)}</span>
        </div>
        <h2 style="font-size:18px;margin-top:4px">${esc(p.name)}</h2>
        <div class="muted" style="font-size:12.5px;margin-bottom:14px">${esc(p.crop)}</div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:6px">
          <span class="dim">${passed}/${p.checks.length} checks passing</span>
          <span class="badge ${scheduled ? 'b-green' : p.ready ? 'b-lime' : 'b-amber'}">${scheduled ? 'Scheduled' : p.ready ? 'Ready' : 'Not ready'}</span>
        </div>
        <div class="progress ${p.ready || scheduled ? '' : 'warn'}" style="margin-bottom:16px"><span style="width:${scheduled ? 100 : Math.round((passed / p.checks.length) * 100)}%"></span></div>
        ${checksHtml(p.checks)}
        <div style="display:flex;gap:8px;margin-top:16px;align-items:center">
          ${p.vaultLinked ? '<span class="badge b-red">Seals into vault</span>' : ''}
          <span style="flex:1"></span>
          ${p.custodian
            ? `<button class="btn ${p.ready ? 'btn-primary' : ''} btn-sm" data-req="${esc(p.id)}" ${scheduled ? 'disabled' : ''}>${scheduled ? 'Harvest scheduled' : 'Request harvest'}</button>`
            : '<span class="dim" style="font-size:12px">Custody held by Agronomy</span>'}
        </div>
      </div>`;
    }).join('');

    $$('[data-req]').forEach((b) => b.addEventListener('click', () => request(b.dataset.req, b)));

    $('#history').innerHTML = requests.map((q) => `
      <div class="feed-item ${q.status === 'APPROVED' ? 'success' : 'warn'}" data-id="${q.id}" style="cursor:pointer"><div class="pip"></div>
        <div><div class="msg">${esc(q.plot)} · ${esc(q.status)}${q.report.vault_sealed ? ' · vault sealed' : ''}</div>
        <div class="meta">${q.report.checks.filter((c) => !c.passed).map((c) => c.id).join(', ') || 'all checks passed'} · ${ago(q.requestedAt)}</div></div></div>`).join('')
      || '<div class="empty">No harvest requests yet</div>';
    $$('#history [data-id]').forEach((el) => el.addEventListener('click', () => {
      const q = requests.find((x) => String(x.id) === el.dataset.id);
      drawer(`<div class="eyebrow">Harvest request #${q.id}</div><h1 style="font-size:22px">${esc(q.report.plot_name)}</h1>
        <div class="classif" style="margin:10px 0 18px"><span class="badge ${q.status === 'APPROVED' ? 'b-green' : 'b-red'}">${esc(q.status)}</span><span class="badge b-gray">${esc(q.plot)}</span></div>
        ${checksHtml(q.report.checks)}`);
    }));
  }

  async function request(id, btn) {
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Evaluating…';
    const r = await api('/api/harvest/request', { method: 'POST', body: { plot_id: id } });
    if (!r.ok) toast(r.error.message, 'err');
    else if (r.data.status === 'APPROVED') {
      toast(r.data.vault_sealed ? 'Harvest approved: output sealed into the Secure Harvest Vault' : `Harvest approved for ${id}`);
      if (r.data.vault_sealed) setTimeout(() => { location.href = '/vault'; }, 1400);
    } else toast(`Harvest denied for ${id}: ${r.data.checks.filter((c) => !c.passed).map((c) => c.id).join(', ')}`, 'err');
    load();
  }

  load();
})();
