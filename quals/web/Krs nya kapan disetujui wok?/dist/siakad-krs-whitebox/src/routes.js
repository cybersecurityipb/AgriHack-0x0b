'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('./db');
const config = require('./config');
const {
  signSession,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  requireAuthApi,
  getCourse,
  isEnrolled,
  checkEligibility,
  generateValidationId,
  getPrasyaratNama,
} = require('./helpers');

const router = express.Router();


router.get('/healthz', (req, res) => res.json({ status: 'ok' }));

router.get('/login', (req, res) => {
  if (req.student) return res.redirect('/');
  res.render('login', { error: null });
});

router.post('/login', (req, res) => {
  const nim = (req.body.nim || '').trim();
  const password = req.body.password || '';

  const student = db.prepare('SELECT * FROM students WHERE nim = ?').get(nim);
  if (!student || !bcrypt.compareSync(password, student.password_hash)) {
    return res.status(401).render('login', { error: 'NIM atau kata sandi salah.' });
  }

  setSessionCookie(res, signSession(student));
  res.redirect('/');
});

router.get('/logout', (req, res) => {
  clearSessionCookie(res);
  res.redirect('/login');
});

/* ================================================================ pages == */

const GRADE_POINTS = { A: 4.0, 'A-': 3.7, 'B+': 3.3, B: 3.0, 'B-': 2.7, C: 2.0, D: 1.0, E: 0 };

router.get('/', requireAuth, (req, res) => {
  const transcript = db.prepare('SELECT * FROM transcript WHERE student_id = ?').all(req.student.id);
  const enrolled = db
    .prepare(`SELECT c.* FROM krs_enrollments k JOIN courses c ON c.id = k.course_id WHERE k.student_id = ?`)
    .all(req.student.id);

  const totalSksLulus = transcript
    .filter((t) => t.status === 'LULUS')
    .reduce((sum, t) => sum + (getCourse(t.course_id)?.sks || 0), 0);

  let ipk = null;
  if (transcript.length > 0) {
    let totalPoint = 0;
    let totalSks = 0;
    for (const t of transcript) {
      const c = getCourse(t.course_id);
      if (!c) continue;
      totalPoint += (GRADE_POINTS[t.nilai] ?? 0) * c.sks;
      totalSks += c.sks;
    }
    ipk = totalSks > 0 ? (totalPoint / totalSks).toFixed(2) : null;
  }

  res.render('dashboard', {
    totalSksLulus,
    ipk,
    enrolledCount: enrolled.length,
    enrolledSks: enrolled.reduce((s, c) => s + c.sks, 0),
  });
});

router.get('/matakuliah', requireAuth, (req, res) => {
  const courses = db.prepare('SELECT * FROM courses ORDER BY semester ASC, kode ASC').all();
  const withMeta = courses.map((c) => ({
    ...c,
    prasyarat_nama: getPrasyaratNama(c),
    enrolled: isEnrolled(req.student.id, c.id),
  }));
  res.render('matakuliah-list', { courses: withMeta });
});

router.get('/matakuliah/:id', requireAuth, (req, res) => {
  const course = getCourse(parseInt(req.params.id, 10));
  if (!course) return res.status(404).render('error', { message: 'Mata kuliah tidak ditemukan.' });

  res.render('matakuliah-detail', {
    course,
    enrolled: isEnrolled(req.student.id, course.id),
    prasyaratNama: getPrasyaratNama(course),
  });
});

router.get('/matakuliah/:id/materi/:slug', requireAuth, (req, res) => {
  const course = getCourse(parseInt(req.params.id, 10));
  if (!course || !course.has_materi) {
    return res.status(404).render('error', { message: 'Materi tidak ditemukan.' });
  }
  if (!isEnrolled(req.student.id, course.id)) {
    return res.status(403).render('error', {
      message:
        'Anda belum terdaftar pada mata kuliah ini. Materi hanya dapat diakses oleh mahasiswa yang sudah mengambil KRS untuk mata kuliah tersebut.',
    });
  }

  const materiMap = {
    'pertemuan-1': { title: 'Pertemuan 1 - Pengantar Keamanan Aplikasi Web', kind: 'note' },
    'pertemuan-2': { title: 'Pertemuan 2 - OWASP Top 10 & Business Logic Flaw', kind: 'note' },
    'praktikum-1': { title: 'Praktikum 1 - Web Security', kind: 'flag' },
  };
  const materi = materiMap[req.params.slug];
  if (!materi) return res.status(404).render('error', { message: 'Materi tidak ditemukan.' });

  res.render('materi', { course, materi, flag: materi.kind === 'flag' ? config.getFlag() : null });
});

