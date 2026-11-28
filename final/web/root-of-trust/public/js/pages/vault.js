'use strict';
(async () => {
  const { $, api, esc, icon, dateTime } = RoT;
  await RoT.shell('Secure Harvest Vault');

  // Build tick ring + radial bolts procedurally
  let ticks = '';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, r1 = 152, r2 = i % 6 === 0 ? 164 : 158;
    ticks += `<line x1="${200 + Math.cos(a) * r1}" y1="${200 + Math.sin(a) * r1}" x2="${200 + Math.cos(a) * r2}" y2="${200 + Math.sin(a) * r2}" stroke="rgba(47,213,139,${i % 6 === 0 ? 0.6 : 0.2})"/>`;
  }
  $('#ring1').innerHTML = ticks;
  let bolts = '';
  for (let i = 0; i < 8; i++) {
    const deg = i * 45, a = (deg * Math.PI) / 180;
    bolts += `<g class="bolt" style="--bx:${Math.cos(a) * 26}px;--by:${Math.sin(a) * 26}px">
      <rect x="-9" y="-16" width="18" height="32" rx="4" transform="translate(${200 + Math.cos(a) * 112} ${200 + Math.sin(a) * 112}) rotate(${deg + 90})"/></g>`;
  }
  $('#bolts').innerHTML = bolts;

  const r = await api('/api/vault');
  const v = r.data;
  $('#vault-name').textContent = v.vault;
  $('#linked').textContent = v.linkedPlot;
  $('#classif').innerHTML = v.classification.split('//').map((c) => `<span class="badge b-red">${esc(c.trim())}</span>`).join('') + '<span class="badge b-gray">Clearance L3+</span>';

  const reqHtml = (ok) => v.requirements.map((t) => `<div class="req ${ok ? 'ok' : ''}"><div class="lk">${icon(ok ? 'unlock' : 'lock', 'width="14" height="14"')}</div><span>${esc(t)}</span></div>`).join('');
  $('#reqs').innerHTML = reqHtml(false);

  if (!v.locked) {
    // Unlock sequence
    setTimeout(() => {
      $('#core').classList.add('open');
      $('#hazard').classList.add('open');
      document.querySelectorAll('#glyph rect, #glyph path').forEach((el) => el.setAttribute('stroke', '#2fd58b'));
      $('#glyph circle').setAttribute('fill', '#2fd58b');
      $('#shackle').style.transform = 'translate(14px,-6px)';
      $('#lock-state').textContent = '● SEAL RELEASED';
      $('#state-pill').innerHTML = '<span class="dot"></span>Released';
      $('#status-dd').textContent = `UNLOCKED · ${dateTime(v.unlockedAt)}`;
      $('#status-dd').style.color = 'var(--emerald)';
      $('#reqs').innerHTML = reqHtml(true);
      $('#secret').innerHTML = `<div class="section-title">Vault contents</div><div class="secret-box">${esc(v.secret)}</div>`;
    }, 700);
  }
})();
