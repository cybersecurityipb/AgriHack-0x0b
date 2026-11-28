'use strict';
(() => {
  const { $, api } = RoT;
  $('#brand-slot').innerHTML = `${RoT.LOGO}<div><div class="brand-name">VERDANT DYNAMICS</div><div class="brand-sub">Agritech Systems</div></div>`;

  // Ambient canopy temperature drift
  let t = 21.4;
  setInterval(() => { t += (Math.random() - 0.5) * 0.2; $('#f-temp').textContent = `${t.toFixed(1)}°C`; }, 2500);

  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('#login-btn');
    const err = $('#login-error');
    err.textContent = '';
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Verifying credentials…';
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: { username: $('#username').value, password: $('#password').value } });
      if (r.ok) {
        btn.innerHTML = 'Provisioning workspace…';
        setTimeout(() => { location.href = '/dashboard'; }, 350);
        return;
      }
      err.textContent = r.error.message;
    } catch {
      err.textContent = 'Facility gateway unreachable';
    }
    btn.disabled = false;
    btn.textContent = 'Authenticate';
  });
})();
