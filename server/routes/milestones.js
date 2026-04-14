import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = express.Router();

function formatMilestone(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    dueDate: row.due_date,
    completed: !!row.completed,
    completedAt: row.completed_at,
    order: row.order,
    createdAt: row.created_at,
  };
}

// GET /api/milestones?projectId=xxx
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const { projectId } = req.query;
  let rows;
  if (projectId) {
    rows = db.prepare('SELECT * FROM milestones WHERE project_id = ? ORDER BY "order" ASC').all(projectId);
  } else {
    rows = db.prepare('SELECT * FROM milestones ORDER BY "order" ASC').all();
  }
  res.json(rows.map(formatMilestone));
});

// GET /api/milestones/:id
router.get('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM milestones WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Milestone not found' });
  res.json(formatMilestone(row));
});

// POST /api/milestones
router.post('/', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const { projectId, title, description, dueDate, completed, order } = req.body;
  if (!projectId || !title) {
    return res.status(400).json({ error: 'projectId and title are required' });
  }

  const db = getDb();

  // Verify project exists
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) return res.status(400).json({ error: 'Project not found' });

  const id = `ms-${uuidv4().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    'INSERT INTO milestones (id, project_id, title, description, due_date, completed, completed_at, "order", created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, projectId, title, description || '', dueDate || '', completed ? 1 : 0, completed ? new Date().toISOString() : null, order || 0, createdAt);

  const row = db.prepare('SELECT * FROM milestones WHERE id = ?').get(id);
  res.status(201).json(formatMilestone(row));
});

// PUT /api/milestones/:id
router.put('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM milestones WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Milestone not found' });

  const { title, description, dueDate, completed, completedAt, order } = req.body;

  db.prepare(
    'UPDATE milestones SET title = ?, description = ?, due_date = ?, completed = ?, completed_at = ?, "order" = ? WHERE id = ?'
  ).run(
    title ?? existing.title,
    description ?? existing.description,
    dueDate ?? existing.due_date,
    completed !== undefined ? (completed ? 1 : 0) : existing.completed,
    completedAt !== undefined ? completedAt : existing.completed_at,
    order ?? existing.order,
    req.params.id
  );

  const row = db.prepare('SELECT * FROM milestones WHERE id = ?').get(req.params.id);
  res.json(formatMilestone(row));
});

// PUT /api/milestones/:id/toggle
router.put('/:id/toggle', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM milestones WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Milestone not found' });

  const newCompleted = existing.completed ? 0 : 1;
  const completedAt = newCompleted ? new Date().toISOString() : null;

  db.prepare('UPDATE milestones SET completed = ?, completed_at = ? WHERE id = ?')
    .run(newCompleted, completedAt, req.params.id);

  // Recalculate project progress based on milestone completion ratio
  const projectMilestones = db.prepare('SELECT completed FROM milestones WHERE project_id = ?').all(existing.project_id);
  const completedCount = projectMilestones.filter((m) => m.completed).length;
  // Account for the toggle we just did (the query above already has the updated value)
  const newProgress = projectMilestones.length > 0
    ? Math.round((completedCount / projectMilestones.length) * 100)
    : 0;
  db.prepare('UPDATE projects SET progress = ? WHERE id = ?').run(newProgress, existing.project_id);

  const row = db.prepare('SELECT * FROM milestones WHERE id = ?').get(req.params.id);
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(existing.project_id);

  res.json({
    milestone: formatMilestone(row),
    projectProgress: project ? project.progress : newProgress,
  });
});

// DELETE /api/milestones/:id
router.delete('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM milestones WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
