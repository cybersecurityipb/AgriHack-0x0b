'use strict';

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const config = require('./config');

fs.mkdirSync(path.dirname(config.DB_PATH), { recursive: true });

const db = new DatabaseSync(config.DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS students (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nim             TEXT UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    full_name       TEXT NOT NULL,
    program_studi   TEXT NOT NULL,
    angkatan        TEXT NOT NULL,
    semester_aktif  INTEGER NOT NULL,
    dosen_pa        TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS courses (
    id                    INTEGER PRIMARY KEY,
    kode                  TEXT NOT NULL,
    nama                  TEXT NOT NULL,
    sks                   INTEGER NOT NULL,
    semester              INTEGER NOT NULL,
    prasyarat_course_id   INTEGER,
    kuota_total           INTEGER NOT NULL,
    kuota_terisi          INTEGER NOT NULL,
    has_materi            INTEGER NOT NULL DEFAULT 0,
    deskripsi             TEXT
  );

  CREATE TABLE IF NOT EXISTS transcript (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id        INTEGER NOT NULL,
    course_id         INTEGER NOT NULL,
    status            TEXT NOT NULL,
    nilai             TEXT,
    semester_diambil  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS krs_enrollments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id    INTEGER NOT NULL,
    course_id     INTEGER NOT NULL,
    enrolled_at   TEXT NOT NULL,
    UNIQUE(student_id, course_id)
  );

  CREATE TABLE IF NOT EXISTS validations (
    validation_id   TEXT PRIMARY KEY,
    student_id      INTEGER NOT NULL,
    course_id       INTEGER NOT NULL,
    eligible        INTEGER NOT NULL,
    used            INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pengajuan (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id    INTEGER NOT NULL,
    jenis         TEXT NOT NULL,
    status        TEXT NOT NULL,
    tanggal       TEXT NOT NULL
  );
`);

function seed() {
  const countRow = db.prepare('SELECT COUNT(*) AS n FROM students').get();
  if (countRow.n > 0) return; 

  const insertStudent = db.prepare(`
    INSERT INTO students (nim, password_hash, full_name, program_studi, angkatan, semester_aktif, dosen_pa)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const passwordHash = bcrypt.hashSync('Mahasiswa#2026', 10);
  insertStudent.run(
    '23140010',
    passwordHash,
    'Fajar Nugroho',
    'S1 Teknik Informatika',
    '2023',
    3,
    'Dr. Herlambang Saputro, S.Kom., M.T.'
  );
  const studentId = db.prepare('SELECT id FROM students WHERE nim = ?').get('23140010').id;

  const insertCourse = db.prepare(`
    INSERT INTO courses (id, kode, nama, sks, semester, prasyarat_course_id, kuota_total, kuota_terisi, has_materi, deskripsi)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const courses = [
    { id: 101, kode: 'IF1101', nama: 'Dasar Pemrograman', sks: 3, semester: 1, prasyarat: null,
      kuota_total: 40, kuota_terisi: 38, has_materi: 0,
      deskripsi: 'Pengantar logika dan algoritma pemrograman menggunakan bahasa Python.' },
    { id: 102, kode: 'IF1203', nama: 'Struktur Data', sks: 3, semester: 2, prasyarat: 101,
      kuota_total: 40, kuota_terisi: 33, has_materi: 0,
      deskripsi: 'Struktur data dasar: array, linked list, stack, queue, tree, dan graph.' },
    { id: 150, kode: 'UM1201', nama: 'Etika Profesi', sks: 2, semester: 2, prasyarat: null,
      kuota_total: 45, kuota_terisi: 40, has_materi: 0,
      deskripsi: 'Kode etik profesi bidang teknologi informasi dan studi kasus pelanggaran data.' },
    { id: 103, kode: 'IF2104', nama: 'Basis Data', sks: 3, semester: 3, prasyarat: 102,
      kuota_total: 40, kuota_terisi: 27, has_materi: 0,
      deskripsi: 'Perancangan basis data relasional, normalisasi, dan bahasa SQL.' },
    { id: 104, kode: 'IF2205', nama: 'Sistem Operasi', sks: 3, semester: 3, prasyarat: null,
      kuota_total: 35, kuota_terisi: 19, has_materi: 0,
      deskripsi: 'Konsep proses, penjadwalan, manajemen memori, dan berkas pada sistem operasi modern.' },
    { id: 219, kode: 'IF2310', nama: 'Pemrograman Web', sks: 3, semester: 3, prasyarat: 101,
      kuota_total: 40, kuota_terisi: 17, has_materi: 0,
      deskripsi: 'Pengembangan aplikasi web sisi klien dan server, meliputi HTTP, form, dan REST API.' },
    { id: 105, kode: 'IF3106', nama: 'Jaringan Komputer', sks: 3, semester: 4, prasyarat: 104,
      kuota_total: 35, kuota_terisi: 14, has_materi: 0,
      deskripsi: 'Model OSI/TCP-IP, routing, switching, dan dasar keamanan jaringan.' },
    { id: 310, kode: 'IF3211', nama: 'Rekayasa Perangkat Lunak', sks: 3, semester: 5, prasyarat: 103,
      kuota_total: 30, kuota_terisi: 9, has_materi: 0,
      deskripsi: 'Siklus hidup pengembangan perangkat lunak, requirement engineering, dan manajemen proyek TI.' },
    { id: 481, kode: 'IF3412', nama: 'Keamanan Aplikasi Web', sks: 3, semester: 5, prasyarat: 105,
      kuota_total: 30, kuota_terisi: 0, has_materi: 1,
      deskripsi: 'Kajian kerentanan aplikasi web, business logic flaw, dan praktik secure coding.' },
  ];

  for (const c of courses) {
    insertCourse.run(
      c.id, c.kode, c.nama, c.sks, c.semester, c.prasyarat,
      c.kuota_total, c.kuota_terisi, c.has_materi, c.deskripsi
    );
  }

  const insertTranscript = db.prepare(`
    INSERT INTO transcript (student_id, course_id, status, nilai, semester_diambil)
    VALUES (?, ?, ?, ?, ?)
  `);
  
  const transcript = [
    { course_id: 101, status: 'LULUS', nilai: 'A', semester: 1 },
    { course_id: 150, status: 'LULUS', nilai: 'A-', semester: 2 },
    { course_id: 102, status: 'LULUS', nilai: 'B+', semester: 2 },
  ];
  for (const t of transcript) {
    insertTranscript.run(studentId, t.course_id, t.status, t.nilai, t.semester);
  }

  const insertPengajuan = db.prepare(`
    INSERT INTO pengajuan (student_id, jenis, status, tanggal) VALUES (?, ?, ?, ?)
  `);
  insertPengajuan.run(studentId, 'Surat Keterangan Aktif Kuliah', 'Selesai', '2026-07-14');
  insertPengajuan.run(studentId, 'Perbaikan Nilai - Struktur Data', 'Ditolak', '2026-02-02');
}

module.exports = { db, seed };
