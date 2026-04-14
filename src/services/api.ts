import type { User, Project, Task, TeamMember, Evaluation, EvaluationSummary, ActivityLog, ProjectNote, Milestone } from '../types';

const API_BASE = 'http://localhost:3001/api';

function getToken(): string | null {
  return localStorage.getItem('ptm-token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

// Auth
export const authApi = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => request<User>('/auth/me'),
  getUsers: () => request<User[]>('/auth/users'),
  createUser: (data: { username: string; password: string; name: string; email: string; role?: string; avatar?: string }) =>
    request<User>('/auth/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: Partial<Pick<User, 'name' | 'email' | 'avatar' | 'role'>> & { password?: string }) =>
    request<User>(`/auth/users/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id: string) =>
    request<{ success: boolean }>(`/auth/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  toggleUserActive: (id: string) =>
    request<{ success: boolean; isActive: boolean }>(`/auth/users/${encodeURIComponent(id)}/toggle-active`, { method: 'PUT' }),
  changePassword: (oldPassword: string, newPassword: string) =>
    request<{ success: boolean }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ oldPassword, newPassword }),
    }),
};

// Projects
export const projectsApi = {
  getAll: () => request<Project[]>('/projects'),
  getById: (id: string) => request<Project>(`/projects/${encodeURIComponent(id)}`),
  create: (data: Partial<Project>) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Project>) =>
    request<Project>(`/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// Tasks
export const tasksApi = {
  getAll: () => request<Task[]>('/tasks'),
  getById: (id: string) => request<Task>(`/tasks/${encodeURIComponent(id)}`),
  create: (data: Partial<Task>) =>
    request<Task>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Task>) =>
    request<Task>(`/tasks/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// Team
export const teamApi = {
  getAll: () => request<TeamMember[]>('/team'),
  getById: (id: string) => request<TeamMember>(`/team/${encodeURIComponent(id)}`),
  create: (data: Partial<TeamMember>) =>
    request<TeamMember>('/team', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<TeamMember>) =>
    request<TeamMember>(`/team/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/team/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// Evaluations
export const evaluationsApi = {
  getAll: () => request<Evaluation[]>('/evaluations'),
  getByMember: (memberId: string) => request<Evaluation[]>(`/evaluations/member/${encodeURIComponent(memberId)}`),
  getSummary: () => request<EvaluationSummary[]>('/evaluations/summary'),
  create: (data: Omit<Evaluation, 'id' | 'createdAt' | 'overallRating'>) =>
    request<Evaluation>('/evaluations', { method: 'POST', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/evaluations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// Activities & Notes
export const activitiesApi = {
  getAll: (projectId?: string) =>
    request<ActivityLog[]>(projectId ? `/activities?projectId=${encodeURIComponent(projectId)}` : '/activities'),
  create: (data: { projectId: string; type: string; message: string }) =>
    request<ActivityLog>('/activities', { method: 'POST', body: JSON.stringify(data) }),
};

export const notesApi = {
  getAll: (projectId?: string) =>
    request<ProjectNote[]>(projectId ? `/notes?projectId=${encodeURIComponent(projectId)}` : '/notes'),
  create: (data: { projectId: string; content: string; authorName: string }) =>
    request<ProjectNote>('/notes', { method: 'POST', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// Milestones
export const milestonesApi = {
  getAll: (projectId?: string) =>
    request<Milestone[]>(projectId ? `/milestones?projectId=${encodeURIComponent(projectId)}` : '/milestones'),
  getById: (id: string) => request<Milestone>(`/milestones/${encodeURIComponent(id)}`),
  create: (data: Partial<Milestone>) =>
    request<Milestone>('/milestones', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Milestone>) =>
    request<Milestone>(`/milestones/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggle: (id: string) =>
    request<{ milestone: Milestone; projectProgress: number }>(`/milestones/${encodeURIComponent(id)}/toggle`, { method: 'PUT' }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/milestones/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// Dashboard
export const dashboardApi = {
  getStats: () => request<Record<string, unknown>>('/dashboard/stats'),
};
