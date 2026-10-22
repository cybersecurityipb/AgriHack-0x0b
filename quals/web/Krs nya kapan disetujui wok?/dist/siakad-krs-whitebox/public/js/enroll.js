(function () {
  var scriptEl = document.currentScript;
  var classId = scriptEl.getAttribute('data-class-id');
  var alreadyEnrolled = scriptEl.getAttribute('data-enrolled') === '1';

  var btn = document.getElementById('btnAmbilKelas');
  var statusEl = document.getElementById('enrollStatus');
  var lastEligible = null;

  function setStatus(text, kind) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.style.color = kind === 'error' ? 'var(--red-600)' : kind === 'ok' ? 'var(--green-600)' : 'var(--ink-500)';
  }

  if (alreadyEnrolled || !btn) return;

  fetch('/api/krs/eligibility?class_id=' + encodeURIComponent(classId), { credentials: 'same-origin' })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      lastEligible = !!data.eligible;
      if (data.eligible) {
        setStatus('Anda memenuhi syarat untuk mengambil kelas ini.', 'ok');
      } else {
        setStatus('Prasyarat belum terpenuhi.', 'error');
      }
    })
    .catch(function () {
      setStatus('Tidak dapat memeriksa kelayakan saat ini.', 'error');
    });

  btn.addEventListener('click', function () {
    btn.disabled = true;
    setStatus('Memproses pengambilan kelas...', null);

    var enrollFlow;

    if (lastEligible) {
      enrollFlow = fetch('/api/krs/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ class_id: Number(classId) }),
      })
        .then(function (r) { return r.json(); })
        .then(function (validation) {
          return fetch('/api/krs/enroll', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ class_id: Number(classId), validation_id: validation.validation_id }),
          });
        });
    } else {
      enrollFlow = fetch('/api/krs/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ class_id: Number(classId) }),
      });
    }

    enrollFlow
      .then(function (r) { return r.json().then(function (data) { return { ok: r.ok, data: data }; }); })
      .then(function (result) {
        if (result.ok && result.data.success) {
          setStatus('Berhasil mengambil kelas. Memuat ulang halaman...', 'ok');
          setTimeout(function () { window.location.reload(); }, 900);
        } else {
          setStatus(result.data.error || 'Gagal mengambil kelas.', 'error');
          btn.disabled = false;
        }
      })
      .catch(function () {
        setStatus('Terjadi kesalahan jaringan. Coba lagi.', 'error');
        btn.disabled = false;
      });
  });
})();
