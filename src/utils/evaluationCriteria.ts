export interface EvalCriterion {
  key: 'quality' | 'timeliness' | 'collaboration' | 'communication' | 'initiative';
  label: string;
  desc: string;
  icon: string;
}

export type RoleCategory = 'devops' | 'developer' | 'designer' | 'qa' | 'manager' | 'analyst' | 'default';

export interface RoleCriteriaConfig {
  roleCategory: RoleCategory;
  roleCategoryLabel: string;
  criteria: EvalCriterion[];
}

const CRITERIA_STORAGE_KEY = 'ptm-custom-criteria';

const DEVELOPER_CRITERIA: EvalCriterion[] = [
  { key: 'quality', label: 'Code Quality', desc: 'Code readability, maintainability and best practices', icon: '💻' },
  { key: 'timeliness', label: 'Delivery Speed', desc: 'Meeting sprint goals and release deadlines', icon: '⚡' },
  { key: 'collaboration', label: 'Code Collaboration', desc: 'Code reviews, pair programming and knowledge sharing', icon: '🤝' },
  { key: 'communication', label: 'Technical Communication', desc: 'Documentation, stand-up clarity and blocker escalation', icon: '📝' },
  { key: 'initiative', label: 'Problem Solving', desc: 'Proactiveness in tackling technical challenges', icon: '🔧' },
];

const DESIGNER_CRITERIA: EvalCriterion[] = [
  { key: 'quality', label: 'Design Quality', desc: 'Visual quality, usability and adherence to design system', icon: '🎨' },
  { key: 'timeliness', label: 'Delivery Timeliness', desc: 'Delivering designs on schedule', icon: '⏱️' },
  { key: 'collaboration', label: 'Cross-team Collaboration', desc: 'Working effectively with developers and product managers', icon: '🤝' },
  { key: 'communication', label: 'Design Communication', desc: 'Articulating design decisions and presenting work', icon: '🗣️' },
  { key: 'initiative', label: 'Creativity & Innovation', desc: 'Creative thinking and proposing new design approaches', icon: '✨' },
];

const QA_CRITERIA: EvalCriterion[] = [
  { key: 'quality', label: 'Test Coverage', desc: 'Thoroughness and breadth of test cases written', icon: '🔍' },
  { key: 'timeliness', label: 'Reporting Speed', desc: 'Timely identification and reporting of issues', icon: '⚡' },
  { key: 'collaboration', label: 'Team Collaboration', desc: 'Working with developers and product teams on fixes', icon: '🤝' },
  { key: 'communication', label: 'Bug Documentation', desc: 'Clarity and detail in bug reports and test docs', icon: '📋' },
  { key: 'initiative', label: 'Process Improvement', desc: 'Identifying and driving quality process improvements', icon: '📈' },
];

const MANAGER_CRITERIA: EvalCriterion[] = [
  { key: 'quality', label: 'Planning Quality', desc: 'Accuracy of plans, estimates and risk management', icon: '📊' },
  { key: 'timeliness', label: 'Delivery Management', desc: 'Keeping projects on track and on schedule', icon: '🎯' },
  { key: 'collaboration', label: 'Team Leadership', desc: 'Motivating, coaching and developing the team', icon: '👥' },
  { key: 'communication', label: 'Stakeholder Communication', desc: 'Managing expectations and communicating project status', icon: '📣' },
  { key: 'initiative', label: 'Strategic Initiative', desc: 'Identifying opportunities and driving improvements', icon: '🚀' },
];

const ANALYST_CRITERIA: EvalCriterion[] = [
  { key: 'quality', label: 'Requirements Quality', desc: 'Clarity, completeness and traceability of requirements', icon: '📄' },
  { key: 'timeliness', label: 'Analysis Timeliness', desc: 'Delivering analysis and documentation on time', icon: '⏱️' },
  { key: 'collaboration', label: 'Stakeholder Engagement', desc: 'Effectively gathering input from all stakeholders', icon: '🤝' },
  { key: 'communication', label: 'Communication', desc: 'Presenting findings and translating business needs', icon: '💬' },
  { key: 'initiative', label: 'Analytical Thinking', desc: 'Depth of analysis and problem decomposition', icon: '🧠' },
];

const DEVOPS_CRITERIA: EvalCriterion[] = [
  { key: 'quality', label: 'Infrastructure Quality', desc: 'Reliability, scalability and quality of infrastructure', icon: '🏗️' },
  { key: 'timeliness', label: 'Incident Response', desc: 'Speed and effectiveness in handling incidents', icon: '🚨' },
  { key: 'collaboration', label: 'Cross-team Support', desc: 'Supporting development and operations teams', icon: '🤝' },
  { key: 'communication', label: 'Documentation', desc: 'Infrastructure documentation and runbooks quality', icon: '📚' },
  { key: 'initiative', label: 'Automation & Innovation', desc: 'Driving automation and process improvements', icon: '⚙️' },
];

