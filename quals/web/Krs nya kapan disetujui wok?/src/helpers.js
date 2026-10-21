'use strict';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('./config');
const { db } = require('./db');

const COOKIE_NAME = 'siakad_session';

function signSession(student) {
  return jwt.sign({ sid: student.id, nim: student.nim }, config.JWT_SECRET, { expiresIn: '8h' });
}

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false, 
    maxAge: 8 * 60 * 60 * 1000,
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME);
}

function loadSession(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (token) {
    try {
      const payload = jwt.verify(token, config.JWT_SECRET);
      const student = db.prepare('SELECT * FROM students WHERE id = ?').get(payload.sid);
      if (student) {
        req.student = student;
        res.locals.student = student;
      }
    } catch (err) {
    }
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.student) return res.redirect('/login');
  next();
}

function requireAuthApi(req, res, next) {
  if (!req.student) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

function getCourse(courseId) {
  return db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
}

function isEnrolled(studentId, courseId) {
  const row = db
    .prepare('SELECT 1 FROM krs_enrollments WHERE student_id = ? AND course_id = ?')
    .get(studentId, courseId);
  return !!row;
}

function checkEligibility(studentId, course) {
  if (!course.prasyarat_course_id) return { eligible: true };
  const passed = db
    .prepare(`SELECT 1 FROM transcript WHERE student_id = ? AND course_id = ? AND status = 'LULUS'`)
    .get(studentId, course.prasyarat_course_id);
  if (passed) return { eligible: true };
  return { eligible: false, reason: 'Prerequisite not fulfilled' };
}

function generateValidationId() {
  return 'KRS-' + crypto.randomBytes(3).toString('hex');
}

function getPrasyaratNama(course) {
  if (!course.prasyarat_course_id) return null;
  const p = getCourse(course.prasyarat_course_id);
  return p ? p.nama : null;
}

module.exports = {
  signSession,
  setSessionCookie,
  clearSessionCookie,
  loadSession,
  requireAuth,
  requireAuthApi,
  getCourse,
  isEnrolled,
  checkEligibility,
  generateValidationId,
  getPrasyaratNama,
};
