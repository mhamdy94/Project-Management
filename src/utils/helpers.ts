import { format, parseISO, differenceInDays } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import { Priority, TaskStatus, ProjectStatus } from '../types';

export function formatDate(dateString: string): string {
  if (!dateString) return '—';
  try {
    return format(parseISO(dateString), 'MMM dd, yyyy');
  } catch {
    return '—';
  }
}

export function daysUntil(dateString: string): number {
  if (!dateString) return 0;
  try {
    return differenceInDays(parseISO(dateString), new Date());
  } catch {
    return 0;
  }
}

export function getPriorityColor(priority: Priority): string {
  const colors: Record<Priority, string> = {
    low: '#10b981',
    medium: '#f59e0b',
    high: '#f97316',
    critical: '#ef4444',
  };
  return colors[priority];
}

export function getPriorityBg(priority: Priority): string {
  const colors: Record<Priority, string> = {
    low: 'bg-emerald-100 text-emerald-700',
    medium: 'bg-amber-100 text-amber-700',
    high: 'bg-orange-100 text-orange-700',
    critical: 'bg-red-100 text-red-700',
  };
  return colors[priority];
}

export function getStatusColor(status: TaskStatus): string {
  const colors: Record<TaskStatus, string> = {
    todo: 'bg-slate-100 text-slate-700',
    'in-progress': 'bg-blue-100 text-blue-700',
    'in-review': 'bg-purple-100 text-purple-700',
    done: 'bg-green-100 text-green-700',
  };
  return colors[status];
}

export function getProjectStatusColor(status: ProjectStatus): string {
  const colors: Record<ProjectStatus, string> = {
    planning: 'bg-slate-100 text-slate-600',
    active: 'bg-blue-100 text-blue-700',
    'on-hold': 'bg-amber-100 text-amber-700',
    completed: 'bg-green-100 text-green-700',
  };
  return colors[status];
}

export function getStatusLabel(status: TaskStatus): string {
  const labels: Record<TaskStatus, string> = {
    todo: 'To Do',
    'in-progress': 'In Progress',
    'in-review': 'In Review',
    done: 'Done',
  };
  return labels[status];
}

export function getProjectStatusLabel(status: ProjectStatus): string {
  const labels: Record<ProjectStatus, string> = {
    planning: 'Planning',
    active: 'Active',
    'on-hold': 'On Hold',
    completed: 'Completed',
  };
  return labels[status];
}

export function getAvatarColor(initials: string): string {
  const colors = [
    'bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500',
    'bg-pink-500', 'bg-cyan-500', 'bg-indigo-500', 'bg-teal-500',
  ];
  let hash = 0;
  for (let i = 0; i < initials.length; i++) {
    hash = initials.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function generateId(): string {
  return uuidv4();
}
