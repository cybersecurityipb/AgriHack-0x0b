'use strict';
(async () => {
  const { $, $$, api, esc, fx, ago, time, dateTime, lineChart } = RoT;
  await RoT.shell('Sensor Telemetry');

  const [plotsRes, sensorsRes] = await Promise.all([api('/api/plots'), api('/api/telemetry/sensors')]);
  const sensors = sensorsRes.data;
  let metric = 'moisture';
  let rows = [];

  $('#plot-select').innerHTML = plotsRes.data.map((p) => `<option value="${esc(p.id)}">${esc(p.id)} · ${esc(p.name)}</option>`).join('');

  $('#sensors').innerHTML = sensors.map((s) => `
    <div class="req">
      <span class="dot ${s.status === 'ACTIVE' ? '' : 'warn'}"></span>
      <div style="flex:1;min-width:0"><div class="mono">${esc(s.id)}</div>
        <div class="dim" style="font-size:11.5px">${esc(s.plot)} · ${esc(s.model)}</div></div>
      <div style="text-align:right">
        <span class="badge ${s.calibrationClass === 'reference' ? 'b-cyan' : 'b-gray'}">${esc(s.calibrationClass)}</span>
        <div class="mono dim" style="font-size:10.5px;margin-top:3px">seq ${s.lastSequence} · ${ago(s.lastSeen)}</div>
      </div>
    </div>`).join('');

  function fillSensors() {
    const plot = $('#plot-select').value;
    $('#sensor-select').innerHTML = '<option value="">All probes</option>' +
      sensors.filter((s) => s.plot === plot).map((s) => `<option value="${esc(s.id)}">${esc(s.id)}</option>`).join('');
  }

  const META = {
    moisture: { name: 'Soil moisture', unit: '%', color: '#2fd58b' },
    ph: { name: 'Soil pH', unit: '', color: '#b5d96a' },
    nitrogen: { name: 'Nitrogen', unit: ' ppm', color: '#5cc8d6' },
    temperature: { name: 'Temperature', unit: '°C', color: '#e8b04a' },
  };

  function drawChart() {
    const bySensor = {};
    rows.slice().reverse().forEach((r) => { (bySensor[r.sensor] ||= []).push(r); });
    const ids = Object.keys(bySensor);
    const longest = ids.reduce((a, id) => (bySensor[id].length > (bySensor[a]?.length || 0) ? id : a), ids[0]);
    if (!longest) { $('#history-chart').innerHTML = '<div class="empty">No telemetry</div>'; return; }
    const palette = [META[metric].color, '#5cc8d6', '#e8b04a'];
    lineChart($('#history-chart'), {
      labels: bySensor[longest].map((r) => time(r.capturedAt)),
      unit: META[metric].unit,
      series: ids.map((id, i) => {
        const vals = bySensor[id].map((r) => r[metric]);
        const n = bySensor[longest].length;
        while (vals.length < n) vals.unshift(vals[0]);
        return { name: id, color: palette[i % 3], values: vals.slice(-n) };
      }),
    });
  }

  async function load() {
    const plot = $('#plot-select').value, sensor = $('#sensor-select').value;
    $('#history-chart').innerHTML = '<div class="skel" style="height:100%"></div>';
    const r = await api(`/api/telemetry/history?plot=${encodeURIComponent(plot)}${sensor ? `&sensor=${encodeURIComponent(sensor)}` : ''}&limit=72`);
    rows = r.data;
    $('#chart-title').textContent = `${META[metric].name} · ${plot}`;
    $('#chart-sub').textContent = `${rows.length} frames ${sensor ? `from ${sensor}` : 'from all probes'}`;
    drawChart();
    $('#frames').innerHTML = rows.map((f) => `<tr>
      <td class="mono" style="font-size:12px">${dateTime(f.capturedAt)}</td><td class="mono">${esc(f.sensor)}</td><td class="mono">${f.seq}</td>
      <td class="mono">${fx(f.moisture)}</td><td class="mono">${fx(f.ph, 2)}</td><td class="mono">${fx(f.nitrogen, 0)}</td>
      <td><span class="badge ${f.sourceClass === 'reference' ? 'b-cyan' : 'b-gray'}">${esc(f.sourceClass)}</span></td>
      <td class="mono dim" style="font-size:11px">${f.manifest ? esc(f.manifest) : 'baseline'}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">No frames</td></tr>';
  }

  $('#plot-select').addEventListener('change', () => { fillSensors(); load(); });
  $('#sensor-select').addEventListener('change', load);
  $$('#metric button').forEach((b) => b.addEventListener('click', () => {
    $$('#metric button').forEach((x) => x.classList.toggle('on', x === b));
    metric = b.dataset.m;
    $('#chart-title').textContent = `${META[metric].name} · ${$('#plot-select').value}`;
    drawChart();
  }));

  fillSensors();
  load();
})();
