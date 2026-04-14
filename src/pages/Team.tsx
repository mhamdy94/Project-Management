import { useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Mail,
  Briefcase,
  Building2,
  Clock,
  FolderKanban,
} from 'lucide-react';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import Avatar from '../components/ui/Avatar';
import ProgressBar from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { TeamMember } from '../types';
import { getStatusLabel, getStatusColor } from '../utils/helpers';

export default function Team() {
  const { state, getTasksByMember, getMemberUtilization, apiAddTeamMember, apiUpdateTeamMember, apiDeleteTeamMember } = useApp();
  const { hasPermission } = useAuth();
  const { teamMembers } = state;

  const canManage = hasPermission('manage_team');

  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: '',
    department: '',
    maxHoursPerWeek: 40,
  });

  const departments = [...new Set(teamMembers.map((m) => m.department))];

  const filteredMembers = teamMembers.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = departmentFilter === 'all' || m.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const resetForm = () => {
    setForm({ name: '', email: '', role: '', department: '', maxHoursPerWeek: 40 });
    setEditingMember(null);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member);
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      department: member.department,
      maxHoursPerWeek: member.maxHoursPerWeek,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;

    const initials = form.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    if (editingMember) {
      apiUpdateTeamMember({ ...editingMember, ...form, avatar: initials });
    } else {
      apiAddTeamMember({ ...form, avatar: initials });
    }
    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure? This member will be unassigned from all tasks and projects.')) {
      apiDeleteTeamMember(id);
      if (selectedMember?.id === id) setSelectedMember(null);
    }
  };

  return (
    <div className="min-h-screen">
      <Header title="Team Members" subtitle="Manage your team and view their workload" />

      <div className="p-4 sm:p-6 lg:p-10">
        {/* Team Capacity Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {(() => {
            const totalMembers = teamMembers.length;
            const totalCapacity = teamMembers.reduce((s, m) => s + m.maxHoursPerWeek, 0);
            const allTasks = teamMembers.flatMap((m) => getTasksByMember(m.id));
            const activeTasks = allTasks.filter((t) => t.status !== 'done');
            const overloadedCount = teamMembers.filter((m) => {
              const u = getMemberUtilization(m.id);
              return u && u.utilizationPercent > 90;
            }).length;
            return (
              <>
                <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
                  <p className="text-2xl font-bold text-slate-900">{totalMembers}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Team Members</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
                  <p className="text-2xl font-bold text-blue-600">{totalCapacity}h</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Weekly Capacity</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
                  <p className="text-2xl font-bold text-violet-600">{activeTasks.length}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Active Tasks</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
                  <p className={`text-2xl font-bold ${overloadedCount > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{overloadedCount}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Overloaded</p>
                </div>
              </>
            );
          })()}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5 mb-6 sm:mb-8">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[180px] max-w-[280px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9! pr-4! py-2! bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />
            </div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3! py-2! bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          {canManage && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4! py-2.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium shadow-sm"
            >
              <Plus size={16} />
              Add Member
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Members List */}
          <div className="lg:col-span-2 space-y-4">
            {filteredMembers.map((member) => {
              const utilization = getMemberUtilization(member.id);
              const memberTasks = getTasksByMember(member.id);
              const activeTasks = memberTasks.filter((t) => t.status !== 'done').length;
              const isOverloaded = (utilization?.utilizationPercent || 0) > 90;

              return (
                <div
                  key={member.id}
                  onClick={() => setSelectedMember(member)}
                  className={`bg-white rounded-xl border p-6 cursor-pointer transition-all hover:shadow-md ${
                    selectedMember?.id === member.id
                      ? 'border-blue-400 shadow-md ring-1 ring-blue-400/30'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-5">
                    <Avatar initials={member.avatar} size="lg" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">{member.name}</h3>
                        {isOverloaded && (
                          <span className="text-[10px] bg-red-100 text-red-600 px-1.5! py-0.5! rounded-full font-medium">
                            Overloaded
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{member.role}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Building2 size={11} /> {member.department}
                        </span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Mail size={11} /> {member.email}
                        </span>
                      </div>
                    </div>
                    <div className="text-right hidden md:block">
                      <div className="text-xs text-slate-400 mb-1">
                        {activeTasks} active tasks
                      </div>
                      <div className="w-32">
                        <ProgressBar
                          value={utilization?.utilizationPercent || 0}
                          color={isOverloaded ? '#ef4444' : '#3b82f6'}
                          size="sm"
                        />
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {canManage && (
                        <>
                          <button
                            onClick={(e) => { e.stopPropagation(); openEditModal(member); }}
                            className="p-1.5! text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDelete(member.id); }}
                            className="p-1.5! text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Member Detail Panel */}
          <div className="space-y-5">
            {selectedMember ? (
              <>
                <div className="bg-white rounded-xl border border-slate-200 p-8">
                  <div className="text-center mb-5">
                    <Avatar initials={selectedMember.avatar} size="lg" className="mx-auto" />
                    <h3 className="text-lg font-bold text-slate-900 mt-4">{selectedMember.name}</h3>
                    <p className="text-sm text-slate-500">{selectedMember.role}</p>
                    <p className="text-xs text-slate-400 mt-1">{selectedMember.department}</p>
                  </div>
                  <div className="space-y-4 text-sm">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Mail size={14} className="text-slate-400" />
                      {selectedMember.email}
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Clock size={14} className="text-slate-400" />
                      {selectedMember.maxHoursPerWeek}h / week capacity
                    </div>
                  </div>
                </div>

                {/* Utilization */}
                {(() => {
                  const util = getMemberUtilization(selectedMember.id);
                  if (!util) return null;
                  return (
                    <div className="bg-white rounded-xl border border-slate-200 p-8">
                      <h4 className="text-sm font-semibold text-slate-900 mb-4">Utilization</h4>
                      <ProgressBar
                        value={util.utilizationPercent}
                        color={util.utilizationPercent > 90 ? '#ef4444' : '#3b82f6'}
                      />
                      <div className="grid grid-cols-3 gap-4 mt-5">
                        <div className="text-center">
                          <p className="text-lg font-bold text-blue-600">{util.allocatedHours}</p>
                          <p className="text-[10px] text-slate-400">Allocated</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-green-600">{util.loggedHours}</p>
                          <p className="text-[10px] text-slate-400">Logged</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-amber-600">{util.availableHours}</p>
                          <p className="text-[10px] text-slate-400">Available</p>
                        </div>
                      </div>
                      {util.projects.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-100">
                          <h5 className="text-xs font-medium text-slate-500 mb-2">Projects</h5>
                          {util.projects.map((p) => (
                            <div key={p.projectId} className="flex items-center justify-between py-1.5!">
                              <div className="flex items-center gap-2">
                                <FolderKanban size={12} className="text-slate-400" />
                                <span className="text-xs text-slate-600">{p.projectName}</span>
                              </div>
                              <span className="text-xs font-medium text-slate-800">{p.hours}h</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Active Tasks */}
                <div className="bg-white rounded-xl border border-slate-200 p-8">
                  <h4 className="text-sm font-semibold text-slate-900 mb-4">Active Tasks</h4>
                  <div className="space-y-3">
                    {getTasksByMember(selectedMember.id)
                      .filter((t) => t.status !== 'done')
                      .map((task) => (
                        <div key={task.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50">
                          <span className={`text-[10px] px-1.5! py-0.5! rounded font-medium ${getStatusColor(task.status)}`}>
                            {getStatusLabel(task.status)}
                          </span>
                          <span className="text-xs text-slate-700 truncate flex-1">{task.title}</span>
                        </div>
                      ))}
                    {getTasksByMember(selectedMember.id).filter((t) => t.status !== 'done').length === 0 && (
                      <p className="text-xs text-slate-400">No active tasks</p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                <Users2Icon />
                <p className="text-sm text-slate-400 mt-2">Select a team member to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingMember ? 'Edit Team Member' : 'Add Team Member'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              placeholder="e.g. John Smith"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              placeholder="e.g. john@company.com"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="e.g. Developer"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="e.g. Engineering"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Max Hours / Week
            </label>
            <input
              type="number"
              min="1"
              max="80"
              value={form.maxHoursPerWeek}
              onChange={(e) => setForm({ ...form, maxHoursPerWeek: Number(e.target.value) })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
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
              {editingMember ? 'Update Member' : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Users2Icon() {
  return (
    <div className="w-16 h-16 mx-auto bg-slate-100 rounded-full flex items-center justify-center">
      <Briefcase size={24} className="text-slate-400" />
    </div>
  );
}
