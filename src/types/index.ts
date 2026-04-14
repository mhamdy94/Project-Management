export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'todo' | 'in-progress' | 'in-review' | 'done';
export type ProjectStatus = 'planning' | 'active' | 'on-hold' | 'completed';
export type UserRole = 'admin' | 'manager' | 'member' | 'viewer';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

/** User with password — only used for local/offline seed data */
export interface UserWithPassword extends User {
  password: string;
}

export interface AppSettings {
  appName: string;
  defaultView: 'dashboard' | 'projects' | 'tasks';
  dateFormat: 'MMM dd, yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  autoSaveInterval: number; // seconds
  maxHoursPerWeekDefault: number;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  avatar: string;
  maxHoursPerWeek: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string | null;
  status: TaskStatus;
  priority: Priority;
  estimatedHours: number;
  loggedHours: number;
  dueDate: string;
  createdAt: string;
  tags: string[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  teamMemberIds: string[];
  budget: number;
  progress: number;
  color: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  projectId: string;
  type: 'task_created' | 'task_completed' | 'task_updated' | 'member_added' | 'member_removed' | 'status_changed' | 'note_added' | 'progress_updated';
  message: string;
  timestamp: string;
  userId?: string;
}

export interface ProjectNote {
  id: string;
  projectId: string;
  content: string;
  createdAt: string;
  authorName: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description: string;
  dueDate: string;
  completed: boolean;
  completedAt: string | null;
  order: number;
  createdAt: string;
}

export interface UtilizationData {
  memberId: string;
  memberName: string;
  allocatedHours: number;
  loggedHours: number;
  availableHours: number;
  maxHours: number;
  utilizationPercent: number;
  projects: { projectId: string; projectName: string; hours: number }[];
}

export interface Evaluation {
  id: string;
  memberId: string;
  evaluatorName: string;
  period: string;
  quality: number;
  timeliness: number;
  collaboration: number;
  communication: number;
  initiative: number;
  overallRating: number;
  strengths: string;
  improvements: string;
  comments: string;
  createdAt: string;
}

export interface EvaluationSummary {
  memberId: string;
  evaluationCount: number;
  avgRating: number;
  avgQuality: number;
  avgTimeliness: number;
  avgCollaboration: number;
  avgCommunication: number;
  avgInitiative: number;
  lastEvaluation: string;
}
