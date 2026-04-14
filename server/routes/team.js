import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { validateTeamMemberFields } from '../middleware/validate.js';

const router = express.Router();

function formatMember(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    department: row.department,
    avatar: row.avatar,
    maxHoursPerWeek: row.max_hours_per_week,
  };
}

// GET /api/team
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM team_members ORDER BY name').all();
  res.json(rows.map(formatMember));
});

// GET /api/team/:id
router.get('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM team_members WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Member not found' });
  res.json(formatMember(row));
});

// POST /api/team
router.post('/', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const { id, name, email, role, department, avatar, maxHoursPerWeek } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });

  const vErr = validateTeamMemberFields({ email, maxHoursPerWeek });
  if (vErr) return res.status(400).json({ error: vErr });

  const db = getDb();
  const memberId = id || `tm-${uuidv4().slice(0, 8)}`;

  db.prepare(
    'INSERT INTO team_members (id, name, email, role, department, avatar, max_hours_per_week) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(memberId, name, email, role || '', department || '', avatar || '', maxHoursPerWeek || 40);

  const row = db.prepare('SELECT * FROM team_members WHERE id = ?').get(memberId);
  res.status(201).json(formatMember(row));
});

// PUT /api/team/:id
router.put('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM team_members WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Member not found' });

  const { name, email, role, department, avatar, maxHoursPerWeek } = req.body;

  const vErr = validateTeamMemberFields({ email, maxHoursPerWeek });
  if (vErr) return res.status(400).json({ error: vErr });

  db.prepare(
    'UPDATE team_members SET name = ?, email = ?, role = ?, department = ?, avatar = ?, max_hours_per_week = ? WHERE id = ?'
  ).run(
    name ?? existing.name,
    email ?? existing.email,
    role ?? existing.role,
    department ?? existing.department,
    avatar ?? existing.avatar,
    maxHoursPerWeek ?? existing.max_hours_per_week,
    req.params.id
  );

  const row = db.prepare('SELECT * FROM team_members WHERE id = ?').get(req.params.id);
  res.json(formatMember(row));
});

// DELETE /api/team/:id
router.delete('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM project_members WHERE member_id = ?').run(req.params.id);
  db.prepare('UPDATE tasks SET assignee_id = NULL WHERE assignee_id = ?').run(req.params.id);
  db.prepare('DELETE FROM team_members WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
