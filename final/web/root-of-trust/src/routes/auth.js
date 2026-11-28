'use strict';
/**
 * Authentication + user profile routes
 *   POST /api/auth/login
 *   POST /api/auth/logout
 *   GET  /api/user/profile
 */
const express = require('express');
const database = require('../database');
const { ok, fail, requireAuth, startSession, endSession, rateLimit } = require('../middleware');

const authRouter = express.Router();
const userRouter = express.Router();

authRouter.post('/login', rateLimit({ windowMs: 60e3, max: 20 }), (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return fail(res, 400, 'INVALID_REQUEST', 'username and password are required');
  }
  const db = database.get();
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim().toLowerCase());
  if (!user || !database.verifyPassword(password, user.password_hash)) {
    return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid operator credentials');
  }
  if (req.user) endSession(req, res); // rotate any previous session/workspace
  const { workspaceId } = startSession(res, user.id, req.secure);
  database.logActivity(workspaceId, 'info', 'AUTH', `${user.username} signed in`);
  return ok(res, {
    user: { username: user.username, displayName: user.display_name, role: user.role, clearance: user.clearance },
    workspace: workspaceId,
  });
});

authRouter.post('/logout', (req, res) => {
  endSession(req, res);
  return ok(res, { loggedOut: true });
});

userRouter.get('/profile', requireAuth, (req, res) => {
  const db = database.get();
  const ws = db.prepare('SELECT id, created_at FROM workspaces WHERE id = ?').get(req.session.workspaceId);
  const owned = db.prepare('SELECT code FROM plots WHERE workspace_id = ? AND owner_username = ? ORDER BY code')
    .all(req.session.workspaceId, req.user.username).map((r) => r.code);
  const custody = db.prepare('SELECT code FROM plots WHERE workspace_id = ? AND custodian_username = ? ORDER BY code')
    .all(req.session.workspaceId, req.user.username).map((r) => r.code);

  return ok(res, {
    ...req.user,
    permissions: {
      telemetryWrite: owned,
      harvestCustody: custody,
      referenceCalibration: ['agronomist', 'administrator'].includes(req.user.role),
    },
    workspace: { id: ws.id, provisionedAt: new Date(ws.created_at).toISOString() },
  });
});

module.exports = { authRouter, userRouter };
