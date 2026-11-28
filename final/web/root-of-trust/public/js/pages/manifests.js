'use strict';
(async () => {
  const { $, api, esc, dateTime, toast } = RoT;
  const profile = await RoT.shell('Manifest Management');

  const sensorsRes = await api('/api/telemetry/sensors');
  const writable = sensorsRes.data.filter((s) => s.writable && s.status === 'ACTIVE');

  $('#authority').innerHTML = `Telemetry write access: ${profile.permissions.telemetryWrite.map((c) => `<span class="badge b-green">${esc(c)}</span>`).join(' ')}
    <br><span style="display:inline-block;margin-top:8px">Reference calibration: <span class="badge ${profile.permissions.referenceCalibration ? 'b-cyan' : 'b-gray'}">${profile.permissions.referenceCalibration ? 'authorised' : 'not authorised (L3 required)'}</span></span>`;

  $('#template').innerHTML = writable.map((s) => `<option value="${esc(s.id)}">${esc(s.plot)} · ${esc(s.id)}</option>`).join('');

  const ref = () => `MF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  function buildTemplate(sensorId) {
    const s = sensorsRes.data.find((x) => x.id === sensorId) || writable[0];
    const now = Date.now();
    const readings = [0, 1, 2].map((i) => ({
      seq: s.lastSequence + 1 + i,
      captured_at: new Date(now - (2 - i) * 60e3).toISOString(),
      moisture: +(62 + Math.random() * 4).toFixed(1),
      ph: +(6.3 + Math.random() * 0.3).toFixed(2),
      nitrogen: +(110 + Math.random() * 25).toFixed(1),
      temperature: +(21 + Math.random() * 2).toFixed(1),
      humidity: +(60 + Math.random() * 8).toFixed(1),
    }));
    return {
      schema: 'vd.manifest/2',
      manifest_ref: ref(),
      operator: profile.username,
      plot_id: s.plot,
      sensor_id: s.id,
      gateway: 'VD-GW-01',
      calibration: { class: s.calibrationClass, certificate: 'VD-CAL-F-2026-118' },
      readings,
    };
  }

  const editor = $('#editor');
  const updateSize = () => { $('#size').textContent = `${new Blob([editor.value]).size.toLocaleString()} B`; };
  const setEditor = (obj) => { editor.value = JSON.stringify(obj, null, 2); updateSize(); };
  editor.addEventListener('input', updateSize);
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const p = editor.selectionStart; editor.setRangeText('  ', p, editor.selectionEnd, 'end'); }
  });

  $('#load-template').addEventListener('click', () => setEditor(buildTemplate($('#template').value)));
  $('#format').addEventListener('click', () => {
    try { editor.value = JSON.stringify(JSON.parse(editor.value), null, 2); updateSize(); }
    catch (e) { toast(`Cannot format: ${e.message}`, 'err'); }
  });
  $('#stamp').addEventListener('click', async () => {
    try {
      const m = JSON.parse(editor.value);
      const fresh = (await api('/api/telemetry/sensors')).data.find((s) => s.id === m.sensor_id);
      const now = Date.now();
      (m.readings || []).forEach((r, i, arr) => {
        r.captured_at = new Date(now - (arr.length - 1 - i) * 60e3).toISOString();
        if (fresh) r.seq = fresh.lastSequence + 1 + i;
      });
      m.manifest_ref = ref();
      setEditor(m);
      toast('Timestamps and sequence numbers refreshed');
    } catch (e) { toast(`Cannot restamp: ${e.message}`, 'err'); }
  });

  const stage = (n, cls) => { const el = $(`#st-${n}`); el.className = `stage ${cls || ''}`; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  $('#submit').addEventListener('click', async () => {
    const btn = $('#submit');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Transmitting…';
    [1, 2, 3].forEach((n) => stage(n));
    const out = $('#result');
    out.className = 'result'; out.textContent = 'Transmitting manifest to ingestion gateway…';
    stage(1, 'active'); await wait(250);
    const r = await api('/api/telemetry/import', { method: 'POST', body: editor.value, raw: true });
    stage(1, 'ok'); stage(2, 'active'); await wait(300);

    if (r.ok) {
      stage(2, 'ok'); stage(3, 'active'); await wait(300); stage(3, 'ok');
      out.className = 'result ok';
      out.textContent = `HTTP ${r.status} · ACCEPTED\n\n${JSON.stringify(r.data, null, 2)}`;
      toast(`${r.data.processing.readings_ingested} reading(s) ingested into ${r.data.processing.plot_id}`);
    } else {
      // Validation-gate failures carry a `details` list; processing failures do not.
      if (r.error.details) { stage(2, 'no'); }
      else { stage(2, 'ok'); stage(3, 'active'); await wait(250); stage(3, 'no'); }
      out.className = 'result no';
      out.textContent = `HTTP ${r.status} · ${r.error.code}\n\n${r.error.message}${r.error.details ? '\n\n' + r.error.details.map((d) => '• ' + d).join('\n') : ''}`;
      toast(r.error.code, 'err');
    }
    btn.disabled = false; btn.textContent = 'Submit manifest';
    loadLog();
  });

  async function loadLog() {
    const r = await api('/api/telemetry/manifests');
    $('#log').innerHTML = r.data.map((m) => `<tr>
      <td class="mono" style="font-size:12px">${dateTime(m.submittedAt)}</td><td class="mono">${esc(m.ref)}</td>
      <td><span class="badge ${m.status === 'ACCEPTED' ? 'b-green' : 'b-red'}">${esc(m.status)}</span></td>
      <td class="mono">${esc(m.plot || '—')}</td><td class="mono">${esc(m.sensor || '—')}</td><td class="mono">${m.readings}</td>
      <td class="mono dim">${esc(m.digest)}</td><td class="dim" style="white-space:normal;min-width:240px;font-size:12px">${esc(m.detail)}</td></tr>`).join('')
      || '<tr><td colspan="8" class="empty">No manifests submitted in this workspace yet</td></tr>';
  }

  setEditor(buildTemplate(writable[0] && writable[0].id));
  loadLog();
})();
