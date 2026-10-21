const $id = id => document.getElementById(id);
let cooldown;
async function refreshLoot() {
  try {
    const response = await fetch('/api/loot');
    if (response.status === 401) return location.assign('/login');
    if (!response.ok) throw new Error('Log audit tidak tersedia.');
    const entries = await response.json();
    $id('loot-output').textContent = entries.length ? entries.map(entry => `[${entry.at}]\n${entry.data}`).join('\n\n') : 'Menunggu aktivitas...';
  } catch (error) { $id('loot-output').textContent = error.message; }
}
async function refreshNotifications() {
  try {
    const response = await fetch('/api/notifications/status');
    if (!response.ok) return;
    const status = await response.json();
    const badge = $id('notification-badge');
    if (badge) {
      badge.textContent = status.count;
      badge.hidden = !status.unread;
    }
  } catch { /* non-critical dashboard sync */ }
}
$id('refresh-loot').addEventListener('click', refreshLoot);
$id('report-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $id('report-button');
  const output = $id('admin-response');
  button.disabled = true;
  button.textContent = 'Admin sedang memeriksa...';
  output.hidden = false;
  output.textContent = 'Mengirim laporan ke administrator...';
  try {
    const response = await fetch('/api/report-admin', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: $id('report-url').value }),
    });
    if (response.status === 401) return location.assign('/login');
    const data = await response.json();
    output.textContent = data.message;
    if (response.status === 429) {
      let remaining = data.retryAfter;
      button.textContent = `Tunggu ${remaining} detik`;
      cooldown = setInterval(() => {
        remaining--;
        button.textContent = `Tunggu ${remaining} detik`;
        if (remaining <= 0) {
          clearInterval(cooldown);
          cooldown = undefined;
          button.disabled = false;
          button.textContent = 'Kirim Laporan';
        }
      }, 1000);
    }
    await refreshLoot();
  } catch { output.textContent = 'Laporan gagal terkirim. Periksa koneksi lalu coba lagi.'; }
  finally {
    if (!cooldown) { button.disabled = false; button.textContent = 'Kirim Laporan'; }
  }
});
refreshLoot();
refreshNotifications();
