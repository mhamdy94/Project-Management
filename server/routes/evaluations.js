import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { validateEvaluationFields } from '../middleware/validate.js';

const router = express.Router();

function formatEvaluation(row) {
  return {
    id: row.id,
    memberId: row.member_id,
    evaluatorName: row.evaluator_name,
    period: row.period,
    quality: row.quality,
    timeliness: row.timeliness,
    collaboration: row.collaboration,
    communication: row.communication,
    initiative: row.initiative,
    overallRating: row.overall_rating,
    strengths: row.strengths,
    improvements: row.improvements,
    comments: row.comments,
    createdAt: row.created_at,
  };
}

// GET /api/evaluations
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM evaluations ORDER BY created_at DESC').all();
  res.json(rows.map(formatEvaluation));
});

// GET /api/evaluations/member/:memberId
router.get('/member/:memberId', authMiddleware, (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM evaluations WHERE member_id = ? ORDER BY created_at DESC').all(req.params.memberId);
  res.json(rows.map(formatEvaluation));
});

// GET /api/evaluations/summary
router.get('/summary', authMiddleware, (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT 
      member_id,
      COUNT(*) as evaluation_count,
      ROUND(AVG(overall_rating), 1) as avg_rating,
      ROUND(AVG(quality), 1) as avg_quality,
      ROUND(AVG(timeliness), 1) as avg_timeliness,
      ROUND(AVG(collaboration), 1) as avg_collaboration,
      ROUND(AVG(communication), 1) as avg_communication,
      ROUND(AVG(initiative), 1) as avg_initiative,
      MAX(created_at) as last_evaluation
    FROM evaluations
    GROUP BY member_id
  `).all();

  const summary = rows.map((r) => ({
    memberId: r.member_id,
    evaluationCount: r.evaluation_count,
    avgRating: r.avg_rating,
    avgQuality: r.avg_quality,
    avgTimeliness: r.avg_timeliness,
    avgCollaboration: r.avg_collaboration,
    avgCommunication: r.avg_communication,
    avgInitiative: r.avg_initiative,
    lastEvaluation: r.last_evaluation,
  }));

  res.json(summary);
});

// POST /api/evaluations
router.post('/', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const { memberId, evaluatorName, period, quality, timeliness, collaboration, communication, initiative, strengths, improvements, comments } = req.body;

  if (!memberId || !evaluatorName || !period) {
    return res.status(400).json({ error: 'memberId, evaluatorName, and period are required' });
  }

  const q = quality || 3;
  const t = timeliness || 3;
  const col = collaboration || 3;
  const com = communication || 3;
  const ini = initiative || 3;

  const vErr = validateEvaluationFields({ quality: q, timeliness: t, collaboration: col, communication: com, initiative: ini });
  if (vErr) return res.status(400).json({ error: vErr });

  const overallRating = parseFloat(((q + t + col + com + ini) / 5).toFixed(1));

  const db = getDb();
  const id = `eval-${uuidv4().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    'INSERT INTO evaluations (id, member_id, evaluator_name, period, quality, timeliness, collaboration, communication, initiative, overall_rating, strengths, improvements, comments, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, memberId, evaluatorName, period, q, t, col, com, ini, overallRating, strengths || '', improvements || '', comments || '', createdAt);

  const row = db.prepare('SELECT * FROM evaluations WHERE id = ?').get(id);
  res.status(201).json(formatEvaluation(row));
});

// DELETE /api/evaluations/:id
router.delete('/:id', authMiddleware, requireRole('admin', 'manager'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM evaluations WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
