/* ==========================================================================
   ROOT OF TRUST — shared frontend runtime
   Builds the application shell and exposes helpers used by page scripts.
   ========================================================================== */
'use strict';

const RoT = (() => {
  // ---------------------------------------------------------------- icons --
  const I = {
    overview: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
    plots: '<path d="M12 22V12M12 12C12 7 8 4 3 4c0 5 4 8 9 8zM12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/>',
    telemetry: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    manifest: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5"/>',
    harvest: '<path d="M4 20h16M6 20V10l6-6 6 6v10M10 20v-6h4v6"/>',
    docs: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    vault: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v1M12 15v1M8 12h1M15 12h1"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    drop: '<path d="M12 2.7s-6 6.6-6 11.3a6 6 0 0 0 12 0c0-4.7-6-11.3-6-11.3z"/>',
    thermo: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',
    sync: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M3 21v-5h5"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 9-4 16-10 16zM4 21c3-6 7-9 12-11"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };
  const icon = (name, attrs = '') =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${attrs}>${I[name] || ''}</svg>`;

  const LOGO = `<svg class="brand-mark" viewBox="0 0 40 40" fill="none">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2fd58b"/><stop offset="1" stop-color="#b5d96a"/></linearGradient></defs>
    <rect x="1" y="1" width="38" height="38" rx="11" fill="#0b1712" stroke="rgba(47,213,139,.35)"/>
    <path d="M20 31V19" stroke="url(#lg)" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M20 19c0-5-3.5-8.5-9-8.5 0 5.2 3.6 8.5 9 8.5zM20 21c0-4.4 3-7.6 8.5-7.6 0 4.6-3.2 7.6-8.5 7.6z" fill="url(#lg)" opacity=".9"/>
    <path d="M14 31h12M16.5 34h7" stroke="#2fd58b" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></svg>`;

  // ------------------------------------------------------------ utilities --
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fx = (v, d = 1) => (v === null || v === undefined || Number.isNaN(Number(v)) ? '—' : Number(v).toFixed(d));
  const ago = (iso) => {
    if (!iso) return '—';
    const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.round(s / 60)}m ago`;
    if (s < 86400) return `${Math.round(s / 3600)}h ago`;
    return `${Math.round(s / 86400)}d ago`;
  };
  const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateTime = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const classBadge = (c) => ({ STANDARD: 'b-gray', CONTROLLED: 'b-amber', RESTRICTED: 'b-red' }[c] || 'b-gray');

  // ------------------------------------------------------------------ API --
  async function api(path, { method = 'GET', body, raw = false } = {}) {
    const opts = { method, headers: {}, credentials: 'same-origin' };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = raw ? body : JSON.stringify(body);
    }
    const res = await fetch(path, opts);
    let json;
    try { json = await res.json(); } catch { json = { ok: false, error: { code: 'BAD_RESPONSE', message: 'Unexpected server response' } }; }
    if (res.status === 401 && !path.startsWith('/api/auth')) { location.href = '/login'; throw new Error('unauthenticated'); }
    json.status = res.status;
    return json;
  }

  // ---------------------------------------------------------------- toast --
  function toast(message, kind = 'ok') {
    let wrap = $('.toasts');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toasts'; document.body.appendChild(wrap); }
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `<span>${kind === 'err' ? '⚠' : '✓'}</span><span>${esc(message)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 300); }, 4200);
  }

  // ---------------------------------------------------------------- shell --
  const NAV = [
    { id: 'dashboard', label: 'Overview', icon: 'overview' },
    { id: 'plots', label: 'Agricultural Plots', icon: 'plots' },
    { id: 'telemetry', label: 'Sensor Telemetry', icon: 'telemetry' },
    { id: 'manifests', label: 'Manifest Management', icon: 'manifest' },
    { id: 'harvest', label: 'Harvest Management', icon: 'harvest' },
  ];
  const NAV2 = [
    { id: 'docs', label: 'System Documentation', icon: 'docs' },
    { id: 'vault', label: 'Secure Harvest Vault', icon: 'vault' },
  ];

  let profile = null;

  async function shell(title) {
    const page = document.body.dataset.page;
    const content = $('#content');
    const navLink = (n) => `<a href="/${n.id}" class="${n.id === page ? 'active' : ''}">${icon(n.icon)}<span>${n.label}</span>${n.id === 'vault' ? '<span class="tag" id="vault-tag">SEALED</span>' : ''}</a>`;

    const shellEl = document.createElement('div');
    shellEl.className = 'shell';
    shellEl.innerHTML = `
      <aside class="sidebar">
        <div class="brand">${LOGO}<div><div class="brand-name">ROOT OF TRUST</div><div class="brand-sub">Verdant Dynamics</div></div></div>
        <div class="nav-label">Operations</div>
        <nav class="nav">${NAV.map(navLink).join('')}</nav>
        <div class="nav-label" style="margin-top:14px">Platform</div>
        <nav class="nav">${NAV2.map(navLink).join('')}</nav>
        <div class="sidebar-foot">
          <div class="user-chip">
            <div class="avatar" id="u-avatar">··</div>
            <div><div class="name" id="u-name">Loading…</div><div class="role" id="u-role">&nbsp;</div></div>
            <button class="btn-logout" id="logout" title="Sign out">${icon('logout', 'width="16" height="16"')}</button>
          </div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <div class="crumbs">Verdant Dynamics / Greenhouse Complex Æ-3 / <b>${esc(title)}</b></div>
          <div class="spacer"></div>
          <span class="pill"><span class="dot"></span>Edge mesh online</span>
          <span class="pill mono" id="clock">--:--:--</span>
          <button class="btn btn-ghost btn-sm" id="ws-reset" title="Discard workspace changes and restore facility baseline">${icon('refresh')}Reset workspace</button>
        </header>
      </div>`;
    document.body.prepend(shellEl);
    $('.main', shellEl).appendChild(content);
    document.body.insertAdjacentHTML('afterbegin', '<div class="ambient"></div>');

    const tick = () => { $('#clock').textContent = new Date().toLocaleTimeString([], { hour12: false }) + ' UTC' + (new Date().getTimezoneOffset() <= 0 ? '+' : '-') + Math.abs(new Date().getTimezoneOffset() / 60); };
    tick(); setInterval(tick, 1000);

    $('#logout').addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); location.href = '/login'; });
    $('#ws-reset').addEventListener('click', async () => {
      if (!confirm('Reset your private workspace to the facility baseline? All submitted manifests and harvest decisions in this session will be discarded.')) return;
      const r = await api('/api/workspace/reset', { method: 'POST' });
      if (r.ok) { toast('Workspace restored to baseline'); setTimeout(() => location.reload(), 600); }
    });

    const [p, v] = await Promise.all([api('/api/user/profile'), api('/api/vault')]);
    if (p.ok) {
      profile = p.data;
      $('#u-name').textContent = profile.displayName;
      $('#u-role').textContent = `${profile.role} · ${profile.clearance}`;
      $('#u-avatar').textContent = profile.displayName.replace(/[^A-Z]/g, '').slice(0, 2) || 'OP';
    }
    if (v.ok && !v.data.locked) { const t = $('#vault-tag'); t.textContent = 'OPEN'; t.classList.add('open'); }
    return profile;
  }

  // --------------------------------------------------------------- charts --
  /** Smooth multi-series line chart rendered as SVG. series: [{ name, color, values:[number] }] */
  function lineChart(el, { labels, series, height = 260, unit = '' }) {
    const W = el.clientWidth || 700, H = height, P = { l: 38, r: 12, t: 12, b: 26 };
    const all = series.flatMap((s) => s.values).filter((v) => v !== null);
    if (!all.length) { el.innerHTML = '<div class="empty">No telemetry in range</div>'; return; }
    let min = Math.min(...all), max = Math.max(...all);
    const pad = (max - min) * 0.15 || 1; min -= pad; max += pad;
    const n = labels.length;
    const x = (i) => P.l + (i / Math.max(1, n - 1)) * (W - P.l - P.r);
    const y = (v) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b);
    const path = (vals) => {
      const pts = vals.map((v, i) => [x(i), y(v)]);
      return pts.map((p, i) => {
        if (i === 0) return `M${p[0]},${p[1]}`;
        const prev = pts[i - 1], cx = (prev[0] + p[0]) / 2;
        return `C${cx},${prev[1]} ${cx},${p[1]} ${p[0]},${p[1]}`;
      }).join('');
    };
    const ticks = 4;
    let g = '';
    for (let i = 0; i <= ticks; i++) {
      const v = min + ((max - min) * i) / ticks, yy = y(v);
      g += `<line class="grid-line" x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}"/><text class="axis" x="${P.l - 8}" y="${yy + 3}" text-anchor="end">${v.toFixed(v > 20 ? 0 : 1)}</text>`;
    }
    const step = Math.ceil(n / 7);
    labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) g += `<text class="axis" x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`; });
    const defs = series.map((s, i) => `<linearGradient id="fill${i}${el.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".22"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`).join('');
    const lines = series.map((s, i) => {
      const d = path(s.values);
      const area = `${d}L${x(n - 1)},${H - P.b}L${x(0)},${H - P.b}Z`;
      return `<path d="${area}" fill="url(#fill${i}${el.id})" opacity="${i === 0 ? 1 : 0.5}"/><path class="line" d="${d}" stroke="${s.color}" style="animation-delay:${i * 0.2}s"/>`;
    }).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${defs}</defs>${g}${lines}
      <line id="cursor" x1="0" x2="0" y1="${P.t}" y2="${H - P.b}" stroke="rgba(47,213,139,.35)" stroke-dasharray="3 3" opacity="0"/></svg><div class="chart-tip"></div>`;
    const svg = $('svg', el), tip = $('.chart-tip', el), cur = $('#cursor', el);
    svg.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect();
      const i = Math.round(((e.clientX - r.left) / r.width * W - P.l) / (W - P.l - P.r) * (n - 1));
      if (i < 0 || i >= n) return;
      cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); cur.setAttribute('opacity', 1);
      tip.style.opacity = 1; tip.style.left = `${(x(i) / W) * 100}%`; tip.style.top = `${(y(series[0].values[i]) / H) * 100}%`;
      tip.innerHTML = `<div class="dim">${esc(labels[i])}</div>` + series.map((s) => `<div><span style="color:${s.color}">●</span> ${esc(s.name)} ${fx(s.values[i])}${unit}</div>`).join('');
    });
    svg.addEventListener('mouseleave', () => { tip.style.opacity = 0; cur.setAttribute('opacity', 0); });
  }

  function sparkline(values, color = '#2fd58b', w = 200, h = 34) {
    if (!values.length) return '';
    const min = Math.min(...values), max = Math.max(...values), r = max - min || 1;
    const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 3 - ((v - min) / r) * (h - 6)}`);
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" opacity=".9"/></svg>`;
  }

  /** Radial gauge. */
  function gauge(value, { min = 0, max = 100, label, unit = '', color = '#2fd58b', d = 1 }) {
    const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
    const R = 46, C = Math.PI * R; // half circle
    return `<div class="gauge"><svg viewBox="0 0 120 74">
      <path d="M14 64 A46 46 0 0 1 106 64" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="8" stroke-linecap="round"/>
      <path d="M14 64 A46 46 0 0 1 106 64" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"
        stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1.4s cubic-bezier(.2,.7,.2,1)" data-target="${C * (1 - pct)}"/>
      <text x="60" y="56" text-anchor="middle" fill="#e6efe9" font-family="Space Grotesk" font-size="19" font-weight="600">${fx(value, d)}</text>
      <text x="60" y="70" text-anchor="middle" fill="#63786d" font-size="9" font-family="JetBrains Mono">${esc(unit)}</text></svg>
      <div class="gl">${esc(label)}</div></div>`;
  }
  function animateGauges(root = document) {
    requestAnimationFrame(() => setTimeout(() => $$('[data-target]', root).forEach((p) => { p.style.strokeDashoffset = p.dataset.target; }), 60));
  }

  // --------------------------------------------------------------- drawer --
  function drawer(html) {
    let bg = $('.drawer-bg'), dr = $('.drawer');
    if (!bg) {
      bg = document.createElement('div'); bg.className = 'drawer-bg';
      dr = document.createElement('aside'); dr.className = 'drawer';
      document.body.append(bg, dr);
      bg.addEventListener('click', closeDrawer);
      document.addEventListener('keydown', (e) => e.key === 'Escape' && closeDrawer());
    }
    dr.innerHTML = `<button class="btn btn-ghost btn-sm close">${icon('x')}</button>${html}`;
    $('.close', dr).addEventListener('click', closeDrawer);
    requestAnimationFrame(() => { bg.classList.add('open'); dr.classList.add('open'); });
    return dr;
  }
  function closeDrawer() { $('.drawer-bg')?.classList.remove('open'); $('.drawer')?.classList.remove('open'); }

  function checksHtml(checks) {
    if (!checks || !checks.length) return '<div class="empty">No evaluation available</div>';
    return `<div class="checks">${checks.map((c) => `
      <div class="check ${c.passed ? 'ok' : 'no'}"><div class="ico">${c.passed ? '✓' : '✕'}</div>
      <div><div class="t">${esc(c.label)} <span class="dim mono" style="font-size:10.5px">${esc(c.id)}</span></div><div class="d">${esc(c.detail)}</div></div></div>`).join('')}</div>`;
  }

  return {
    $, $$, esc, fx, ago, time, dateTime, api, toast, shell, icon, lineChart, sparkline, gauge, animateGauges,
    drawer, closeDrawer, checksHtml, classBadge, LOGO, get profile() { return profile; },
  };
})();
