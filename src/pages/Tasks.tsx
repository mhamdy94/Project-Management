import { useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  LayoutGrid,
  List,
} from 'lucide-react';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import Avatar from '../components/ui/Avatar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Task, TaskStatus, Priority } from '../types';
import {
  getStatusColor,
  getStatusLabel,
  getPriorityBg,
  formatDate,
} from '../utils/helpers';

export default function Tasks() {
  const { state, getProjectById, getMemberById, apiAddTask, apiUpdateTask, apiDeleteTask } = useApp();
  const { hasPermission } = useAuth();
  const { tasks, projects, teamMembers } = state;

  const canCreate = hasPermission('create_task');
  const canEdit = hasPermission('edit_task');
  const canDelete = hasPermission('delete_task');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    projectId: '',
    assigneeId: '' as string | null,
    status: 'todo' as TaskStatus,
    priority: 'medium' as Priority,
    estimatedHours: 0,
    loggedHours: 0,
    dueDate: '',
    tags: '',
  });

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchesProject = projectFilter === 'all' || t.projectId === projectFilter;
    return matchesSearch && matchesStatus && matchesPriority && matchesProject;
  });

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      projectId: projects[0]?.id || '',
      assigneeId: null,
      status: 'todo',
      priority: 'medium',
      estimatedHours: 0,
      loggedHours: 0,
      dueDate: '',
      tags: '',
    });
    setEditingTask(null);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description,
      projectId: task.projectId,
      assigneeId: task.assigneeId,
      status: task.status,
      priority: task.priority,
      estimatedHours: task.estimatedHours,
      loggedHours: task.loggedHours,
      dueDate: task.dueDate,
      tags: task.tags.join(', '),
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.projectId) return;

    const taskData = {
      title: form.title,
      description: form.description,
      projectId: form.projectId,
      assigneeId: form.assigneeId || null,
      status: form.status,
      priority: form.priority,
      estimatedHours: form.estimatedHours,
      loggedHours: form.loggedHours,
      dueDate: form.dueDate,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    if (editingTask) {
      apiUpdateTask({ ...editingTask, ...taskData });
    } else {
      apiAddTask(taskData);
    }
    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      apiDeleteTask(id);
    }
  };

  const updateTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      apiUpdateTask({ ...task, status: newStatus });
    }
  };

  const statuses: TaskStatus[] = ['todo', 'in-progress', 'in-review', 'done'];

  return (
    <div className="min-h-screen">
      <Header title="Tasks" subtitle="Track and manage all tasks across projects" />

      <div className="p-4 sm:p-6 lg:p-10">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[160px] max-w-[280px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9! pr-4! py-2! bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>

            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="px-3! py-2! bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
              className="px-3! py-2! bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-white border border-slate-200 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5! rounded ${viewMode === 'list' ? 'bg-blue-500 text-white' : 'text-slate-500'}`}
              >
                <List size={16} />
              </button>
              <button
                onClick={() => setViewMode('board')}
                className={`p-1.5! rounded ${viewMode === 'board' ? 'bg-blue-500 text-white' : 'text-slate-500'}`}
              >
                <LayoutGrid size={16} />
              </button>
            </div>

            {canCreate && (
              <button
                onClick={openCreateModal}
                className="flex items-center gap-2 px-2! py-2! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium shadow-sm"
              >
                <Plus size={16} />
                New Task
              </button>
            )}
          </div>
        </div>

        {/* Status filter pills */}
        <div className="flex items-center gap-2 sm:gap-3 mb-6 sm:mb-8 overflow-x-auto pb-1">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3! py-1.5! rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              statusFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            All ({tasks.length})
          </button>
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-4! py-2! rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                statusFilter === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {getStatusLabel(s)} ({tasks.filter((t) => t.status === s).length})
            </button>
          ))}
        </div>

        {/* LIST VIEW */}
        {viewMode === 'list' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Task</th>
                  <th className="text-left px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Project</th>
                  <th className="text-left px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Assignee</th>
                  <th className="text-left px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Priority</th>
                  <th className="text-left px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Hours</th>
                  <th className="text-left px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Due Date</th>
                  <th className="text-right px-6! py-4! text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => {
                  const project = getProjectById(task.projectId);
                  const member = task.assigneeId ? getMemberById(task.assigneeId) : null;
                  const isOverdue = task.status !== 'done' && new Date(task.dueDate) < new Date();
                  return (
                    <tr
                      key={task.id}
                      className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-6! py-4!">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{task.title}</p>
                          <div className="flex gap-1.5 mt-1.5">
                            {task.tags.slice(0, 2).map((tag) => (
                              <span key={tag} className="text-[10px] bg-slate-100 text-slate-500 px-1.5! py-0.5! rounded">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                      <td className="px-6! py-4!">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: project?.color }} />
                          <span className="text-xs text-slate-600">{project?.name}</span>
                        </div>
                      </td>
                      <td className="px-6! py-4!">
                        {member ? (
                          <div className="flex items-center gap-2">
                            <Avatar initials={member.avatar} size="sm" />
                            <span className="text-xs text-slate-600">{member.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6! py-4!">
                        <select
                          value={task.status}
                          onChange={(e) => updateTaskStatus(task.id, e.target.value as TaskStatus)}
                          className={`text-[11px] px-2! py-1! rounded-full font-medium border-0 cursor-pointer ${getStatusColor(task.status)}`}
                          disabled={!canEdit}
                        >
                          {statuses.map((s) => (
                            <option key={s} value={s}>{getStatusLabel(s)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6! py-4!">
                        <span className={`text-[11px] px-2.5! py-1! rounded-full font-medium ${getPriorityBg(task.priority)}`}>
                          {task.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${task.estimatedHours > 0 ? Math.min((task.loggedHours / task.estimatedHours) * 100, 100) : 0}%`,
                                backgroundColor: task.loggedHours > task.estimatedHours ? '#ef4444' : '#3b82f6',
                              }}
                            />
                          </div>
                          <span className={`text-xs ${task.loggedHours > task.estimatedHours ? 'text-red-500 font-medium' : 'text-slate-600'}`}>
                            {task.loggedHours}/{task.estimatedHours}h
                          </span>
                        </div>
                      </td>
                      <td className="px-6! py-4!">
                        <span className={`text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-slate-600'}`}>
                          {formatDate(task.dueDate)}
                          {isOverdue && ' ⚠'}
                        </span>
                      </td>
                      <td className="px-6! py-4!">
                        <div className="flex justify-end gap-1">
                          {canEdit && (
                            <button
                              onClick={() => openEditModal(task)}
                              className="p-1.5! text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors"
                            >
                              <Edit2 size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(task.id)}
                              className="p-1.5! text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredTasks.length === 0 && (
              <div className="text-center py-12!">
                <p className="text-slate-400 text-sm">No tasks found</p>
              </div>
            )}
          </div>
        )}

        {/* BOARD VIEW */}
        {viewMode === 'board' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
            {statuses.map((status) => {
              const statusTasks = filteredTasks.filter((t) => t.status === status);
              return (
                <div key={status} className="space-y-4">
                  <div className="flex items-center justify-between px-1!">
                    <h3 className="text-sm font-semibold text-slate-700">
                      {getStatusLabel(status)}
                    </h3>
                    <span className="text-xs bg-slate-100 text-slate-500 px-2! py-0.5! rounded-full">
                      {statusTasks.length}
                    </span>
                  </div>
                  <div className="space-y-4 min-h-[200px]">
                    {statusTasks.map((task) => {
                      const project = getProjectById(task.projectId);
                      const member = task.assigneeId ? getMemberById(task.assigneeId) : null;
                      const isOverdue = task.status !== 'done' && new Date(task.dueDate) < new Date();
                      return (
                        <div
                          key={task.id}
                          className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md transition-shadow group"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${getPriorityBg(task.priority)}`}>
                              {task.priority}
                            </span>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {canEdit && (
                                <button onClick={() => openEditModal(task)} className="p-1 text-slate-400 hover:text-blue-500">
                                  <Edit2 size={12} />
                                </button>
                              )}
                              {canDelete && (
                                <button onClick={() => handleDelete(task.id)} className="p-1 text-slate-400 hover:text-red-500">
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                          <h4 className="text-sm font-medium text-slate-800 mb-2">{task.title}</h4>
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: project?.color }} />
                            <span className="text-[11px] text-slate-500 truncate">{project?.name}</span>
                          </div>
                          {/* Hours progress bar */}
                          {task.estimatedHours > 0 && (
                            <div className="mb-3">
                              <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${Math.min((task.loggedHours / task.estimatedHours) * 100, 100)}%`,
                                    backgroundColor: task.loggedHours > task.estimatedHours ? '#ef4444' : '#3b82f6',
                                  }}
                                />
                              </div>
                              <span className="text-[10px] text-slate-400 mt-0.5 block">{task.loggedHours}/{task.estimatedHours}h</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] ${isOverdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
                              {isOverdue ? '⚠ Overdue' : formatDate(task.dueDate)}
                            </span>
                            {member && <Avatar initials={member.avatar} size="sm" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingTask ? 'Edit Task' : 'Create New Task'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Task Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="Enter task title"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
                placeholder="Describe the task"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Project *</label>
              <select
                required
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Select Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Assignee</label>
              <select
                value={form.assigneeId || ''}
                onChange={(e) => setForm({ ...form, assigneeId: e.target.value || null })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} - {m.role}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="in-review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Estimated Hours</label>
              <input
                type="number"
                min="0"
                value={form.estimatedHours}
                onChange={(e) => setForm({ ...form, estimatedHours: Number(e.target.value) })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Logged Hours</label>
              <input
                type="number"
                min="0"
                value={form.loggedHours}
                onChange={(e) => setForm({ ...form, loggedHours: Number(e.target.value) })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Tags (comma separated)</label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="e.g. frontend, design"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
              className="px-4! py-2! text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6! py-2! bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
            >
              {editingTask ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
