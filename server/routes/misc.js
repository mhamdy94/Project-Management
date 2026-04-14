import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = express.Router();

function formatActivity(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    type: row.type,
    message: row.message,
    timestamp: row.timestamp,
    userId: row.user_id,
  };
}

function formatNote(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    content: row.content,
    createdAt: row.created_at,
    authorName: row.author_name,
  };
}

// GET /api/activities?projectId=xxx
router.get('/activities', authMiddleware, (req, res) => {
  const db = getDb();
  const { projectId } = req.query;
  let rows;
  if (projectId) {
    rows = db.prepare('SELECT * FROM activity_logs WHERE project_id = ? ORDER BY timestamp DESC').all(projectId);
  } else {
    rows = db.prepare('SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 100').all();
  }
  res.json(rows.map(formatActivity));
});

// POST /api/activities
router.post('/activities', authMiddleware, (req, res) => {
  const { projectId, type, message } = req.body;
  if (!projectId || !type || !message) {
    return res.status(400).json({ error: 'projectId, type, and message are required' });
  }

  const db = getDb();
  const id = `act-${uuidv4().slice(0, 8)}`;
  const timestamp = new Date().toISOString();

  db.prepare(
    'INSERT INTO activity_logs (id, project_id, type, message, timestamp, user_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, projectId, type, message, timestamp, req.user.id);

  const row = db.prepare('SELECT * FROM activity_logs WHERE id = ?').get(id);
  res.status(201).json(formatActivity(row));
});

// GET /api/notes?projectId=xxx
router.get('/notes', authMiddleware, (req, res) => {
  const db = getDb();
  const { projectId } = req.query;
  let rows;
  if (projectId) {
    rows = db.prepare('SELECT * FROM project_notes WHERE project_id = ? ORDER BY created_at DESC').all(projectId);
  } else {
    rows = db.prepare('SELECT * FROM project_notes ORDER BY created_at DESC LIMIT 100').all();
  }
  res.json(rows.map(formatNote));
});

// POST /api/notes
router.post('/notes', authMiddleware, (req, res) => {
  const { projectId, content, authorName } = req.body;
  if (!projectId || !content || !authorName) {
    return res.status(400).json({ error: 'projectId, content, and authorName are required' });
  }

  const db = getDb();
  const id = `note-${uuidv4().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    'INSERT INTO project_notes (id, project_id, content, created_at, author_name) VALUES (?, ?, ?, ?, ?)'
  ).run(id, projectId, content, createdAt, authorName);

  const row = db.prepare('SELECT * FROM project_notes WHERE id = ?').get(id);
  res.status(201).json(formatNote(row));
});

// DELETE /api/notes/:id
router.delete('/notes/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM project_notes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET /api/dashboard/stats
router.get('/dashboard/stats', authMiddleware, (req, res) => {
  const db = getDb();

  const projects = db.prepare('SELECT * FROM projects').all();
  const tasks = db.prepare('SELECT * FROM tasks').all();
  const members = db.prepare('SELECT * FROM team_members').all();

  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status === 'active').length;
  const totalTasks = tasks.length;
  const activeTasks = tasks.filter((t) => t.status !== 'done').length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const overdueTasks = tasks.filter((t) => t.status !== 'done' && new Date(t.due_date) < new Date()).length;
  const totalHoursLogged = tasks.reduce((s, t) => s + t.logged_hours, 0);
  const totalHoursEstimated = tasks.reduce((s, t) => s + t.estimated_hours, 0);

  // Task status distribution
  const tasksByStatus = {
    todo: tasks.filter((t) => t.status === 'todo').length,
    'in-progress': tasks.filter((t) => t.status === 'in-progress').length,
    'in-review': tasks.filter((t) => t.status === 'in-review').length,
    done: tasks.filter((t) => t.status === 'done').length,
  };

  // Priority distribution
  const tasksByPriority = {
    low: tasks.filter((t) => t.priority === 'low').length,
    medium: tasks.filter((t) => t.priority === 'medium').length,
    high: tasks.filter((t) => t.priority === 'high').length,
    critical: tasks.filter((t) => t.priority === 'critical').length,
  };

  // Tasks per project
  const tasksPerProject = projects.map((p) => {
    const pTasks = tasks.filter((t) => t.project_id === p.id);
    return {
      projectName: p.name,
      projectColor: p.color,
      total: pTasks.length,
      completed: pTasks.filter((t) => t.status === 'done').length,
      inProgress: pTasks.filter((t) => t.status === 'in-progress').length,
      todo: pTasks.filter((t) => t.status === 'todo').length,
    };
  });

  // Budget overview per project
  const budgetOverview = projects.map((p) => ({
    projectName: p.name,
    projectColor: p.color,
    budget: p.budget,
    progress: p.progress,
  }));

  // Hours per project
  const hoursPerProject = projects.map((p) => {
    const pTasks = tasks.filter((t) => t.project_id === p.id);
    return {
      projectName: p.name,
      projectColor: p.color,
      estimated: pTasks.reduce((s, t) => s + t.estimated_hours, 0),
      logged: pTasks.reduce((s, t) => s + t.logged_hours, 0),
    };
  });

  // Tasks per member
  const tasksPerMember = members.map((m) => {
    const mTasks = tasks.filter((t) => t.assignee_id === m.id);
    return {
      memberName: m.name,
      total: mTasks.length,
      completed: mTasks.filter((t) => t.status === 'done').length,
      active: mTasks.filter((t) => t.status !== 'done').length,
    };
  });

  // Utilization per member
  const utilizationData = members.map((m) => {
    const mTasks = tasks.filter((t) => t.assignee_id === m.id);
    const allocatedHours = mTasks.reduce((s, t) => s + t.estimated_hours, 0);
    const loggedHours = mTasks.reduce((s, t) => s + t.logged_hours, 0);
    const maxHours = m.max_hours_per_week * 4;
    const availableHours = Math.max(0, maxHours - allocatedHours);
    const utilizationPercent = maxHours > 0 ? Math.min(100, Math.round((allocatedHours / maxHours) * 100)) : 0;
    return {
      memberId: m.id,
      memberName: m.name,
      allocatedHours,
      loggedHours,
      availableHours,
      maxHours,
      utilizationPercent,
    };
  });

  // Project status distribution
  const projectsByStatus = {
    planning: projects.filter((p) => p.status === 'planning').length,
    active: projects.filter((p) => p.status === 'active').length,
    'on-hold': projects.filter((p) => p.status === 'on-hold').length,
    completed: projects.filter((p) => p.status === 'completed').length,
  };

  res.json({
    totalProjects,
    activeProjects,
    totalTasks,
    activeTasks,
    completedTasks,
    overdueTasks,
    totalHoursLogged,
    totalHoursEstimated,
    teamSize: members.length,
    tasksByStatus,
    tasksByPriority,
    tasksPerProject,
    budgetOverview,
    hoursPerProject,
    tasksPerMember,
    utilizationData,
    projectsByStatus,
  });
});

export default router;