const DEFAULT_CRITERIA: EvalCriterion[] = [
  { key: 'quality', label: 'Work Quality', desc: 'Accuracy, thoroughness and attention to detail', icon: '⭐' },
  { key: 'timeliness', label: 'Timeliness', desc: 'Meeting deadlines and time management', icon: '⏰' },
  { key: 'collaboration', label: 'Collaboration', desc: 'Teamwork and willingness to help others', icon: '🤝' },
  { key: 'communication', label: 'Communication', desc: 'Clarity and effectiveness in communication', icon: '💬' },
  { key: 'initiative', label: 'Initiative', desc: 'Proactiveness and self-motivation', icon: '💡' },
];

export function getCriteriaForRole(role: string): EvalCriterion[] {
  const category = getRoleCategoryKey(role);
  const custom = loadCustomCriteria();
  if (custom[category]) return custom[category];
  return BUILTIN_CRITERIA[category];
}

export function getRoleCategoryLabel(role: string): string {
  const r = role.toLowerCase();
  if (r.includes('devops') || r.includes('sre') || r.includes('infrastructure')) return 'DevOps / Infrastructure';
  if (r.includes('developer') || r.includes('programmer') || r.includes('engineer') || r.includes('frontend') || r.includes('backend')) return 'Engineering';
  if (r.includes('designer') || r.includes('ux') || r.includes('ui')) return 'Design';
  if (r.includes('qa') || r.includes('quality') || r.includes('test')) return 'Quality Assurance';
  if (r.includes('manager') || r.includes('lead') || r.includes('director') || r.includes('project')) return 'Management';
  if (r.includes('analyst') || r.includes('product') || r.includes('business')) return 'Business / Analysis';
  return 'General';
}

// ---- Custom criteria management ----

export const BUILTIN_CRITERIA: Record<RoleCategory, EvalCriterion[]> = {
  devops: DEVOPS_CRITERIA,
  developer: DEVELOPER_CRITERIA,
  designer: DESIGNER_CRITERIA,
  qa: QA_CRITERIA,
  manager: MANAGER_CRITERIA,
  analyst: ANALYST_CRITERIA,
  default: DEFAULT_CRITERIA,
};

export const ROLE_CATEGORY_LABELS: Record<RoleCategory, string> = {
  devops: 'DevOps / Infrastructure',
  developer: 'Engineering',
  designer: 'Design',
  qa: 'Quality Assurance',
  manager: 'Management',
  analyst: 'Business / Analysis',
  default: 'General',
};

export const ALL_ROLE_CATEGORIES: RoleCategory[] = [
  'developer', 'designer', 'qa', 'manager', 'analyst', 'devops', 'default',
];

export function getRoleCategoryKey(role: string): RoleCategory {
  const r = role.toLowerCase();
  if (r.includes('devops') || r.includes('sre') || r.includes('infrastructure') || r.includes('platform') || r.includes('cloud')) return 'devops';
  if (r.includes('developer') || r.includes('programmer') || r.includes('frontend') || r.includes('backend') || r.includes('fullstack') || r.includes('full stack') || r.includes('software engineer') || r.includes('mobile')) return 'developer';
  if (r.includes('designer') || r.includes('ux') || r.includes('ui ')) return 'designer';
  if (r.includes('qa') || r.includes('quality') || r.includes('tester') || r.includes('test engineer')) return 'qa';
  if (r.includes('manager') || r.includes('lead') || r.includes('director') || r.includes('head') || r.includes('scrum') || r.includes('agile') || r.includes('project')) return 'manager';
  if (r.includes('analyst') || r.includes('product') || r.includes('owner') || r.includes('business')) return 'analyst';
  return 'default';
}

export function loadCustomCriteria(): Partial<Record<RoleCategory, EvalCriterion[]>> {
  try {
    const stored = localStorage.getItem(CRITERIA_STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch { /* ignore */ }
  return {};
}

export function saveCustomCriteria(data: Partial<Record<RoleCategory, EvalCriterion[]>>): void {
  localStorage.setItem(CRITERIA_STORAGE_KEY, JSON.stringify(data));
}

export function updateCriteriaForCategory(category: RoleCategory, criteria: EvalCriterion[]): void {
  const current = loadCustomCriteria();
  current[category] = criteria;
  saveCustomCriteria(current);
}

export function resetCriteriaForCategory(category: RoleCategory): void {
  const current = loadCustomCriteria();
  delete current[category];
  saveCustomCriteria(current);
}

export function getEffectiveCriteria(category: RoleCategory): EvalCriterion[] {
  const custom = loadCustomCriteria();
  return custom[category] || BUILTIN_CRITERIA[category];
}
