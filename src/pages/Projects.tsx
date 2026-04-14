import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Calendar,
  MoreVertical,
  Eye,
  LayoutGrid,
  List,
  FolderOpen,
} from 'lucide-react';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import Avatar from '../components/ui/Avatar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Project, ProjectStatus } from '../types';
import {
  getProjectStatusColor,
  getProjectStatusLabel,
  formatDate,
} from '../utils/helpers';

const PROJECT_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#6366f1'];

export default function Projects() {
  const { state, getTasksByProject, getMemberById, apiAddProject, apiUpdateProject, apiDeleteProject } = useApp();
  const { hasPermission } = useAuth();
  const { projects, teamMembers } = state;
  const navigate = useNavigate();

  const canCreate = hasPermission('create_project');
  const canEdit = hasPermission('edit_project');
  const canDelete = hasPermission('delete_project');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'progress' | 'budget' | 'date'>('name');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'planning' as ProjectStatus,
    startDate: '',
    endDate: '',
    teamMemberIds: [] as string[],
    budget: 0,
    progress: 0,
    color: PROJECT_COLORS[0],
  });

  const filteredProjects = projects
    .filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'progress': return b.progress - a.progress;
        case 'budget': return b.budget - a.budget;
        case 'date': return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
        default: return a.name.localeCompare(b.name);
      }
    });

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      status: 'planning',
      startDate: '',
      endDate: '',
      teamMemberIds: [],
      budget: 0,
      progress: 0,
      color: PROJECT_COLORS[0],
    });
    setEditingProject(null);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description,
      status: project.status,
      startDate: project.startDate,
      endDate: project.endDate,
      teamMemberIds: [...project.teamMemberIds],
      budget: project.budget,
      progress: project.progress,
      color: project.color,
    });
    setIsModalOpen(true);
    setOpenMenu(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    if (editingProject) {
      apiUpdateProject({ ...editingProject, ...form });
    } else {
      apiAddProject(form);
    }
    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure? This will also delete all tasks in this project.')) {
      apiDeleteProject(id);
    }
    setOpenMenu(null);
  };

  const toggleMember = (memberId: string) => {
    setForm((prev) => ({
      ...prev,
      teamMemberIds: prev.teamMemberIds.includes(memberId)
        ? prev.teamMemberIds.filter((id) => id !== memberId)
        : [...prev.teamMemberIds, memberId],
    }));
  };

  return (
    <div className="min-h-screen">
      <Header title="Projects" subtitle="Manage and track all your projects" />

      <div className="p-4 sm:p-6 lg:p-10">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[180px] max-w-[280px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>
            <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded-lg p-0.5 overflow-x-auto">
              {(['all', 'active', 'planning', 'on-hold', 'completed'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                    statusFilter === s
                      ? 'bg-blue-500 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s === 'all' ? 'All' : getProjectStatusLabel(s)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="name">Sort: Name</option>
              <option value="progress">Sort: Progress</option>
              <option value="budget">Sort: Budget</option>
              <option value="date">Sort: Newest</option>
            </select>
            <div className="flex bg-white border border-slate-200 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-slate-100 text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-slate-100 text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <List size={16} />
              </button>
            </div>
            {canCreate && (
              <button
                onClick={openCreateModal}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium shadow-sm"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">New Project</span>
              </button>
            )}
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-5">{filteredProjects.length} project{filteredProjects.length !== 1 ? 's' : ''}</p>

        {/* Grid View */}
        {viewMode === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {filteredProjects.map((project) => {
            const projectTasks = getTasksByProject(project.id);
            const doneTasks = projectTasks.filter((t) => t.status === 'done').length;
            const totalHours = projectTasks.reduce((sum, t) => sum + t.loggedHours, 0);
            return (
              <div
                key={project.id}
                className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-lg transition-all duration-300 group cursor-pointer"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: project.color }}
                    />
                    <h3 className="text-base font-semibold text-slate-900">{project.name}</h3>
                  </div>
                  <div className="relative">
                    <button
                      onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === project.id ? null : project.id); }}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <MoreVertical size={16} />
                    </button>
                    {openMenu === project.id && (
                      <div className="absolute right-0 top-8 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-10 min-w-[120px]" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => { navigate(`/projects/${project.id}`); setOpenMenu(null); }}
                          className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Eye size={14} /> View
                        </button>
                        {canEdit && (
                          <button
                            onClick={() => openEditModal(project)}
                            className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Edit2 size={14} /> Edit
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(project.id)}
                            className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-500 mb-5 line-clamp-2">{project.description}</p>

                {/* Status Badge */}
                <div className="flex items-center gap-3 mb-5">
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${getProjectStatusColor(
                      project.status
                    )}`}
                  >
                    {getProjectStatusLabel(project.status)}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    ${(project.budget / 1000).toFixed(0)}K budget
                  </span>
                </div>

                {/* Progress */}
                <ProgressBar value={project.progress} color={project.color} size="sm" />

                {/* Meta */}
                <div className="flex items-center justify-between mt-5 pt-5 border-t border-slate-100">
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      {formatDate(project.startDate)}
                    </span>
                    <span>
                      {doneTasks}/{projectTasks.length} tasks
                    </span>
                    <span>{totalHours}h</span>
                  </div>
                  <div className="flex -space-x-1.5">
                    {project.teamMemberIds.slice(0, 3).map((id) => {
                      const member = getMemberById(id);
                      return member ? (
                        <Avatar key={id} initials={member.avatar} size="sm" />
                      ) : null;
                    })}
                    {project.teamMemberIds.length > 3 && (
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-medium">
                        +{project.teamMemberIds.length - 3}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}

        {/* List View */}
        {viewMode === 'list' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Project</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Progress</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tasks</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Budget</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Team</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProjects.map((project) => {
                  const projectTasks = getTasksByProject(project.id);
                  const doneTasks = projectTasks.filter((t) => t.status === 'done').length;
                  return (
                    <tr key={project.id} className="hover:bg-slate-50 cursor-pointer transition-colors" onClick={() => navigate(`/projects/${project.id}`)}>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: project.color }} />
                          <div>
                            <p className="text-sm font-medium text-slate-800">{project.name}</p>
                            <p className="text-[11px] text-slate-400 truncate max-w-[200px]">{project.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${getProjectStatusColor(project.status)}`}>
                          {getProjectStatusLabel(project.status)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 w-36">
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <ProgressBar value={project.progress} color={project.color} size="sm" />
                          </div>
                          <span className="text-xs text-slate-500 w-8 text-right">{project.progress}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{doneTasks}/{projectTasks.length}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">${(project.budget / 1000).toFixed(0)}K</td>
                      <td className="px-5 py-3.5">
                        <div className="flex -space-x-1.5">
                          {project.teamMemberIds.slice(0, 3).map((id) => {
                            const member = getMemberById(id);
                            return member ? <Avatar key={id} initials={member.avatar} size="sm" /> : null;
                          })}
                          {project.teamMemberIds.length > 3 && (
                            <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[9px] text-slate-500 font-medium">
                              +{project.teamMemberIds.length - 3}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1 justify-end">
                          {canEdit && (
                            <button onClick={() => openEditModal(project)} className="p-1.5 text-slate-400 hover:text-blue-500 rounded transition-colors">
                              <Edit2 size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button onClick={() => handleDelete(project.id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded transition-colors">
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
          </div>
        )}

        {filteredProjects.length === 0 && (
          <div className="text-center py-16">
            <FolderOpen size={40} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500 text-sm font-medium">No projects found</p>
            <p className="text-slate-400 text-xs mt-1">Try adjusting your search or filter criteria</p>
            {canCreate && (
              <button onClick={openCreateModal} className="mt-4 text-sm text-blue-500 hover:text-blue-600 font-medium">
                + Create your first project
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingProject ? 'Edit Project' : 'Create New Project'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Project Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="Enter project name"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
                placeholder="Describe the project"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on-hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Budget ($)</label>
              <input
                type="number"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Progress ({form.progress}%)
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Color</label>
              <div className="flex gap-2">
                {PROJECT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    className={`w-7 h-7 rounded-full border-2 transition-all ${
                      form.color === c ? 'border-slate-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Team Members ({form.teamMemberIds.length} selected)
              </label>
              <div className="flex flex-wrap gap-2 p-3 border border-slate-200 rounded-lg max-h-40 overflow-y-auto">
                {teamMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => toggleMember(member.id)}
                    className={`flex items-center gap-2 px-3! py-1.5! rounded-full text-xs font-medium transition-all ${
                      form.teamMemberIds.includes(member.id)
                        ? 'bg-blue-100 text-blue-700 border border-blue-300'
                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Avatar initials={member.avatar} size="sm" />
                    {member.name}
                  </button>
                ))}
              </div>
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
              {editingProject ? 'Update Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
