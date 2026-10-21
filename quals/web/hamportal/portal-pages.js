const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const fmtDate = value => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return esc(value);
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
    }).format(date);
};

const fmtDateTime = value => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return esc(value);
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
    }).format(date) + ' WIB';
};

const fmtCurrency = value => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(value);

const badge = (text, tone = '') => `<span class="portal-badge${tone ? ` portal-badge-${tone}` : ''}">${esc(text)}</span>`;

const alertBox = (tone, text) => `<div class="portal-alert portal-alert-${tone}" role="status">${esc(text)}</div>`;

const card = (title, body, subtitle = '', className = '') => `
<section class="portal-card ${className}">
    ${title ? `<div class="portal-card-head"><div><h2>${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div></div>` : ''}
    ${body}
</section>`;

const stat = (label, value, hint = '') => `
<div class="portal-stat">
    <div class="portal-stat-label">${esc(label)}</div>
    <div class="portal-stat-value">${esc(value)}</div>
    ${hint ? `<div class="portal-stat-hint">${esc(hint)}</div>` : ''}
</div>`;

const table = (headers, rows, className = '') => `
<div class="portal-table-wrap">
    <table class="portal-table ${className}">
        <thead><tr>${headers.map(header => `<th>${esc(header)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
</div>`;

const pageIntro = text => `<p class="portal-page-intro">${esc(text)}</p>`;

const gradeTone = grade => {
    if (grade.startsWith('A')) return 'success';
    if (grade.startsWith('B')) return 'info';
    if (grade.startsWith('C')) return 'warning';
    return 'danger';
};

export const defaultProfile = Object.freeze({
    name: 'Curious Jalvin',
    email: 'curiousjalvin@ham-university.example',
    phone: '0812-3456-7890',
    address: 'Jl. Kampus Ham No. 1, Kota Ham',
    program: 'S1 Matematika',
    faculty: 'Fakultas Sains dan Matematika',
    semester: '3',
    status: 'Aktif',
});

export const notificationCount = 5;

export const currentCourses = Object.freeze([
    { code: 'MAT201', name: 'Kalkulus III', sks: 3, lecturer: 'Dr. Rani Prameswari', day: 'Selasa', time: '08:00–10:30', room: 'GKU 1' },
    { code: 'FIS201', name: 'Fisika Modern', sks: 3, lecturer: 'Dr. Bagas Pratama', day: 'Senin', time: '10:30–13:00', room: 'Lab Fisika 2' },
    { code: 'KIM201', name: 'Kimia Organik', sks: 3, lecturer: 'Dr. Sari Wulandari', day: 'Rabu', time: '08:00–10:30', room: 'Lab Kimia 1' },
    { code: 'STA201', name: 'Statistika Lanjut', sks: 3, lecturer: 'Dr. Nabila Putri', day: 'Kamis', time: '13:00–15:30', room: 'GKU 3' },
    { code: 'BIO201', name: 'Biologi Molekuler', sks: 3, lecturer: 'Dr. Fajar Nugroho', day: 'Jumat', time: '08:00–10:30', room: 'Lab Biologi 1' },
    { code: 'ENG201', name: 'Bahasa Inggris Akademik II', sks: 2, lecturer: 'Maya Kusuma, M.A.', day: 'Jumat', time: '13:00–14:40', room: 'GKU 5' },
]);

const pastCourses = Object.freeze([
    { semester: 1, code: 'MAT101', name: 'Kalkulus I', sks: 3, grade: 'A', point: 4.0 },
    { semester: 1, code: 'FIS101', name: 'Fisika Dasar I', sks: 3, grade: 'A-', point: 3.75 },
    { semester: 1, code: 'KIM101', name: 'Kimia Dasar I', sks: 3, grade: 'B+', point: 3.5 },
    { semester: 1, code: 'BIO101', name: 'Biologi Umum', sks: 2, grade: 'A', point: 4.0 },
    { semester: 1, code: 'IND101', name: 'Bahasa Indonesia', sks: 2, grade: 'A', point: 4.0 },
    { semester: 1, code: 'PAN101', name: 'Pancasila', sks: 2, grade: 'A-', point: 3.75 },
    { semester: 2, code: 'MAT102', name: 'Kalkulus II', sks: 3, grade: 'A', point: 4.0 },
    { semester: 2, code: 'FIS102', name: 'Fisika Dasar II', sks: 3, grade: 'A', point: 4.0 },
    { semester: 2, code: 'KIM102', name: 'Kimia Dasar II', sks: 3, grade: 'B+', point: 3.5 },
    { semester: 2, code: 'BIO102', name: 'Biologi Sel', sks: 2, grade: 'B+', point: 3.5 },
    { semester: 2, code: 'STA101', name: 'Statistika', sks: 3, grade: 'B+', point: 3.5 },
    { semester: 2, code: 'ENG101', name: 'Bahasa Inggris Akademik', sks: 2, grade: 'B+', point: 3.5 },
]);

export const availableKrsCourses = Object.freeze([
    { code: 'MAT301', name: 'Analisis Real', sks: 3, category: 'Wajib' },
    { code: 'MAT302', name: 'Aljabar Linear Lanjut', sks: 3, category: 'Wajib' },
    { code: 'STA301', name: 'Model Linear', sks: 3, category: 'Pilihan' },
    { code: 'CS101', name: 'Pemrograman Dasar', sks: 3, category: 'Pilihan' },
    { code: 'MAT303', name: 'Metode Numerik', sks: 3, category: 'Pilihan' },
]);

export const sscServices = Object.freeze([
    { id: 'surat-aktif', name: 'Surat Keterangan Aktif Kuliah', icon: 'file-alt', eta: '2 hari kerja', description: 'Surat resmi untuk keperluan beasiswa, tunjangan, atau administrasi eksternal.' },
    { id: 'legalisasi', name: 'Legalisasi Transkrip', icon: 'stamp', eta: '3 hari kerja', description: 'Pengesahan transkrip nilai dan ijazah untuk keperluan lanjut studi atau pekerjaan.' },
    { id: 'cuti', name: 'Cuti Akademik', icon: 'calendar-minus', eta: '5 hari kerja', description: 'Pengajuan cuti akademik satu semester beserta dokumen pendukung.' },
    { id: 'pengaduan', name: 'Pengaduan Sarana', icon: 'tools', eta: '1–3 hari kerja', description: 'Laporkan kerusakan ruang kelas, laboratorium, jaringan, atau fasilitas kampus.' },
    { id: 'beasiswa', name: 'Konsultasi Beasiswa', icon: 'award', eta: '1 hari kerja', description: 'Pendampingan persyaratan dan verifikasi berkas beasiswa internal maupun eksternal.' },
    { id: 'konseling', name: 'Konseling Mahasiswa', icon: 'heart', eta: 'Sesuai jadwal', description: 'Layanan konsultasi akademik dan kesejahteraan mahasiswa bersama konselor kampus.' },
]);

export const assignmentById = Object.freeze({
    '1': {
        id: '1', title: 'Tugas 1 Limit Fungsi', course: 'Kalkulus III', code: 'MAT201',
        due: '2026-10-19T23:59:00+07:00', maxScore: 100, status: 'late',
        instructions: [
            'Kerjakan soal limit fungsi pada berkas Tugas 1 yang tersedia di NewLMS.',
            'Tuliskan langkah penyelesaian secara lengkap, bukan hanya jawaban akhir.',
            'Kumpulkan dalam bentuk PDF melalui tautan Google Drive atau OneDrive kampus.',
            'Pastikan tautan dapat diakses oleh dosen pengampu.',
        ],
    },
    '2': {
        id: '2', title: 'Tugas 2 Turunan Parsial', course: 'Kalkulus III', code: 'MAT201',
        due: '2026-10-26T23:59:00+07:00', maxScore: 100, status: 'open',
        instructions: [
            'Selesaikan lima soal turunan parsial yang diberikan pada modul minggu ke-7.',
            'Gunakan notasi yang rapi dan sertakan interpretasi geometris bila diminta.',
            'Kumpulkan sebagai satu berkas PDF melalui tautan penyimpanan awan.',
        ],
    },
});

export const quizById = Object.freeze({
    '1': {
        id: '1', title: 'Kuis 1 Kinematika', course: 'Fisika Dasar', code: 'FIS102',
        opens: '2026-10-23T08:00:00+07:00', duration: 30, questions: 10,
        instructions: [
            'Kuis terdiri atas 10 soal pilihan ganda dan dikerjakan dalam 30 menit.',
            'Kuis akan terbuka sesuai jadwal dan hanya dapat dikerjakan satu kali.',
            'Gunakan browser terbaru dan koneksi yang stabil.',
        ],
    },
});

const announcements = Object.freeze([
    { id: 'uts', category: 'Akademik', date: '2026-10-18', title: 'Jadwal UTS Semester Ganjil 2026/2027', body: ['Jadwal Ujian Tengah Semester telah dipublikasikan. Mahasiswa diharapkan memeriksa tanggal, ruang, dan sesi ujian masing-masing.', 'Perubahan jadwal akan diumumkan melalui HamPORTAL dan kanal resmi program studi.'] },
    { id: 'spp', category: 'Keuangan', date: '2026-10-15', title: 'Pembayaran SPP Tahap 2', body: ['Pembayaran SPP tahap 2 dapat dilakukan melalui virtual account bank mitra kampus.', 'Kuitansi pembayaran akan tersedia otomatis pada menu SPP maksimal satu hari kerja setelah pembayaran diterima.'] },
    { id: 'beasiswa', category: 'Kemahasiswaan', date: '2026-10-10', title: 'Pembukaan Beasiswa Prestasi', body: ['Pendaftaran Beasiswa Prestasi semester ganjil dibuka hingga 31 Oktober 2026.', 'Berkas yang perlu disiapkan meliputi transkrip nilai, surat keterangan aktif kuliah, dan sertifikat prestasi.'] },
    { id: 'maintenance', category: 'Sistem', date: '2026-10-05', title: 'Pemeliharaan HamPORTAL', body: ['HamPORTAL akan menjalani pemeliharaan terjadwal pada Sabtu, 10 Oktober 2026, pukul 23.00–01.00 WIB.', 'Selama pemeliharaan, beberapa layanan akademik mungkin tidak dapat diakses sementara.'] },
    { id: 'seminar', category: 'Kemahasiswaan', date: '2026-10-01', title: 'Seminar Nasional Sains dan Teknologi', body: ['Program studi mengundang mahasiswa untuk mengikuti Seminar Nasional Sains dan Teknologi pada 24 Oktober 2026.', 'Pendaftaran dilakukan melalui Student Service Center (SSC) dan kuota terbatas.'] },
    { id: 'krs', category: 'Akademik', date: '2026-09-25', title: 'Batas Akhir Pengisian KRS', body: ['Pengisian KRS semester ganjil ditutup pada 30 September 2026.', 'Mahasiswa yang belum menyelesaikan perwalian diharapkan segera menghubungi dosen wali.'] },
]);

const notificationItems = Object.freeze([
    { id: 'nilai', icon: 'chart-line', tone: 'Akademik', date: '2026-10-19T09:15:00+07:00', title: 'Nilai Kalkulus II telah dipublikasikan', body: 'Nilai akhir Kalkulus II semester lalu sudah tersedia pada halaman Rekapitulasi Studi.' },
    { id: 'uts', icon: 'calendar-alt', tone: 'Akademik', date: '2026-10-18T14:00:00+07:00', title: 'Jadwal UTS semester ganjil tersedia', body: 'Silakan periksa jadwal UTS pada menu Akademik → Jadwal Ujian.' },
    { id: 'spp', icon: 'receipt', tone: 'Keuangan', date: '2026-10-15T10:30:00+07:00', title: 'Kuitansi SPP tahap 2 telah tersedia', body: 'Kuitansi pembayaran SPP dapat diunduh dari halaman SPP.' },
    { id: 'beasiswa', icon: 'award', tone: 'Kemahasiswaan', date: '2026-10-10T08:45:00+07:00', title: 'Pendaftaran beasiswa prestasi dibuka', body: 'Pendaftaran dibuka hingga 31 Oktober 2026 melalui Student Service Center.' },
    { id: 'maintenance', icon: 'wrench', tone: 'Sistem', date: '2026-10-05T16:20:00+07:00', title: 'Pemeliharaan sistem terjadwal', body: 'HamPORTAL akan menjalani pemeliharaan pada 10 Oktober 2026 pukul 23.00–01.00 WIB.' },
]);

const faqs = Object.freeze([
    { question: 'Bagaimana cara mengubah password?', answer: 'Buka menu profil di kanan atas, pilih Ubah Password, lalu masukkan password lama dan password baru Anda.' },
    { question: 'Di mana saya dapat melihat jadwal kuliah?', answer: 'Jadwal kuliah tersedia pada menu Akademik → Jadwal Kuliah. Jadwal ujian memiliki halaman terpisah.' },
    { question: 'Bagaimana cara mengajukan perwalian?', answer: 'Buka menu Rencana Studi → Perwalian, lalu isi formulir pengajuan pertemuan dengan dosen wali.' },
    { question: 'Di mana saya dapat melihat tagihan SPP?', answer: 'Ringkasan tagihan, riwayat pembayaran, dan kuitansi tersedia pada menu SPP.' },
    { question: 'Mengapa tugas di LMS belum muncul?', answer: 'Pastikan Anda memilih LMS yang sesuai dengan mata kuliah. Beberapa mata kuliah menggunakan NewLMS, sedangkan mata kuliah lain menggunakan Evieta.' },
    { question: 'Bagaimana cara mengajukan surat keterangan aktif kuliah?', answer: 'Ajukan melalui Student Service Center (SSC). Petugas akan memproses permintaan dalam 2 hari kerja.' },
]);

const inbox = Object.freeze([
    { from: 'Administrator HamPORTAL', subject: 'Pemeliharaan terjadwal', at: '2026-10-18T16:00:00+07:00', body: 'HamPORTAL akan menjalani pemeliharaan pada Sabtu, 10 Oktober 2026, pukul 23.00–01.00 WIB. Simpan pekerjaan Anda sebelum waktu tersebut.' },
    { from: 'Dr. Rani Prameswari', subject: 'Revisi Tugas 1 Limit Fungsi', at: '2026-10-19T10:20:00+07:00', body: 'Silakan periksa kembali langkah penyelesaian pada soal nomor 3. Anda masih dapat mengumpulkan revisi melalui tautan tugas di NewLMS.' },
    { from: 'Kemahasiswaan', subject: 'Undangan Seminar Nasional', at: '2026-10-15T09:00:00+07:00', body: 'Seminar Nasional Sains dan Teknologi akan dilaksanakan pada 24 Oktober 2026. Pendaftaran melalui SSC, kuota terbatas.' },
]);

const defaultActivity = Object.freeze([
    { at: '2026-10-20T07:45:00+07:00', text: 'Masuk ke HamPORTAL', icon: 'sign-in-alt' },
]);

const profileFor = player => ({ ...defaultProfile, ...(player.profile || {}) });

const profileError = code => ({
    missing: 'Nama dan email wajib diisi.',
    email: 'Format email tidak valid.',
    length: 'Data yang dimasukkan terlalu panjang.',
}[code] || 'Biodata belum dapat disimpan.');

export function renderBiodata({ player, nim, query }) {
    const profile = profileFor(player);
    const notice = query.saved ? alertBox('success', 'Biodata berhasil diperbarui.')
        : query.error ? alertBox('error', profileError(query.error)) : '';
    return `${notice}
<p class="portal-page-intro">Kelola informasi kontak dan data dasar akun mahasiswa Anda. Perubahan berlaku pada sesi portal ini.</p>
<div class="portal-grid portal-grid-2">
    ${card('Profil Mahasiswa', `
        <div class="portal-profile-grid">
            <img class="portal-avatar" src="/assets/avatar.svg" alt="Foto profil ${esc(profile.name)}">
            <div>
                <h2>${esc(profile.name)}</h2>
                <p class="portal-muted mb-2">${esc(profile.program)} · Semester ${esc(profile.semester)}</p>
                <div class="portal-actions">${badge(profile.status, 'success')}${badge(`NIM ${nim}`, 'info')}</div>
            </div>
        </div>
        <dl class="portal-detail-list">
            <div><dt>NIM</dt><dd>${esc(nim)}</dd></div>
            <div><dt>Program Studi</dt><dd>${esc(profile.program)}</dd></div>
            <div><dt>Fakultas</dt><dd>${esc(profile.faculty)}</dd></div>
            <div><dt>Semester</dt><dd>${esc(profile.semester)}</dd></div>
            <div><dt>Email</dt><dd>${esc(profile.email)}</dd></div>
            <div><dt>Telepon</dt><dd>${esc(profile.phone || 'Belum diisi')}</dd></div>
            <div><dt>Alamat</dt><dd>${esc(profile.address || 'Belum diisi')}</dd></div>
            <div><dt>Status Akademik</dt><dd>${esc(profile.status)}</dd></div>
        </dl>
    `, 'Data yang tersimpan pada sistem akademik')}
    ${card('Ubah Biodata', `
        <form method="post" action="/biodata" class="portal-form">
            <div class="form-group"><label for="profile-name">Nama lengkap</label><input class="form-control" id="profile-name" name="name" maxlength="80" required value="${esc(profile.name)}"></div>
            <div class="form-group"><label for="profile-email">Email</label><input class="form-control" id="profile-email" name="email" type="email" maxlength="120" required value="${esc(profile.email)}"></div>
            <div class="form-group"><label for="profile-phone">Nomor telepon</label><input class="form-control" id="profile-phone" name="phone" maxlength="30" value="${esc(profile.phone)}"></div>
            <div class="form-group"><label for="profile-address">Alamat</label><textarea class="form-control" id="profile-address" name="address" maxlength="240" rows="3">${esc(profile.address)}</textarea></div>
            <button class="btn btn-primary" type="submit"><i class="fas fa-save mr-1"></i> Simpan Perubahan</button>
        </form>
    `, 'Perbarui informasi kontak Anda')}
</div>`;
}

export function renderPassword() {
  return '<p class="portal-page-intro">Akun ini dipakai bersama untuk challenge. Password ditentukan penyelenggara dan tidak dapat diubah oleh pemain.</p>';
}

export function renderSchedule() {
    const rows = currentCourses.map(course => [
        `<span class="portal-table-main">${esc(course.day)}</span>`,
        esc(course.time),
        `<span class="portal-table-main">${esc(course.name)}</span><div class="portal-table-note">${esc(course.code)}</div>`,
        esc(course.sks),
        esc(course.room),
        esc(course.lecturer),
    ]);
    const today = currentCourses.find(course => course.day === 'Selasa');
    return `${pageIntro('Jadwal kuliah semester ganjil 2026/2027. Periksa kembali perubahan jadwal melalui pengumuman program studi.')}
${card('Jadwal Mingguan', `
    <div class="portal-actions mb-3 portal-print-hide"><button class="btn btn-outline-primary" type="button" data-print><i class="fas fa-print mr-1"></i> Cetak Jadwal</button></div>
    ${table(['Hari', 'Waktu', 'Mata Kuliah', 'SKS', 'Ruang', 'Dosen'], rows)}
`, 'Enam mata kuliah aktif · 17 SKS')}
${card('Jadwal Hari Ini', today ? `
    <div class="portal-service">
        <div class="portal-service-icon"><i class="fas fa-chalkboard-teacher"></i></div>
        <h3>${esc(today.name)}</h3>
        <p>${esc(today.code)} · ${esc(today.sks)} SKS · ${esc(today.room)}</p>
        <div class="portal-list-meta mt-2"><i class="far fa-clock mr-1"></i>${esc(today.time)} WIB · ${esc(today.lecturer)}</div>
    </div>
`: '<div class="portal-empty">Tidak ada jadwal hari ini.</div>', 'Selasa, 20 Oktober 2026')}`;
}

export function renderExams() {
    const uts = [
        ['Selasa, 27 Oktober 2026', '08:00–09:40', 'Kalkulus III', 'MAT201', 'GKU 1', 'Ujian tulis'],
        ['Selasa, 27 Oktober 2026', '10:00–11:40', 'Fisika Modern', 'FIS201', 'Lab Fisika 2', 'Ujian tulis'],
        ['Rabu, 28 Oktober 2026', '08:00–09:40', 'Kimia Organik', 'KIM201', 'Lab Kimia 1', 'Ujian tulis'],
        ['Kamis, 29 Oktober 2026', '13:00–14:40', 'Statistika Lanjut', 'STA201', 'GKU 3', 'Ujian tulis'],
        ['Jumat, 30 Oktober 2026', '08:00–09:40', 'Biologi Molekuler', 'BIO201', 'Lab Biologi 1', 'Ujian tulis'],
        ['Jumat, 30 Oktober 2026', '10:00–11:40', 'Bahasa Inggris Akademik II', 'ENG201', 'GKU 5', 'Ujian tulis'],
    ].map(row => [
        esc(row[0]), esc(row[1]),
        `<span class="portal-table-main">${esc(row[2])}</span><div class="portal-table-note">${esc(row[3])}</div>`,
        esc(row[4]), esc(row[5]),
    ]);
    return `${pageIntro('Jadwal Ujian Tengah Semester (UTS) semester ganjil 2026/2027. Mahasiswa wajib hadir 15 menit sebelum ujian dimulai.')}
${card('Jadwal UTS', `
    <div class="portal-actions mb-3 portal-print-hide"><button class="btn btn-outline-primary" type="button" data-print><i class="fas fa-print mr-1"></i> Cetak Jadwal Ujian</button></div>
    ${table(['Tanggal', 'Waktu', 'Mata Ujian', 'Ruang', 'Jenis'], uts)}
`, '26–30 Oktober 2026')}
${card('Ujian Akhir Semester', `
    <div class="portal-alert portal-alert-info mb-0">UAS dijadwalkan pada 21–25 Desember 2026. Jadwal rinci dan ruang ujian akan diumumkan paling lambat dua minggu sebelum pelaksanaan.</div>
`, 'Informasi sementara')}`;
}

export function renderTranscript() {
    const totalSks = pastCourses.reduce((sum, course) => sum + course.sks, 0);
    const totalPoints = pastCourses.reduce((sum, course) => sum + course.point * course.sks, 0);
    const ipk = totalPoints / totalSks;
    const currentSks = currentCourses.reduce((sum, course) => sum + course.sks, 0);
    const pastRows = pastCourses.map(course => [
        badge(`Semester ${course.semester}`, 'purple'),
        `<span class="portal-table-main">${esc(course.code)}</span>`,
        esc(course.name),
        esc(course.sks),
        badge(course.grade, gradeTone(course.grade)),
        course.point.toFixed(2),
    ]);
    const currentRows = currentCourses.map(course => [
        `<span class="portal-table-main">${esc(course.code)}</span>`,
        esc(course.name),
        esc(course.sks),
        badge('Sedang ditempuh', 'info'),
        '—',
    ]);
    return `${pageIntro('Rekapitulasi nilai dan capaian studi Anda. Nilai semester berjalan akan diperbarui setelah masa penginputan berakhir.')}
<div class="portal-stat-grid mb-4">
    ${stat('SKS Lulus', totalSks, 'Semester 1–2')}
    ${stat('SKS Ditempuh', totalSks + currentSks, 'Termasuk semester berjalan')}
    ${stat('IPK', ipk.toFixed(2), 'Skala 4.00')}
    ${stat('Semester', '3', 'Ganjil 2026/2027')}
</div>
${card('Nilai Semester 1–2', `
    <div class="portal-actions mb-3 portal-print-hide"><button class="btn btn-outline-primary" type="button" data-print><i class="fas fa-print mr-1"></i> Cetak Transkrip</button></div>
    ${table(['Semester', 'Kode', 'Mata Kuliah', 'SKS', 'Nilai', 'Mutu'], pastRows)}
`, `IPK ${ipk.toFixed(2)} · ${totalSks} SKS lulus`)}
${card('Mata Kuliah Semester Berjalan', table(['Kode', 'Mata Kuliah', 'SKS', 'Status', 'Nilai'], currentRows), 'Semester Ganjil 2026/2027')}`;
}

export function renderAdvising({ player, query }) {
    const requests = player.advisingRequests || [];
    const notice = query.sent ? alertBox('success', 'Pengajuan perwalian berhasil dikirim. Dosen wali akan mengonfirmasi jadwal melalui pesan portal.')
        : query.error ? alertBox('error', 'Isi tanggal dan topik pembahasan terlebih dahulu.') : '';
    return `${notice}${pageIntro('Ajukan pertemuan perwalian untuk membahas rencana studi, hasil akademik, atau konsultasi mata kuliah.')}
<div class="portal-grid portal-grid-2">
    ${card('Dosen Wali', `
        <div class="portal-profile-grid">
            <img class="portal-avatar" src="/assets/avatar.svg" alt="Foto dosen wali">
            <div>
                <h2>Dr. Rani Prameswari</h2>
                <p class="portal-muted mb-2">Dosen Program Studi Matematika</p>
                <div class="portal-actions">${badge('Dosen Wali', 'purple')}${badge('NIDN 0412 8801', 'info')}</div>
            </div>
        </div>
        <dl class="portal-detail-list">
            <div><dt>Email</dt><dd><a href="mailto:rani.prameswari@ham-university.example">rani.prameswari@ham-university.example</a></dd></div>
            <div><dt>Ruang</dt><dd>Gedung Sains, Ruang 2.03</dd></div>
            <div><dt>Jam Konsultasi</dt><dd>Rabu, 13:00–15:00 WIB</dd></div>
            <div><dt>Topik</dt><dd>Rencana studi, akademik, dan pembimbingan</dd></div>
        </dl>
    `, 'Pembimbing akademik semester ini')}
    ${card('Ajukan Pertemuan', `
        <form method="post" action="/rencana-studi/perwalian" class="portal-form">
            <div class="form-group"><label for="advising-date">Tanggal yang diusulkan</label><input class="form-control" id="advising-date" name="date" type="date" required></div>
            <div class="form-group"><label for="advising-topic">Topik pembahasan</label><textarea class="form-control" id="advising-topic" name="topic" maxlength="500" rows="4" required placeholder="Contoh: konsultasi rencana mata kuliah pilihan semester depan"></textarea></div>
            <button class="btn btn-primary" type="submit"><i class="fas fa-calendar-plus mr-1"></i> Kirim Pengajuan</button>
        </form>
    `, 'Dosen wali akan mengonfirmasi melalui pesan portal')}
</div>
${card('Riwayat Pengajuan', requests.length ? `
    <ul class="portal-list">${requests.map(request => `
        <li>
            <div class="portal-list-title">${esc(request.topic)}</div>
            <div class="portal-list-meta">Diajukan ${fmtDateTime(request.at)} · Usulan tanggal ${fmtDate(request.date)}</div>
            <div class="mt-2">${badge('Menunggu konfirmasi', 'warning')}</div>
        </li>
    `).join('')}</ul>
` : '<div class="portal-empty">Belum ada pengajuan perwalian pada sesi ini.</div>', 'Pengajuan yang Anda kirimkan')}`;
}

export function renderKrs({ player, query }) {
    const currentSks = currentCourses.reduce((sum, course) => sum + course.sks, 0);
    const requests = player.krsRequests || [];
    const notice = query.sent ? alertBox('success', 'Permintaan perubahan KRS berhasil dikirim dan menunggu persetujuan dosen wali.')
        : query.error ? alertBox('error', 'Pilih minimal satu mata kuliah dan isi alasan perubahan.') : '';
    const currentRows = currentCourses.map(course => [
        `<span class="portal-table-main">${esc(course.code)}</span>`,
        esc(course.name),
        esc(course.sks),
        esc(course.day + ', ' + course.time),
        esc(course.lecturer),
        badge('Disetujui', 'success'),
    ]);
    return `${notice}${pageIntro('KRS semester ganjil 2026/2027 telah disetujui. Gunakan formulir di bawah untuk mengajukan perubahan mata kuliah.')}
<div class="portal-stat-grid mb-4">
    ${stat('Total SKS', currentSks, 'Beban studi semester ini')}
    ${stat('Mata Kuliah', currentCourses.length, 'Enam mata kuliah aktif')}
    ${stat('Batas SKS', '24', 'Berdasarkan IPK terakhir')}
    ${stat('Status KRS', 'Disetujui', 'Diverifikasi dosen wali')}
</div>
${card('KRS Aktif', `
    <div class="portal-actions mb-3 portal-print-hide"><button class="btn btn-outline-primary" type="button" data-print><i class="fas fa-print mr-1"></i> Cetak KRS</button></div>
    ${table(['Kode', 'Mata Kuliah', 'SKS', 'Jadwal', 'Dosen', 'Status'], currentRows)}
`, `Semester Ganjil 2026/2027 · ${currentSks} SKS`)}
${card('Ajukan Perubahan KRS', `
    <form method="post" action="/rencana-studi/krs" class="portal-form">
        <div class="form-group">
            <label>Mata kuliah yang ingin ditambahkan</label>
            <div class="portal-grid" style="gap:10px;">
                ${availableKrsCourses.map(course => `
                    <label class="portal-service" style="display:flex;gap:12px;align-items:flex-start;padding:14px;">
                        <input type="checkbox" name="course" value="${esc(course.code)}" data-krs-course data-sks="${esc(course.sks)}" style="margin-top:4px;">
                        <span><b>${esc(course.name)}</b><br><span class="portal-small portal-muted">${esc(course.code)} · ${esc(course.sks)} SKS · ${esc(course.category)}</span></span>
                    </label>
                `).join('')}
            </div>
            <div class="portal-list-meta mt-2">Total pilihan: <strong id="krs-total">0 SKS</strong></div>
        </div>
        <div class="form-group"><label for="krs-reason">Alasan perubahan</label><textarea class="form-control" id="krs-reason" name="reason" maxlength="1000" rows="3" required placeholder="Jelaskan alasan penambahan atau perubahan mata kuliah"></textarea></div>
        <button class="btn btn-primary" type="submit"><i class="fas fa-paper-plane mr-1"></i> Kirim Permintaan</button>
    </form>
`, 'Perubahan akan ditinjau oleh dosen wali')}
${card('Riwayat Permintaan', requests.length ? `
    <ul class="portal-list">${requests.map(request => `
        <li>
            <div class="portal-list-title">${esc(request.courses.join(', '))}</div>
            <div class="portal-list-meta">Diajukan ${fmtDateTime(request.at)}</div>
            <div class="portal-small mt-2">${esc(request.reason)}</div>
            <div class="mt-2">${badge('Menunggu persetujuan', 'warning')}</div>
        </li>
    `).join('')}</ul>
` : '<div class="portal-empty">Belum ada permintaan perubahan KRS pada sesi ini.</div>', 'Status pengajuan Anda')}`;
}

export function renderStudentLife() {
    const organizations = [
        { name: 'Himpunan Mahasiswa Matematika', role: 'Anggota Divisi Akademik', period: '2025–sekarang', icon: 'users' },
        { name: 'UKM Robotika', role: 'Anggota Divisi Pemrograman', period: '2025–sekarang', icon: 'robot' },
        { name: 'Komunitas Data Ham', role: 'Koordinator Studi Kasus', period: '2026–sekarang', icon: 'chart-bar' },
    ];
    const achievements = [
        { title: 'Juara 2 Lomba Statistika Nasional', year: '2026', level: 'Nasional' },
        { title: 'Finalis Hackathon Data Kampus', year: '2025', level: 'Regional' },
    ];
    return `${pageIntro('Ringkasan kegiatan organisasi, prestasi, dan aktivitas kampus mahasiswa.')}
<div class="portal-stat-grid mb-4">
    ${stat('Kegiatan Kompetisi', '0', 'Semester berjalan')}
    ${stat('Kegiatan Non-kompetisi', '2', 'Seminar dan pengabdian')}
    ${stat('Kegiatan Wirausaha', '0', 'Semester berjalan')}
    ${stat('Organisasi Aktif', '3', 'UKM dan himpunan')}
</div>
<div class="portal-grid portal-grid-2">
    ${card('Organisasi dan UKM', `
        <ul class="portal-list">${organizations.map(item => `
            <li>
                <div class="d-flex align-items-start">
                    <div class="portal-service-icon mr-3 mb-0"><i class="fas fa-${esc(item.icon)}"></i></div>
                    <div><div class="portal-list-title">${esc(item.name)}</div><div class="portal-list-meta">${esc(item.role)} · ${esc(item.period)}</div></div>
                </div>
            </li>
        `).join('')}</ul>
    `, 'Keanggotaan yang tercatat')}
    ${card('Prestasi', `
        <ul class="portal-list">${achievements.map(item => `
            <li>
                <div class="portal-list-title">${esc(item.title)}</div>
                <div class="portal-list-meta">${esc(item.level)} · ${esc(item.year)}</div>
                <div class="mt-2">${badge('Terverifikasi', 'success')}</div>
            </li>
        `).join('')}</ul>
    `, 'Prestasi mahasiswa')}
</div>
${card('Aktivitas Kampus Merdeka', table(['Kegiatan', 'Penyelenggara', 'Tanggal', 'Status'], [
    ['Seminar Nasional Sains dan Teknologi', 'Fakultas Sains dan Matematika', '24 Oktober 2026', badge('Terdaftar', 'info')],
    ['Pengabdian Masyarakat Desa Ham', 'LPPM Ham University', '12–14 September 2026', badge('Selesai', 'success')],
]), 'Kegiatan yang diikuti semester ini')}`;
}

export function renderSpp() {
    const bills = [
        ['SPP Semester 3', '2026/2027 Ganjil', 5000000, '31 Agustus 2026', 'Lunas', '28 Agustus 2026'],
        ['SPP Semester 2', '2025/2026 Genap', 4750000, '28 Februari 2026', 'Lunas', '5 Februari 2026'],
        ['SPP Semester 1', '2025/2026 Ganjil', 4750000, '31 Agustus 2025', 'Lunas', '20 Agustus 2025'],
    ].map(row => [
        `<span class="portal-table-main">${esc(row[0])}</span><div class="portal-table-note">${esc(row[1])}</div>`,
        fmtCurrency(row[2]),
        esc(row[3]),
        badge(row[4], 'success'),
        esc(row[5]),
    ]);
    return `${pageIntro('Ringkasan tagihan dan riwayat pembayaran SPP. Kuitansi resmi dapat dicetak dari halaman ini.')}
<div class="portal-stat-grid mb-4">
    ${stat('Total Tagihan', fmtCurrency(5000000), 'Semester berjalan')}
    ${stat('Total Pembayaran', fmtCurrency(5000000), 'Terverifikasi')}
    ${stat('Selisih', fmtCurrency(0), 'Tidak ada tunggakan')}
    ${stat('Status', 'Lunas', 'Semester Ganjil 2026/2027')}
</div>
${card('Tagihan SPP', `
    <div class="portal-actions mb-3 portal-print-hide"><button class="btn btn-outline-primary" type="button" data-print><i class="fas fa-print mr-1"></i> Cetak Ringkasan</button></div>
    ${table(['Tagihan', 'Nominal', 'Jatuh Tempo', 'Status', 'Tanggal Bayar'], bills)}
`, 'Riwayat tiga semester terakhir')}
<div class="portal-grid portal-grid-2">
    ${card('Informasi Pembayaran', `
        <div class="portal-alert portal-alert-success mb-3">Pembayaran semester ini telah diterima. Tidak ada tindakan yang diperlukan.</div>
        <dl class="portal-detail-list" style="margin-top:0;">
            <div><dt>Bank</dt><dd>Bank Nusantara Ham</dd></div>
            <div><dt>Virtual Account</dt><dd>8808 2026 1032 001</dd></div>
            <div><dt>Atas Nama</dt><dd>Ham University</dd></div>
            <div><dt>Keterangan</dt><dd>SPP 2026/2027 Ganjil</dd></div>
        </dl>
    `, 'Virtual account kampus')}
    ${card('Bantuan Pembayaran', `
        <p class="portal-small">Jika pembayaran tidak muncul dalam 1×24 jam, hubungi Student Service Center dengan melampirkan bukti transfer.</p>
        <div class="portal-actions"><a class="btn btn-primary" href="/ssc"><i class="fas fa-headset mr-1"></i> Hubungi SSC</a><a class="btn btn-outline-secondary" href="mailto:keuangan@ham-university.example">Email Keuangan</a></div>
    `, 'Tim keuangan kampus')}
</div>`;
}

export function renderNotifications({ player }) {
    const unread = !player.notificationsRead;
    const items = notificationItems.map(item => `
        <li class="portal-notif-item${unread ? ' portal-unread' : ''}" ${unread ? 'data-unread' : ''}>
            <div class="portal-notif-icon"><i class="fas fa-${esc(item.icon)}"></i></div>
            <div class="flex-grow-1">
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <b class="portal-list-title">${esc(item.title)}</b>
                    ${badge(item.tone, 'purple')}
                </div>
                <div class="portal-small">${esc(item.body)}</div>
                <div class="portal-list-meta">${fmtDateTime(item.date)}</div>
            </div>
        </li>
    `).join('');
    return `${pageIntro('Pemberitahuan akademik, keuangan, dan sistem terbaru untuk akun Anda.')}
${card('Notifikasi', `
    <div class="d-flex flex-wrap align-items-center justify-content-between mb-3">
        <div>${unread ? badge('5 belum dibaca', 'danger') : badge('Semua sudah dibaca', 'success')}</div>
        ${unread ? '<button class="btn btn-outline-primary btn-sm" id="mark-all-read" type="button">Tandai semua dibaca</button>' : ''}
    </div>
    <div id="notif-status" class="portal-small mb-2" role="status"></div>
    <ul class="portal-list">${items}</ul>
`, unread ? 'Notifikasi baru' : 'Arsip notifikasi')}`;
}

export function renderAnnouncements() {
    return `${pageIntro('Pengumuman resmi dari program studi, fakultas, dan pengelola HamPORTAL.')}
${card('Pengumuman Terbaru', `
    <ul class="portal-list">${announcements.map(item => `
        <li>
            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                <b class="portal-list-title">${esc(item.title)}</b>
                ${badge(item.category, 'info')}
            </div>
            <div class="portal-list-meta mb-2">${fmtDate(item.date)}</div>
            ${item.body.map(paragraph => `<p class="portal-small mb-2">${esc(paragraph)}</p>`).join('')}
        </li>
    `).join('')}</ul>
`, 'Arsip pengumuman')}`;
}

export function renderActivity({ player }) {
    const activity = player.activity?.length ? player.activity : defaultActivity;
    const requests = (player.advisingRequests?.length || 0) + (player.krsRequests?.length || 0)
        + (player.sscRequests?.length || 0) + (player.tickets?.length || 0);
    return `${pageIntro('Aktivitas terbaru pada akun Anda, termasuk laporan admin dan permintaan layanan akademik.')}
<div class="portal-stat-grid mb-4">
    ${stat('Laporan Admin', String(player.reports?.length || 0), 'Dalam 60 detik terakhir')}
    ${stat('Log Audit', String(player.loot?.length || 0), 'Entri pada sesi ini')}
    ${stat('Permintaan Layanan', String(requests), 'Perwalian, KRS, SSC, bantuan')}
    ${stat('Sesi Dimulai', fmtDateTime(player.createdAt || Date.now()), 'Waktu masuk portal')}
</div>
${card('Linimasa Aktivitas', activity.length ? `
    <ul class="portal-timeline">${activity.map(item => `
        <li>
            <div class="portal-timeline-icon"><i class="fas fa-${esc(item.icon || 'circle')}"></i></div>
            <div><div class="portal-timeline-title">${esc(item.text)}</div><div class="portal-timeline-time">${fmtDateTime(item.at)}</div></div>
        </li>
    `).join('')}</ul>
` : '<div class="portal-empty">Belum ada aktivitas pada sesi ini.</div>', 'Terbaru di atas')}`;
}

export function renderHelp({ player, query }) {
    const tickets = player.tickets || [];
    const notice = query.sent ? alertBox('success', 'Tiket bantuan berhasil dikirim. Tim helpdesk akan menghubungi Anda melalui pesan portal.')
        : query.error ? alertBox('error', 'Subjek dan pesan wajib diisi.') : '';
    return `${notice}${pageIntro('Temukan jawaban atas pertanyaan umum atau kirim tiket kepada tim helpdesk kampus.')}
<div class="portal-grid portal-grid-2">
    ${card('Pertanyaan Umum', `
        <div class="form-group mb-3"><input class="form-control" id="faq-search" type="search" placeholder="Cari pertanyaan..." aria-label="Cari pertanyaan umum"></div>
        <div id="faq-list">${faqs.map((item, index) => `
            <div class="portal-faq-item" data-faq-item>
                <button class="portal-faq-question" type="button" data-toggle="collapse" data-target="#faq-${index}" aria-expanded="false" aria-controls="faq-${index}">
                    <span>${esc(item.question)}</span><i class="fas fa-chevron-down"></i>
                </button>
                <div class="collapse" id="faq-${index}"><div class="portal-faq-answer">${esc(item.answer)}</div></div>
            </div>
        `).join('')}</div>
    `, 'Klik pertanyaan untuk melihat jawaban')}
    ${card('Hubungi Helpdesk', `
        <ul class="portal-list">
            <li><div class="portal-list-title"><i class="fas fa-envelope mr-2 text-primary"></i>Email</div><div class="portal-list-meta"><a href="mailto:helpdesk@ham-university.example">helpdesk@ham-university.example</a></div></li>
            <li><div class="portal-list-title"><i class="fas fa-phone mr-2 text-primary"></i>Telepon</div><div class="portal-list-meta"><a href="tel:+62215550100">(021) 555-0100</a></div></li>
            <li><div class="portal-list-title"><i class="far fa-clock mr-2 text-primary"></i>Jam Layanan</div><div class="portal-list-meta">Senin–Jumat, 08.00–16.00 WIB</div></li>
            <li><div class="portal-list-title"><i class="fas fa-map-marker-alt mr-2 text-primary"></i>Lokasi</div><div class="portal-list-meta">Gedung Layanan Terpadu, Lantai 1</div></li>
        </ul>
    `, 'Tim dukungan HamPORTAL')}
</div>
${card('Kirim Tiket Bantuan', `
    <form method="post" action="/bantuan" class="portal-form">
        <div class="form-row">
            <div class="form-group col-md-4"><label for="ticket-category">Kategori</label><select class="form-control" id="ticket-category" name="category"><option>Akademik</option><option>Keuangan</option><option>Akun dan Password</option><option>LMS</option><option>Lainnya</option></select></div>
            <div class="form-group col-md-8"><label for="ticket-subject">Subjek</label><input class="form-control" id="ticket-subject" name="subject" maxlength="120" required></div>
        </div>
        <div class="form-group"><label for="ticket-message">Pesan</label><textarea class="form-control" id="ticket-message" name="message" maxlength="2000" rows="4" required placeholder="Jelaskan kendala yang Anda alami"></textarea></div>
        <button class="btn btn-primary" type="submit"><i class="fas fa-paper-plane mr-1"></i> Kirim Tiket</button>
    </form>
`, 'Kami akan merespons dalam 1–2 hari kerja')}
${card('Tiket Anda', tickets.length ? `
    <ul class="portal-list">${tickets.map(ticket => `
        <li><div class="portal-list-title">${esc(ticket.subject)}</div><div class="portal-list-meta">${esc(ticket.category)} · ${fmtDateTime(ticket.at)}</div><div class="portal-small mt-2">${esc(ticket.message)}</div><div class="mt-2">${badge('Menunggu respons', 'warning')}</div></li>
    `).join('')}</ul>
` : '<div class="portal-empty">Belum ada tiket bantuan pada sesi ini.</div>', 'Riwayat tiket bantuan')}`;
}

export function renderSsc({ player, query }) {
    const requests = player.sscRequests || [];
    const notice = query.sent ? alertBox('success', 'Permintaan layanan berhasil dikirim. Petugas SSC akan menghubungi Anda melalui pesan portal.')
        : query.error ? alertBox('error', 'Pilih layanan dan jelaskan kebutuhan Anda.') : '';
    return `${notice}${pageIntro('Student Service Center melayani administrasi akademik, legalisasi dokumen, pengaduan sarana, dan konsultasi mahasiswa.')}
<div class="portal-grid portal-grid-3 mb-4">
    ${sscServices.map(service => `
        <div class="portal-service">
            <div class="portal-service-icon"><i class="fas fa-${esc(service.icon)}"></i></div>
            <h3>${esc(service.name)}</h3>
            <p>${esc(service.description)}</p>
            <div class="portal-service-meta"><i class="far fa-clock mr-1"></i>${esc(service.eta)}</div>
        </div>
    `).join('')}
</div>
${card('Ajukan Layanan', `
    <form method="post" action="/ssc" class="portal-form">
        <div class="form-group"><label for="ssc-service">Jenis layanan</label><select class="form-control" id="ssc-service" name="service" required>${sscServices.map(service => `<option value="${esc(service.id)}">${esc(service.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label for="ssc-details">Detail kebutuhan</label><textarea class="form-control" id="ssc-details" name="details" maxlength="2000" rows="4" required placeholder="Jelaskan dokumen atau bantuan yang Anda butuhkan"></textarea></div>
        <button class="btn btn-primary" type="submit"><i class="fas fa-paper-plane mr-1"></i> Kirim Permintaan</button>
    </form>
`, 'Petugas akan memverifikasi berkas Anda')}
${card('Permintaan Anda', requests.length ? `
    <ul class="portal-list">${requests.map(request => `
        <li><div class="portal-list-title">${esc(request.service)}</div><div class="portal-list-meta">Diajukan ${fmtDateTime(request.at)}</div><div class="portal-small mt-2">${esc(request.details)}</div><div class="mt-2">${badge('Sedang diproses', 'warning')}</div></li>
    `).join('')}</ul>
` : '<div class="portal-empty">Belum ada permintaan layanan pada sesi ini.</div>', 'Status permintaan')}`;
}

export function renderNewLms() {
    const progress = [78, 64, 71, 58, 82, 67];
    const courseCards = currentCourses.map((course, index) => `
        <div class="portal-course">
            <div class="portal-course-code">${esc(course.code)}</div>
            <h3>${esc(course.name)}</h3>
            <p>${esc(course.lecturer)}</p>
            <div class="portal-progress"><span style="width:${progress[index]}%"></span></div>
            <div class="portal-list-meta mt-2">${progress[index]}% materi selesai · ${esc(course.sks)} SKS</div>
        </div>
    `).join('');
    return `${pageIntro('NewLMS adalah ruang belajar daring untuk materi, tugas, dan diskusi mata kuliah semester ini.')}
<div class="portal-grid portal-grid-2">
    ${card('Mata Kuliah', `<div class="portal-grid portal-grid-2">${courseCards}</div>`, 'Enam mata kuliah aktif')}
    ${card('Tugas dan Kuis', `
        <ul class="portal-list">
            <li><div class="portal-list-title"><a href="/lms/newlms/tugas/1">Tugas 1 Limit Fungsi</a></div><div class="portal-list-meta">Kalkulus III · Tenggat 19 Oktober 2026, 23.59 WIB</div><div class="mt-2">${badge('Terlambat 1 hari', 'danger')}</div></li>
            <li><div class="portal-list-title"><a href="/lms/newlms/tugas/2">Tugas 2 Turunan Parsial</a></div><div class="portal-list-meta">Kalkulus III · Tenggat 26 Oktober 2026, 23.59 WIB</div><div class="mt-2">${badge('Belum dikumpulkan', 'warning')}</div></li>
            <li><div class="portal-list-title">Kuis 1 Limit dan Kontinuitas</div><div class="portal-list-meta">Kalkulus III · Dibuka 28 Oktober 2026, 08.00 WIB</div><div class="mt-2">${badge('Belum dibuka', 'info')}</div></li>
        </ul>
        <div class="portal-actions mt-3"><a class="btn btn-outline-primary" href="/lms/evieta">Buka Evieta</a></div>
    `, 'Aktivitas terdekat')}
</div>`;
}

export function renderEvieta() {
    const courses = [
        { code: 'FIS102', name: 'Fisika Dasar', lecturer: 'Dr. Bagas Pratama', progress: 92 },
        { code: 'MAT102', name: 'Kalkulus II', lecturer: 'Dr. Rani Prameswari', progress: 88 },
        { code: 'ENG101', name: 'Bahasa Inggris Akademik', lecturer: 'Maya Kusuma, M.A.', progress: 74 },
    ];
    return `${pageIntro('Evieta menyimpan materi dan evaluasi mata kuliah pendukung. Periksa jadwal kuis dan tenggat tugas secara berkala.')}
<div class="portal-grid portal-grid-2">
    ${card('Mata Kuliah Evieta', `<div class="portal-grid" style="gap:14px;">${courses.map(course => `
        <div class="portal-course">
            <div class="portal-course-code">${esc(course.code)}</div>
            <h3>${esc(course.name)}</h3>
            <p>${esc(course.lecturer)}</p>
            <div class="portal-progress"><span style="width:${course.progress}%"></span></div>
            <div class="portal-list-meta mt-2">${course.progress}% materi selesai</div>
        </div>
    `).join('')}</div>`, 'Tiga mata kuliah terhubung')}
    ${card('Kuis Mendatang', `
        <ul class="portal-list">
            <li><div class="portal-list-title"><a href="/lms/evieta/kuis/1">Kuis 1 Kinematika</a></div><div class="portal-list-meta">Fisika Dasar · Dibuka 23 Oktober 2026, 08.00 WIB</div><div class="mt-2">${badge('3 hari lagi', 'info')}</div></li>
            <li><div class="portal-list-title">Kuis 2 Usaha dan Energi</div><div class="portal-list-meta">Fisika Dasar · Dibuka 6 November 2026</div><div class="mt-2">${badge('Belum dibuka', 'info')}</div></li>
        </ul>
        <div class="portal-actions mt-3"><a class="btn btn-outline-primary" href="/lms/newlms">Buka NewLMS</a></div>
    `, 'Jadwal evaluasi')}
</div>`;
}

export function renderAssignment({ player, id, query }) {
    const assignment = assignmentById[id];
    if (!assignment) return renderNotFound();
    const key = `newlms:${assignment.id}`;
    const submission = player.submissions?.[key];
    const notice = query.submitted ? alertBox('success', 'Tugas berhasil dikumpulkan. Dosen akan menerima notifikasi pengumpulan Anda.')
        : query.error === 'link' ? alertBox('error', 'Tautan berkas harus berupa URL http atau https yang valid.') : '';
    const statusBadge = assignment.status === 'late' ? badge('Terlambat 1 hari', 'danger') : badge('Belum dikumpulkan', 'warning');
    return `${notice}${pageIntro('Detail tugas dan formulir pengumpulan. Pastikan tautan berkas dapat diakses oleh dosen pengampu.')}
${card(assignment.title, `
    <div class="portal-actions mb-3">${badge(assignment.course, 'purple')}${badge(assignment.code, 'info')}${statusBadge}${badge(`Maks. ${assignment.maxScore} poin`, '')}</div>
    <dl class="portal-detail-list" style="margin-top:0;">
        <div><dt>Tenggat</dt><dd>${fmtDateTime(assignment.due)}</dd></div>
        <div><dt>Mata Kuliah</dt><dd>${esc(assignment.course)}</dd></div>
    </dl>
    <h3 class="portal-section-title mt-4">Instruksi</h3>
    <ol class="portal-small" style="padding-left:20px;">${assignment.instructions.map(item => `<li class="mb-2">${esc(item)}</li>`).join('')}</ol>
    ${assignment.status === 'late' ? '<div class="portal-alert portal-alert-warning">Pengumpulan melewati tenggat. Hubungi dosen pengampu jika Anda memerlukan perpanjangan.</div>' : ''}
`, 'Tugas NewLMS')}
${submission ? card('Status Pengumpulan', `
    <div class="portal-alert portal-alert-success">Tugas sudah dikumpulkan pada ${fmtDateTime(submission.at)}.</div>
    <dl class="portal-detail-list" style="margin-top:0;">
        <div><dt>Tautan Berkas</dt><dd><a href="${esc(submission.link)}" target="_blank" rel="noopener noreferrer">${esc(submission.link)}</a></dd></div>
        <div><dt>Catatan</dt><dd>${esc(submission.note || 'Tidak ada catatan')}</dd></div>
    </dl>
    <div class="portal-actions mt-3"><a class="btn btn-outline-primary" href="/lms/newlms">Kembali ke NewLMS</a></div>
`, 'Pengumpulan Anda') : card('Kumpulkan Tugas', `
    <form method="post" action="/lms/newlms/tugas/${esc(assignment.id)}" class="portal-form">
        <div class="form-group"><label for="submission-link">Tautan berkas</label><input class="form-control" id="submission-link" name="link" type="url" maxlength="1000" required placeholder="https://drive.google.com/..."><small class="form-text">Gunakan tautan yang dapat diakses oleh dosen.</small></div>
        <div class="form-group"><label for="submission-note">Catatan untuk dosen (opsional)</label><textarea class="form-control" id="submission-note" name="note" maxlength="500" rows="3"></textarea></div>
        <div class="portal-actions"><button class="btn btn-primary" type="submit"><i class="fas fa-upload mr-1"></i> Kumpulkan Tugas</button><a class="btn btn-outline-secondary" href="/lms/newlms">Batal</a></div>
    </form>
`, 'Unggah melalui tautan penyimpanan awan')}`;
}

export function renderQuiz({ id }) {
    const quiz = quizById[id];
    if (!quiz) return renderNotFound();
    return `${pageIntro('Detail kuis dan petunjuk pengerjaan. Kuis hanya dapat dibuka sesuai jadwal yang ditentukan.')}
${card(quiz.title, `
    <div class="portal-actions mb-3">${badge(quiz.course, 'purple')}${badge(quiz.code, 'info')}${badge('Belum dibuka', 'warning')}</div>
    <dl class="portal-detail-list" style="margin-top:0;">
        <div><dt>Dibuka</dt><dd>${fmtDateTime(quiz.opens)}</dd></div>
        <div><dt>Durasi</dt><dd>${esc(quiz.duration)} menit</dd></div>
        <div><dt>Jumlah Soal</dt><dd>${esc(quiz.questions)} soal</dd></div>
        <div><dt>Jenis</dt><dd>Pilihan ganda</dd></div>
    </dl>
    <h3 class="portal-section-title mt-4">Petunjuk</h3>
    <ol class="portal-small" style="padding-left:20px;">${quiz.instructions.map(item => `<li class="mb-2">${esc(item)}</li>`).join('')}</ol>
    <div class="portal-alert portal-alert-info mt-4">Kuis ini akan terbuka pada ${fmtDateTime(quiz.opens)}. Tombol mulai akan aktif secara otomatis pada waktu tersebut.</div>
    <div class="portal-actions mt-3"><button class="btn btn-secondary" type="button" disabled>Kuis belum dibuka</button><a class="btn btn-outline-primary" href="/lms/evieta">Kembali ke Evieta</a></div>
`, 'Kuis Evieta')}`;
}

export function renderMessages({ player, query }) {
    const sent = player.messages || [];
    const notice = query.sent ? alertBox('success', 'Pesan berhasil dikirim. Balasan akan muncul pada kotak masuk portal.')
        : query.error ? alertBox('error', 'Subjek dan isi pesan wajib diisi.') : '';
    return `${notice}${pageIntro('Kotak masuk pesan akademik dan formulir komunikasi dengan dosen wali atau pengelola portal.')}
<div class="portal-grid portal-grid-2">
    ${card('Kotak Masuk', `
        <ul class="portal-list">${inbox.map((message, index) => `
            <li>
                <details>
                    <summary style="cursor:pointer;"><span class="portal-list-title">${esc(message.subject)}</span></summary>
                    <div class="portal-list-meta">${esc(message.from)} · ${fmtDateTime(message.at)}</div>
                    <div class="portal-small mt-2">${esc(message.body)}</div>
                </details>
            </li>
        `).join('')}</ul>
    `, `${inbox.length} pesan`)}
    ${card('Tulis Pesan', `
        <form method="post" action="/pesan" class="portal-form">
            <div class="form-group"><label for="message-to">Kepada</label><select class="form-control" id="message-to" name="to"><option>Dr. Rani Prameswari (Dosen Wali)</option><option>Admin Akademik</option><option>Helpdesk HamPORTAL</option></select></div>
            <div class="form-group"><label for="message-subject">Subjek</label><input class="form-control" id="message-subject" name="subject" maxlength="120" required></div>
            <div class="form-group"><label for="message-body">Pesan</label><textarea class="form-control" id="message-body" name="message" maxlength="2000" rows="4" required></textarea></div>
            <button class="btn btn-primary" type="submit"><i class="fas fa-paper-plane mr-1"></i> Kirim Pesan</button>
        </form>
    `, 'Pesan akan diteruskan melalui portal')}
</div>
${card('Pesan Terkirim', sent.length ? `
    <ul class="portal-list">${sent.map(message => `
        <li><div class="portal-list-title">${esc(message.subject)}</div><div class="portal-list-meta">Kepada ${esc(message.to)} · ${fmtDateTime(message.at)}</div><div class="portal-small mt-2">${esc(message.message)}</div></li>
    `).join('')}</ul>
` : '<div class="portal-empty">Belum ada pesan yang dikirim pada sesi ini.</div>', 'Riwayat pesan Anda')}`;
}

export function renderAbout() {
    return `${pageIntro('HamPORTAL adalah layanan informasi akademik terpadu untuk mahasiswa Ham University.')}
<div class="portal-grid portal-grid-2">
    ${card('Tentang HamPORTAL', `
        <p class="portal-small">HamPORTAL membantu mahasiswa mengakses jadwal kuliah, nilai, rencana studi, tagihan SPP, layanan kemahasiswaan, dan LMS dalam satu tempat.</p>
        <p class="portal-small">Portal ini dikembangkan oleh Unit Sistem Informasi Ham University. Data akademik pada lingkungan ini bersifat fiktif dan digunakan untuk keperluan simulasi layanan.</p>
        <div class="portal-actions mt-3">${badge('Versi 20261020.1', 'info')}${badge('Ham University', 'purple')}</div>
    `, 'Layanan akademik terpadu')}
    ${card('Kontak dan Bantuan', `
        <dl class="portal-detail-list" style="margin-top:0;">
            <div><dt>Helpdesk</dt><dd><a href="mailto:helpdesk@ham-university.example">helpdesk@ham-university.example</a></dd></div>
            <div><dt>Telepon</dt><dd><a href="tel:+62215550100">(021) 555-0100</a></dd></div>
            <div><dt>Alamat</dt><dd>Jl. Kampus Ham No. 1, Kota Ham</dd></div>
            <div><dt>Jam Layanan</dt><dd>Senin–Jumat, 08.00–16.00 WIB</dd></div>
        </dl>
        <div class="portal-actions mt-3"><a class="btn btn-primary" href="/bantuan">Buka Help Center</a><a class="btn btn-outline-primary" href="/">Kembali ke Beranda</a></div>
    `, 'Kami siap membantu')}
</div>`;
}

export function renderNotFound() {
    return `${card('Halaman Tidak Ditemukan', `
        <div class="portal-empty" style="padding:42px 10px;">
            <div style="font-size:3rem;font-weight:700;color:#c6cbe5;">404</div>
            <p class="mb-2">Halaman yang Anda cari tidak tersedia atau sudah dipindahkan.</p>
            <div class="portal-actions justify-content-center"><a class="btn btn-primary" href="/">Kembali ke Beranda</a><a class="btn btn-outline-primary" href="/bantuan">Buka Help Center</a></div>
        </div>
    `)}`;
}
