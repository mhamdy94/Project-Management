import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { validateProjectFields } from '../middleware/validate.js';

const router = express.Router();

function formatProject(row, db) {
  const members = db.prepare('SELECT member_id FROM project_members WHERE project_id = ?').all(row.id);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    budget: row.budget,
    progress: row.progress,
    color: row.color,
    createdAt: row.created_at,
    teamMemberIds: members.map((m) => m.member_id),
  };
}

// GET /api/projects
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
  res.json(rows.map((r) => formatProject(r, db)));
});

// GET /api/projects/:id
router.get('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Project not found' });
  res.json(formatProject(row, db));
});

// POST /api/projects
router.post('/', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const { id, name, description, status, startDate, endDate, budget, progress, color, teamMemberIds } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const vErr = validateProjectFields({ status, budget, progress });
  if (vErr) return res.status(400).json({ error: vErr });

  const db = getDb();
  const projectId = id || `proj-${uuidv4().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    'INSERT INTO projects (id, name, description, status, start_date, end_date, budget, progress, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(projectId, name, description || '', status || 'planning', startDate || '', endDate || '', budget || 0, progress || 0, color || '#3b82f6', createdAt);

  if (teamMemberIds && teamMemberIds.length > 0) {
    const insertPM = db.prepare('INSERT INTO project_members (project_id, member_id) VALUES (?, ?)');
    const insertAll = db.transaction(() => {
      for (const mid of teamMemberIds) insertPM.run(projectId, mid);
    });
    insertAll();
  }

  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  res.status(201).json(formatProject(row, db));
});

// PUT /api/projects/:id
router.put('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  const { name, description, status, startDate, endDate, budget, progress, color, teamMemberIds } = req.body;

  const vErr = validateProjectFields({ status, budget, progress });
  if (vErr) return res.status(400).json({ error: vErr });

  db.prepare(
    'UPDATE projects SET name = ?, description = ?, status = ?, start_date = ?, end_date = ?, budget = ?, progress = ?, color = ? WHERE id = ?'
  ).run(
    name ?? existing.name,
    description ?? existing.description,
    status ?? existing.status,
    startDate ?? existing.start_date,
    endDate ?? existing.end_date,
    budget ?? existing.budget,
    progress ?? existing.progress,
    color ?? existing.color,
    req.params.id
  );

  if (teamMemberIds !== undefined) {
    db.prepare('DELETE FROM project_members WHERE project_id = ?').run(req.params.id);
    if (teamMemberIds.length > 0) {
      const insertPM = db.prepare('INSERT INTO project_members (project_id, member_id) VALUES (?, ?)');
      const insertAll = db.transaction(() => {
        for (const mid of teamMemberIds) insertPM.run(req.params.id, mid);
      });
      insertAll();
    }
  }

  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  res.json(formatProject(row, db));
});

// DELETE /api/projects/:id
router.delete('/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