router.get('/krs', requireAuth, (req, res) => {
  const enrolled = db
    .prepare(
      `SELECT c.*, k.enrolled_at FROM krs_enrollments k
       JOIN courses c ON c.id = k.course_id
       WHERE k.student_id = ? ORDER BY k.enrolled_at ASC`
    )
    .all(req.student.id);
  res.render('krs', { enrolled, totalSks: enrolled.reduce((s, c) => s + c.sks, 0) });
});

router.get('/khs', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT t.*, c.kode, c.nama, c.sks FROM transcript t
       JOIN courses c ON c.id = t.course_id
       WHERE t.student_id = ? ORDER BY t.semester_diambil ASC, c.kode ASC`
    )
    .all(req.student.id);

  const bySemester = {};
  for (const r of rows) {
    (bySemester[r.semester_diambil] ??= []).push(r);
  }
  res.render('khs', { bySemester });
});

router.get('/jadwal', requireAuth, (req, res) => {
  const enrolled = db
    .prepare(`SELECT c.* FROM krs_enrollments k JOIN courses c ON c.id = k.course_id WHERE k.student_id = ? ORDER BY c.id ASC`)
    .all(req.student.id);

  const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const JAM = ['07:30 - 10:00', '10:00 - 12:30', '13:00 - 15:30', '15:30 - 18:00'];
  const jadwal = enrolled.map((c, i) => ({
    ...c,
    hari: HARI[c.id % HARI.length],
    jam: JAM[(c.id + i) % JAM.length],
    ruang: `Gedung ${String.fromCharCode(65 + (c.id % 4))}.${(c.id % 5) + 1}0${(c.id % 3) + 1}`,
  }));
  res.render('jadwal', { jadwal });
});

router.get('/pengajuan', requireAuth, (req, res) => {
  const list = db.prepare('SELECT * FROM pengajuan WHERE student_id = ? ORDER BY tanggal DESC').all(req.student.id);
  res.render('pengajuan', { list });
});

router.get('/profil', requireAuth, (req, res) => {
  res.render('profil');
});

/* ================================================================== api == */

router.get('/api/krs/eligibility', requireAuthApi, (req, res) => {
  const classId = parseInt(req.query.class_id, 10);
  const course = getCourse(classId);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json(checkEligibility(req.student.id, course));
});

router.post('/api/krs/validate', requireAuthApi, (req, res) => {
  const classId = parseInt(req.body.class_id, 10);
  const course = getCourse(classId);
  if (!course) return res.status(404).json({ error: 'Course not found' });

  const result = checkEligibility(req.student.id, course);
  const validationId = generateValidationId();

  db.prepare(
    `INSERT INTO validations (validation_id, student_id, course_id, eligible, used, created_at)
     VALUES (?, ?, ?, ?, 0, datetime('now'))`
  ).run(validationId, req.student.id, classId, result.eligible ? 1 : 0);

  const payload = { validation_id: validationId, eligible: result.eligible };
  if (!result.eligible) payload.reason = result.reason;
  res.json(payload);
});

router.post('/api/krs/enroll', requireAuthApi, (req, res) => {
  const classId = parseInt(req.body.class_id, 10);
  const validationId = req.body.validation_id;

  const course = getCourse(classId);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  if (isEnrolled(req.student.id, classId)) {
    return res.status(400).json({ error: 'Already enrolled in this course' });
  }
  if (course.kuota_terisi >= course.kuota_total) {
    return res.status(400).json({ error: 'Class quota is full' });
  }

  if (validationId) {
    const validation = db
      .prepare(`SELECT * FROM validations WHERE validation_id = ? AND student_id = ? AND used = 0`)
      .get(validationId, req.student.id);

    if (!validation) return res.status(400).json({ error: 'Invalid or expired validation_id' });
    if (!validation.eligible) return res.status(400).json({ error: 'Prerequisite not fulfilled' });

    db.prepare('UPDATE validations SET used = 1 WHERE validation_id = ?').run(validationId);
  } else {
    const result = checkEligibility(req.student.id, course);
    if (!result.eligible) return res.status(400).json({ error: result.reason });
  }

  db.prepare(`INSERT INTO krs_enrollments (student_id, course_id, enrolled_at) VALUES (?, ?, datetime('now'))`).run(
    req.student.id,
    classId
  );
  db.prepare('UPDATE courses SET kuota_terisi = kuota_terisi + 1 WHERE id = ?').run(classId);

  res.json({ success: true, message: 'Berhasil mengambil kelas', course: course.nama });
});

module.exports = router;
