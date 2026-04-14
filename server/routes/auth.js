import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { JWT_SECRET, authMiddleware } from '../middleware/auth.js';
import { validateUserFields } from '../middleware/validate.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)').get(username);

  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  if (!bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  if (!user.is_active) {
    return res.status(403).json({ error: 'This account has been deactivated' });
  }

  // Update last login
  db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(new Date().toISOString(), user.id);

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  const { password: _, ...safeUser } = user;
  safeUser.isActive = !!safeUser.is_active;
  safeUser.createdAt = safeUser.created_at;
  safeUser.lastLogin = new Date().toISOString();

  res.json({ token, user: safeUser });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { password: _, ...safeUser } = user;
  safeUser.isActive = !!safeUser.is_active;
  safeUser.createdAt = safeUser.created_at;
  safeUser.lastLogin = safeUser.last_login;
  res.json(safeUser);
});

// GET /api/auth/users
router.get('/users', authMiddleware, (req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT * FROM users').all().map((u) => {
    const { password: _, ...safe } = u;
    safe.isActive = !!safe.is_active;
    safe.createdAt = safe.created_at;
    safe.lastLogin = safe.last_login;
    return safe;
  });
  res.json(users);
});

// POST /api/auth/users
router.post('/users', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });

  const { username, password, name, email, role, avatar } = req.body;
  if (!username || !password || !name || !email) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?)').get(username);
  if (existing) return res.status(409).json({ error: 'Username already exists' });

  const id = `user-${uuidv4().slice(0, 8)}`;
  const hashed = bcrypt.hashSync(password, 10);

  const vErr = validateUserFields({ email, role });
  if (vErr) return res.status(400).json({ error: vErr });

  db.prepare(
    'INSERT INTO users (id, username, password, name, email, role, avatar, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)'
  ).run(id, username, hashed, name, email, role || 'member', avatar || '', new Date().toISOString());

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const { password: _, ...safeUser } = user;
  safeUser.isActive = !!safeUser.is_active;
  safeUser.createdAt = safeUser.created_at;
  res.status(201).json(safeUser);
});

// PUT /api/auth/users/:id
router.put('/users/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Only admin can edit other users, or user can edit themselves
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const { name, email, avatar, role, password } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (email !== undefined) updates.email = email;
  if (avatar !== undefined) updates.avatar = avatar;
  if (role !== undefined && req.user.role === 'admin') updates.role = role;
  if (password !== undefined) updates.password = bcrypt.hashSync(password, 10);

  const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
  if (setClauses) {
    db.prepare(`UPDATE users SET ${setClauses} WHERE id = ?`).run(...Object.values(updates), req.params.id);
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  const { password: _, ...safe } = updated;
  safe.isActive = !!safe.is_active;
  safe.createdAt = safe.created_at;
  safe.lastLogin = safe.last_login;
  res.json(safe);
});

// DELETE /api/auth/users/:id
router.delete('/users/:id', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  if (req.user.id === req.params.id) return res.status(400).json({ error: 'Cannot delete yourself' });

  const db = getDb();
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// PUT /api/auth/users/:id/toggle-active
router.put('/users/:id/toggle-active', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  if (req.user.id === req.params.id) return res.status(400).json({ error: 'Cannot deactivate yourself' });

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(user.is_active ? 0 : 1, req.params.id);
  res.json({ success: true, isActive: !user.is_active });
});

// POST /api/auth/change-password
router.post('/change-password', authMiddleware, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(oldPassword, user.password)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.user.id);
  res.json({ success: true });
});

export default router;
