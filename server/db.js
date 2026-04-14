import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'ptm.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
    seedIfEmpty();
  }
  return db;
}

function initSchema() {
  const d = db;

  d.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      avatar TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login TEXT
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT,
      department TEXT,
      avatar TEXT,
      max_hours_per_week INTEGER NOT NULL DEFAULT 40
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'planning',
      start_date TEXT,
      end_date TEXT,
      budget REAL DEFAULT 0,
      progress INTEGER DEFAULT 0,
      color TEXT DEFAULT '#3b82f6',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_members (
      project_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      PRIMARY KEY (project_id, member_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES team_members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      project_id TEXT NOT NULL,
      assignee_id TEXT,
      status TEXT NOT NULL DEFAULT 'todo',
      priority TEXT NOT NULL DEFAULT 'medium',
      estimated_hours REAL DEFAULT 0,
      logged_hours REAL DEFAULT 0,
      due_date TEXT,
      created_at TEXT NOT NULL,
      tags TEXT DEFAULT '[]',
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (assignee_id) REFERENCES team_members(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      user_id TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_notes (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      author_name TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS evaluations (
      id TEXT PRIMARY KEY,
      member_id TEXT NOT NULL,
      evaluator_name TEXT NOT NULL,
      period TEXT NOT NULL,
      quality INTEGER NOT NULL DEFAULT 3,
      timeliness INTEGER NOT NULL DEFAULT 3,
      collaboration INTEGER NOT NULL DEFAULT 3,
      communication INTEGER NOT NULL DEFAULT 3,
      initiative INTEGER NOT NULL DEFAULT 3,
      overall_rating REAL NOT NULL DEFAULT 3,
      strengths TEXT,
      improvements TEXT,
      comments TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (member_id) REFERENCES team_members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      due_date TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      "order" INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
  `);
}

function seedIfEmpty() {
  const d = db;
  const userCount = d.prepare('SELECT COUNT(*) as count FROM users').get();
  if (userCount.count > 0) return;

  const hash = (pw) => bcrypt.hashSync(pw, 10);

  // Seed users
  const insertUser = d.prepare(
    'INSERT INTO users (id, username, password, name, email, role, avatar, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const users = [
    ['user-1', 'admin', hash('admin123'), 'Mohamed Fayed', 'admin@ptm.com', 'admin', 'MF', 1, '2025-01-01T00:00:00.000Z'],
    ['user-2', 'manager', hash('manager123'), 'Ahmed Hassan', 'ahmed.hassan@company.com', 'manager', 'AH', 1, '2025-01-15T00:00:00.000Z'],
    ['user-3', 'sara', hash('sara123'), 'Sara Mohamed', 'sara.mohamed@company.com', 'member', 'SM', 1, '2025-02-01T00:00:00.000Z'],
    ['user-4', 'viewer', hash('viewer123'), 'Omar Ali', 'omar.ali@company.com', 'viewer', 'OA', 1, '2025-02-15T00:00:00.000Z'],
  ];
  const insertUsers = d.transaction(() => {
    for (const u of users) insertUser.run(...u);
  });
  insertUsers();

  // Seed team members
  const insertMember = d.prepare(
    'INSERT INTO team_members (id, name, email, role, department, avatar, max_hours_per_week) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const members = [
    ['tm-1', 'Ahmed Hassan', 'ahmed.hassan@company.com', 'Senior Developer', 'Engineering', 'AH', 40],
    ['tm-2', 'Sara Mohamed', 'sara.mohamed@company.com', 'UI/UX Designer', 'Design', 'SM', 40],
    ['tm-3', 'Omar Ali', 'omar.ali@company.com', 'Full Stack Developer', 'Engineering', 'OA', 40],
    ['tm-4', 'Fatima Khalil', 'fatima.khalil@company.com', 'QA Engineer', 'Quality Assurance', 'FK', 40],
    ['tm-5', 'Youssef Ibrahim', 'youssef.ibrahim@company.com', 'DevOps Engineer', 'Engineering', 'YI', 40],
    ['tm-6', 'Nour El-Din', 'nour.eldin@company.com', 'Business Analyst', 'Product', 'NE', 40],
    ['tm-7', 'Layla Mansour', 'layla.mansour@company.com', 'Frontend Developer', 'Engineering', 'LM', 35],
    ['tm-8', 'Khaled Mostafa', 'khaled.mostafa@company.com', 'Project Manager', 'Management', 'KM', 40],
  ];
  const insertMembers = d.transaction(() => {
    for (const m of members) insertMember.run(...m);
  });
  insertMembers();

  // Seed projects
  const insertProject = d.prepare(
    'INSERT INTO projects (id, name, description, status, start_date, end_date, budget, progress, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const projects = [
    ['proj-1', 'E-Commerce Platform', 'Build a complete e-commerce platform with payment integration, product management, and order tracking.', 'active', '2026-01-15', '2026-06-30', 150000, 45, '#3b82f6', '2026-01-10'],
    ['proj-2', 'Mobile Banking App', 'Develop a secure mobile banking application with biometric authentication and transaction management.', 'active', '2026-02-01', '2026-08-31', 200000, 25, '#8b5cf6', '2026-01-25'],
    ['proj-3', 'HR Management System', 'Internal HR system for employee management, leave tracking, and performance reviews.', 'planning', '2026-03-15', '2026-09-30', 80000, 10, '#10b981', '2026-02-20'],
    ['proj-4', 'Data Analytics Dashboard', 'Real-time analytics dashboard with interactive charts, reports, and data export features.', 'active', '2026-01-20', '2026-05-15', 60000, 65, '#f59e0b', '2026-01-15'],
    ['proj-5', 'Cloud Migration', 'Migrate legacy infrastructure to AWS cloud with zero downtime and improved scalability.', 'on-hold', '2026-02-10', '2026-07-30', 120000, 15, '#ef4444', '2026-02-05'],
  ];
  const insertProjects = d.transaction(() => {
    for (const p of projects) insertProject.run(...p);
  });
  insertProjects();

  // Seed project members
  const insertPM = d.prepare('INSERT INTO project_members (project_id, member_id) VALUES (?, ?)');
  const pmLinks = [
    ['proj-1', 'tm-1'], ['proj-1', 'tm-2'], ['proj-1', 'tm-3'], ['proj-1', 'tm-4'], ['proj-1', 'tm-8'],
    ['proj-2', 'tm-1'], ['proj-2', 'tm-2'], ['proj-2', 'tm-5'], ['proj-2', 'tm-6'],
    ['proj-3', 'tm-3'], ['proj-3', 'tm-7'], ['proj-3', 'tm-6'], ['proj-3', 'tm-8'],
    ['proj-4', 'tm-3'], ['proj-4', 'tm-7'], ['proj-4', 'tm-4'],
    ['proj-5', 'tm-5'], ['proj-5', 'tm-1'],
  ];
  const insertPMs = d.transaction(() => {
    for (const pm of pmLinks) insertPM.run(...pm);
  });
  insertPMs();

  // Seed tasks
  const insertTask = d.prepare(
    'INSERT INTO tasks (id, title, description, project_id, assignee_id, status, priority, estimated_hours, logged_hours, due_date, created_at, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const tasks = [
    ['task-1', 'Design product catalog UI', 'Create wireframes and high-fidelity mockups for the product catalog page.', 'proj-1', 'tm-2', 'done', 'high', 24, 22, '2026-02-15', '2026-01-16', '["design","ui"]'],
    ['task-2', 'Implement payment gateway', 'Integrate Stripe payment gateway with complete checkout flow.', 'proj-1', 'tm-1', 'in-progress', 'critical', 40, 28, '2026-03-15', '2026-01-20', '["backend","payment"]'],
    ['task-3', 'Build shopping cart', 'Implement shopping cart with add/remove items, quantity updates, and price calculations.', 'proj-1', 'tm-3', 'in-progress', 'high', 32, 20, '2026-03-10', '2026-01-22', '["frontend","feature"]'],
    ['task-4', 'Write E2E tests for checkout', 'Create comprehensive end-to-end tests for the entire checkout workflow.', 'proj-1', 'tm-4', 'todo', 'medium', 16, 0, '2026-03-25', '2026-02-01', '["testing","qa"]'],
    ['task-5', 'Setup CI/CD pipeline', 'Configure GitHub Actions for automated testing and deployment.', 'proj-1', 'tm-5', 'done', 'high', 12, 10, '2026-02-10', '2026-01-16', '["devops"]'],
    ['task-6', 'Design authentication flow', 'Create UX flow for biometric and PIN authentication.', 'proj-2', 'tm-2', 'in-progress', 'critical', 20, 14, '2026-03-01', '2026-02-02', '["design","security"]'],
    ['task-7', 'Implement transaction API', 'Build RESTful API for transaction processing with proper validation.', 'proj-2', 'tm-1', 'todo', 'high', 48, 0, '2026-04-15', '2026-02-05', '["backend","api"]'],
    ['task-8', 'Setup cloud infrastructure', 'Provision AWS resources for the banking application.', 'proj-2', 'tm-5', 'in-progress', 'high', 30, 18, '2026-03-20', '2026-02-05', '["devops","cloud"]'],
    ['task-9', 'Requirements gathering', 'Document detailed functional and non-functional requirements.', 'proj-2', 'tm-6', 'done', 'high', 20, 22, '2026-02-20', '2026-02-01', '["analysis"]'],
    ['task-10', 'Define database schema', 'Design the database schema for employee, leave, and performance data.', 'proj-3', 'tm-3', 'in-progress', 'high', 16, 8, '2026-03-25', '2026-03-01', '["backend","database"]'],
    ['task-11', 'Create UI prototypes', 'Build interactive prototypes for the HR portal interface.', 'proj-3', 'tm-7', 'todo', 'medium', 24, 0, '2026-04-05', '2026-03-01', '["design","prototype"]'],
    ['task-12', 'Business process mapping', 'Map existing HR processes to identify automation opportunities.', 'proj-3', 'tm-6', 'in-progress', 'medium', 20, 12, '2026-03-30', '2026-02-25', '["analysis","process"]'],
    ['task-13', 'Build chart components', 'Create reusable chart components using D3.js for real-time data visualization.', 'proj-4', 'tm-7', 'in-progress', 'high', 36, 28, '2026-03-15', '2026-01-22', '["frontend","charts"]'],
    ['task-14', 'Implement data pipeline', 'Build ETL pipeline for aggregating data from multiple data sources.', 'proj-4', 'tm-3', 'done', 'critical', 40, 38, '2026-02-28', '2026-01-20', '["backend","data"]'],
    ['task-15', 'Integration testing', 'Test data pipeline integration with visualization components.', 'proj-4', 'tm-4', 'in-progress', 'medium', 20, 10, '2026-03-20', '2026-02-20', '["testing","integration"]'],
    ['task-16', 'Infrastructure audit', 'Audit current infrastructure and document all services and dependencies.', 'proj-5', 'tm-5', 'done', 'high', 24, 26, '2026-02-25', '2026-02-10', '["devops","audit"]'],
    ['task-17', 'Migration plan document', 'Create detailed migration plan with timeline and rollback procedures.', 'proj-5', 'tm-1', 'in-review', 'high', 16, 14, '2026-03-10', '2026-02-15', '["documentation","planning"]'],
    ['task-18', 'Project coordination', 'Coordinate e-commerce platform milestones and team standups.', 'proj-1', 'tm-8', 'in-progress', 'medium', 30, 20, '2026-06-30', '2026-01-15', '["management"]'],
    ['task-19', 'HR system project planning', 'Define project scope, create WBS, and set up project tracking.', 'proj-3', 'tm-8', 'in-progress', 'high', 20, 10, '2026-04-01', '2026-02-20', '["management","planning"]'],
  ];
  const insertTasks = d.transaction(() => {
    for (const t of tasks) insertTask.run(...t);
  });
  insertTasks();

  // Seed evaluations
  const insertEval = d.prepare(
    'INSERT INTO evaluations (id, member_id, evaluator_name, period, quality, timeliness, collaboration, communication, initiative, overall_rating, strengths, improvements, comments, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const evals = [
    ['eval-1', 'tm-1', 'Khaled Mostafa', 'Q1 2026', 5, 4, 4, 4, 5, 4.4, 'Excellent technical skills, strong problem-solving', 'Could improve documentation habits', 'Ahmed consistently delivers high-quality code and is a great mentor.', '2026-02-15T10:00:00.000Z'],
    ['eval-2', 'tm-2', 'Khaled Mostafa', 'Q1 2026', 5, 5, 5, 4, 4, 4.6, 'Outstanding design work, very creative', 'Could be more proactive in sharing design decisions early', 'Sara produces exceptional UI/UX work and collaborates well with developers.', '2026-02-15T10:30:00.000Z'],
    ['eval-3', 'tm-3', 'Khaled Mostafa', 'Q1 2026', 4, 3, 4, 3, 4, 3.6, 'Strong full-stack skills, versatile', 'Needs to improve time estimation accuracy', 'Omar is reliable and can handle both frontend and backend tasks.', '2026-02-15T11:00:00.000Z'],
    ['eval-4', 'tm-4', 'Khaled Mostafa', 'Q1 2026', 5, 4, 3, 3, 3, 3.6, 'Very thorough testing, catches edge cases', 'Should participate more in team discussions', 'Fatima ensures quality in every release.', '2026-02-15T11:30:00.000Z'],
    ['eval-5', 'tm-5', 'Khaled Mostafa', 'Q1 2026', 4, 4, 4, 4, 5, 4.2, 'Proactive in infrastructure improvements', 'Could mentor juniors more', 'Youssef keeps our infrastructure running smoothly.', '2026-02-15T12:00:00.000Z'],
  ];
  const insertEvals = d.transaction(() => {
    for (const e of evals) insertEval.run(...e);
  });
  insertEvals();

  // Seed milestones
  const insertMilestone = d.prepare(
    'INSERT INTO milestones (id, project_id, title, description, due_date, completed, completed_at, "order", created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const milestones = [
    ['ms-1',  'proj-1', 'Project Kickoff & Requirements',        'Finalise scope, gather all business requirements and set up development environment.',           '2026-02-01', 1, '2026-01-30', 1, '2026-01-10'],
    ['ms-2',  'proj-1', 'UI/UX Design Approval',                 'Complete all wireframes and high-fidelity mocks; get stakeholder sign-off.',                     '2026-03-01', 1, '2026-02-28', 2, '2026-01-10'],
    ['ms-3',  'proj-1', 'Core Features Development',             'Implement product catalog, shopping cart, user accounts and admin panel.',                        '2026-05-01', 0, null,         3, '2026-01-10'],
    ['ms-4',  'proj-1', 'Payment Integration & Launch',          'Integrate payment gateway, complete QA testing and deploy to production.',                        '2026-06-30', 0, null,         4, '2026-01-10'],
    ['ms-5',  'proj-2', 'Security Architecture Design',          'Define security model, threat analysis and biometric authentication blueprint.',                  '2026-02-28', 1, '2026-02-25', 1, '2026-01-25'],
    ['ms-6',  'proj-2', 'Authentication Module',                 'Implement biometric login, PIN verify and secure session management.',                            '2026-04-15', 0, null,         2, '2026-01-25'],
    ['ms-7',  'proj-2', 'Transaction Management',                'Build fund transfer, payment scheduling and transaction history features.',                       '2026-06-30', 0, null,         3, '2026-01-25'],
    ['ms-8',  'proj-2', 'Compliance, QA & Launch',               'Final compliance audit, full regression testing and production release.',                         '2026-08-31', 0, null,         4, '2026-01-25'],
    ['ms-9',  'proj-3', 'Requirements Gathering',                'Collect requirements from HR team, IT, and management stakeholders.',                             '2026-04-01', 0, null,         1, '2026-02-20'],
    ['ms-10', 'proj-3', 'System Architecture & Database Design', 'Design data model, API contracts and system component architecture.',                             '2026-05-01', 0, null,         2, '2026-02-20'],
    ['ms-11', 'proj-3', 'Employee & Leave Management',           'Build employee profiles, leave request, approval workflows and reporting.',                       '2026-06-30', 0, null,         3, '2026-02-20'],
    ['ms-12', 'proj-3', 'Performance Review Module',             'Implement KPI tracking, review cycles and 360-degree feedback system.',                           '2026-08-15', 0, null,         4, '2026-02-20'],
    ['ms-13', 'proj-3', 'UAT, Integration & Go-Live',            'User acceptance testing, HR data migration and production deployment.',                           '2026-09-30', 0, null,         5, '2026-02-20'],
    ['ms-14', 'proj-4', 'Data Pipeline Setup',                   'Configure data ingestion, ETL pipelines and warehouse connections.',                              '2026-02-15', 1, '2026-02-12', 1, '2026-01-15'],
    ['ms-15', 'proj-4', 'Core Dashboard UI',                     'Build the main dashboard layout, navigation and summary KPI widgets.',                            '2026-03-10', 1, '2026-03-08', 2, '2026-01-15'],
    ['ms-16', 'proj-4', 'Interactive Charts & Filters',          'Implement all chart types, date range pickers and dimension filters.',                            '2026-04-01', 1, '2026-04-03', 3, '2026-01-15'],
    ['ms-17', 'proj-4', 'Export & Reporting Features',           'Add PDF/Excel export, scheduled reports and email delivery.',                                     '2026-04-25', 0, null,         4, '2026-01-15'],
    ['ms-18', 'proj-4', 'Performance Optimization & Launch',     'Load testing, query optimization and production deployment.',                                     '2026-05-15', 0, null,         5, '2026-01-15'],
    ['ms-19', 'proj-5', 'Infrastructure Assessment',             'Audit existing on-prem infrastructure and define migration targets on AWS.',                      '2026-03-01', 1, '2026-02-28', 1, '2026-02-05'],
    ['ms-20', 'proj-5', 'Migration Planning & Runbooks',         'Define service migration order, rollback plans and update runbooks.',                             '2026-04-15', 0, null,         2, '2026-02-05'],
    ['ms-21', 'proj-5', 'Dev & Staging Environment Migration',   'Migrate non-production environments and validate parity with on-prem.',                          '2026-05-30', 0, null,         3, '2026-02-05'],
    ['ms-22', 'proj-5', 'Production Cut-over & Decommission',    'Zero-downtime production migration and legacy infrastructure decommission.',                     '2026-07-30', 0, null,         4, '2026-02-05'],
  ];
  const insertMilestones = d.transaction(() => {
    for (const m of milestones) insertMilestone.run(...m);
  });
  insertMilestones();
}

export { getDb };
