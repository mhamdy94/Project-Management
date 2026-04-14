import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { validateTaskFields } from '../middleware/validate.js';

const router = express.Router();

function formatTask(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    projectId: row.project_id,
    assigneeId: row.assignee_id,
    status: row.status,
    priority: row.priority,
    estimatedHours: row.estimated_hours,
    loggedHours: row.logged_hours,
    dueDate: row.due_date,
    createdAt: row.created_at,
    tags: JSON.parse(row.tags || '[]'),
  };
}

// GET /api/tasks
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all();
  res.json(rows.map(formatTask));
});

// GET /api/tasks/:id
router.get('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Task not found' });
  res.json(formatTask(row));
});

// POST /api/tasks
router.post('/', authMiddleware, requireRole('admin', 'manager', 'member'), (req, res) => {
  const { id, title, description, projectId, assigneeId, status, priority, estimatedHours, loggedHours, dueDate, tags } = req.body;
  if (!title || !projectId) return res.status(400).json({ error: 'Title and projectId are required' });

  const vErr = validateTaskFields({ status, priority, estimatedHours, loggedHours });
  if (vErr) return res.status(400).json({ error: vErr });

  const db = getDb();
  const taskId = id || `task-${uuidv4().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    'INSERT INTO tasks (id, title, description, project_id, assignee_id, status, priority, estimated_hours, logged_hours, due_date, created_at, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    taskId, title, description || '', projectId, assigneeId || null,
    status || 'todo', priority || 'medium', estimatedHours || 0, loggedHours || 0,
    dueDate || '', createdAt, JSON.stringify(tags || [])
  );

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  res.status(201).json(formatTask(row));
});

// PUT /api/tasks/:id
router.put('/:id', authMiddleware, requireRole('admin', 'manager', 'member'), (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Task not found' });

  const { title, description, projectId, assigneeId, status, priority, estimatedHours, loggedHours, dueDate, tags } = req.body;

  const vErr = validateTaskFields({ status, priority, estimatedHours, loggedHours });
  if (vErr) return res.status(400).json({ error: vErr });

  db.prepare(
    'UPDATE tasks SET title = ?, description = ?, project_id = ?, assignee_id = ?, status = ?, priority = ?, estimated_hours = ?, logged_hours = ?, due_date = ?, tags = ? WHERE id = ?'
  ).run(
    title ?? existing.title,
    description ?? existing.description,
    projectId ?? existing.project_id,
    assigneeId !== undefined ? assigneeId : existing.assignee_id,
    status ?? existing.status,
    priority ?? existing.priority,
    estimatedHours ?? existing.estimated_hours,
    loggedHours ?? existing.logged_hours,
    dueDate ?? existing.due_date,
    JSON.stringify(tags ?? JSON.parse(existing.tags || '[]')),
    req.params.id
  );

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json(formatTask(row));
});

// DELETE /api/tasks/:id
router.delete('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
