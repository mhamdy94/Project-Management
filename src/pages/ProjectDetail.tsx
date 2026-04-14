import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  ListTodo,
  Plus,
  Edit2,
  Trash2,
  MessageSquare,
  Activity,
  Target,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  Send,
  UserPlus,
  UserMinus,
  StickyNote,
  Flag,
} from 'lucide-react';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import Avatar from '../components/ui/Avatar';
import ProgressBar from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Task, TaskStatus, Priority, Milestone } from '../types';
import {
  formatDate,
  getStatusColor,
  getStatusLabel,
  getPriorityBg,
  getProjectStatusColor,
  getProjectStatusLabel,
} from '../utils/helpers';

type TabType = 'overview' | 'tasks' | 'team' | 'activity' | 'milestones';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    state,
    getProjectById,
    getTasksByProject,
    getMemberById,
    getMemberUtilization,
    getActivitiesByProject,
    getNotesByProject,
    addActivity,
    apiUpdateProject,
    apiAddTask,
    apiUpdateTask,
    apiDeleteTask,
    apiAddNote,
    apiDeleteNote,
    getMilestonesByProject,
    apiAddMilestone,
    apiUpdateMilestone,
    apiDeleteMilestone,
    apiToggleMilestone,
  } = useApp();
  const { currentUser, hasPermission } = useAuth();

  const canEditProject = hasPermission('edit_project');
  const canCreateTask = hasPermission('create_task');
  const canEditTask = hasPermission('edit_task');
  const canDeleteTask = hasPermission('delete_task');
  const canManageTeam = hasPermission('manage_team');

  const project = getProjectById(id || '');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [milestoneForm, setMilestoneForm] = useState({ title: '', description: '', dueDate: '' });

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assigneeId: '' as string | null,
    status: 'todo' as TaskStatus,
    priority: 'medium' as Priority,
    estimatedHours: 0,
    loggedHours: 0,
    dueDate: '',
    tags: '',
  });

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Project Not Found</h2>
          <Link to="/projects" className="text-blue-500 hover:text-blue-600 text-sm">
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const projectMilestones = getMilestonesByProject(project.id);
  const completedMilestonesCount = projectMilestones.filter((m) => m.completed).length;
  const hasMilestones = projectMilestones.length > 0;
  const displayProgress = hasMilestones
    ? Math.round((completedMilestonesCount / projectMilestones.length) * 100)
    : project.progress;

  const projectTasks = getTasksByProject(project.id);
  const doneTasks = projectTasks.filter((t) => t.status === 'done').length;
  const inProgressTasks = projectTasks.filter((t) => t.status === 'in-progress').length;
  const todoTasks = projectTasks.filter((t) => t.status === 'todo').length;
  const inReviewTasks = projectTasks.filter((t) => t.status === 'in-review').length;
  const totalEstimated = projectTasks.reduce((s, t) => s + t.estimatedHours, 0);
  const totalLogged = projectTasks.reduce((s, t) => s + t.loggedHours, 0);
  const overdueTasks = projectTasks.filter(
    (t) => t.status !== 'done' && new Date(t.dueDate) < new Date()
  );

  const teamMembers = project.teamMemberIds
    .map((mid) => getMemberById(mid))
    .filter(Boolean) as NonNullable<ReturnType<typeof getMemberById>>[];

  const activities = getActivitiesByProject(project.id);
  const notes = getNotesByProject(project.id);

  // --- Task CRUD ---
  const resetTaskForm = () => {
    setTaskForm({
      title: '',
      description: '',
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

  const openCreateTask = () => {
    resetTaskForm();
    setIsTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId,
      status: task.status,
      priority: task.priority,
      estimatedHours: task.estimatedHours,
      loggedHours: task.loggedHours,
      dueDate: task.dueDate,
      tags: task.tags.join(', '),
    });
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;

    const taskData = {
      title: taskForm.title,
      description: taskForm.description,
      projectId: project.id,
      assigneeId: taskForm.assigneeId || null,
      status: taskForm.status,
      priority: taskForm.priority,
      estimatedHours: taskForm.estimatedHours,
      loggedHours: taskForm.loggedHours,
      dueDate: taskForm.dueDate,
      tags: taskForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
    };

    if (editingTask) {
      apiUpdateTask({ ...editingTask, ...taskData });
      addActivity(project.id, 'task_updated', `Task "${taskForm.title}" was updated`);
    } else {
      apiAddTask(taskData);
      addActivity(project.id, 'task_created', `Task "${taskForm.title}" was created`);
    }
    setIsTaskModalOpen(false);
    resetTaskForm();
  };

  const handleDeleteTask = (task: Task) => {
    if (window.confirm(`Delete task "${task.title}"?`)) {
      apiDeleteTask(task.id);
      addActivity(project.id, 'task_updated', `Task "${task.title}" was deleted`);
    }
  };

  const updateTaskStatus = (task: Task, newStatus: TaskStatus) => {
    apiUpdateTask({ ...task, status: newStatus });
    if (newStatus === 'done') {
      addActivity(project.id, 'task_completed', `Task "${task.title}" was completed`);
    } else {
      addActivity(project.id, 'task_updated', `Task "${task.title}" moved to ${getStatusLabel(newStatus)}`);
    }
  };

  // --- Team management ---
  const toggleProjectMember = (memberId: string) => {
    const isAdding = !project.teamMemberIds.includes(memberId);
    const updatedIds = isAdding
      ? [...project.teamMemberIds, memberId]
      : project.teamMemberIds.filter((id) => id !== memberId);
    apiUpdateProject({ ...project, teamMemberIds: updatedIds });
    const member = getMemberById(memberId);
    addActivity(
      project.id,
      isAdding ? 'member_added' : 'member_removed',
      `${member?.name || 'A member'} was ${isAdding ? 'added to' : 'removed from'} the project`
    );
  };

  // --- Notes ---
  const handleAddNote = () => {
    if (!noteInput.trim()) return;
    apiAddNote({
      projectId: project.id,
      content: noteInput.trim(),
      authorName: currentUser?.name || 'Unknown User',
    });
    addActivity(project.id, 'note_added', 'A new follow-up note was added');
    setNoteInput('');
  };

  const handleDeleteNote = (noteId: string) => {
    apiDeleteNote(noteId);
  };

  // --- Milestone handlers ---
  const resetMilestoneForm = () => {
    setMilestoneForm({ title: '', description: '', dueDate: '' });
    setEditingMilestone(null);
  };
  const openCreateMilestone = () => { resetMilestoneForm(); setIsMilestoneModalOpen(true); };
  const openEditMilestone = (ms: Milestone) => {
    setEditingMilestone(ms);
    setMilestoneForm({ title: ms.title, description: ms.description, dueDate: ms.dueDate });
    setIsMilestoneModalOpen(true);
  };
  const handleMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneForm.title.trim()) return;
    if (editingMilestone) {
      apiUpdateMilestone({ ...editingMilestone, ...milestoneForm });
    } else {
      const maxOrder = projectMilestones.length > 0 ? Math.max(...projectMilestones.map((m) => m.order)) + 1 : 1;
      apiAddMilestone({
        projectId: project.id,
        title: milestoneForm.title,
        description: milestoneForm.description,
        dueDate: milestoneForm.dueDate,
        completed: false,
        completedAt: null,
        order: maxOrder,
      });
    }
    setIsMilestoneModalOpen(false);
    resetMilestoneForm();
  };
  const handleDeleteMilestone = (ms: Milestone) => {
    if (window.confirm(`Delete milestone "${ms.title}"?`)) {
      apiDeleteMilestone(ms.id);
    }
  };

  // --- Progress update ---
  const updateProgress = (newProgress: number) => {
    apiUpdateProject({ ...project, progress: newProgress });
    addActivity(project.id, 'progress_updated', `Project progress updated to ${newProgress}%`);
  };

  const updateStatus = (newStatus: string) => {
    apiUpdateProject({ ...project, status: newStatus as typeof project.status });
    addActivity(project.id, 'status_changed', `Project status changed to ${getProjectStatusLabel(newStatus as typeof project.status)}`);
  };

  const tabs = [
    { key: 'overview' as TabType, label: 'Overview', icon: Target },
    { key: 'milestones' as TabType, label: `Milestones (${projectMilestones.length})`, icon: Flag },
    { key: 'tasks' as TabType, label: `Tasks (${projectTasks.length})`, icon: ListTodo },
    { key: 'team' as TabType, label: `Team (${teamMembers.length})`, icon: Users },
    { key: 'activity' as TabType, label: 'Activity & Notes', icon: Activity },
  ];

  const statuses: TaskStatus[] = ['todo', 'in-progress', 'in-review', 'done'];

  return (
    <div className="min-h-screen">
      <Header title={project.name} subtitle={project.description} />

      <div className="p-4 sm:p-6 lg:p-10">
        {/* Back + Quick Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft size={16} /> Back to Projects
          </button>
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {canEditProject ? (
              <select
                value={project.status}
                onChange={(e) => updateStatus(e.target.value)}
                className={`text-xs px-3! py-1.5! rounded-full font-medium border cursor-pointer ${getProjectStatusColor(project.status)}`}
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on-hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            ) : (
              <span className={`text-xs px-3! py-1.5! rounded-full font-medium ${getProjectStatusColor(project.status)}`}>
                {getProjectStatusLabel(project.status)}
              </span>
            )}
            {canCreateTask && (
              <button
                onClick={openCreateTask}
                className="flex items-center gap-2 px-4! py-2! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
              >
                <Plus size={16} /> Add Task
              </button>
            )}
            {canManageTeam && (
              <button
                onClick={() => setIsManageMembersOpen(true)}
                className="flex items-center gap-2 px-4! py-2! bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm font-medium"
              >
                <UserPlus size={16} /> Manage Team
              </button>
            )}
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-5 mb-8">
          <MetricCard icon={<Target size={16} />} label="Progress" value={`${displayProgress}%`} color="blue" />
          <MetricCard icon={<ListTodo size={16} />} label="Total Tasks" value={projectTasks.length} color="purple" />
          <MetricCard icon={<CheckCircle2 size={16} />} label="Completed" value={doneTasks} color="green" />
          <MetricCard icon={<Clock size={16} />} label="Hours Logged" value={`${totalLogged}/${totalEstimated}h`} color="amber" />
          <MetricCard icon={<Users size={16} />} label="Team Size" value={teamMembers.length} color="cyan" />
          <MetricCard icon={<DollarSign size={16} />} label="Budget" value={`$${(project.budget / 1000).toFixed(0)}K`} color="emerald" />
        </div>

        {/* Progress Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-700">Project Progress</span>
            <span className="text-sm font-bold text-slate-900">{displayProgress}%</span>
          </div>
          <ProgressBar value={displayProgress} color={project.color} size="lg" showLabel={false} />
          {hasMilestones ? (
            <div className="flex items-center gap-2 mt-3">
              <Flag size={13} className="text-blue-500" />
              <span className="text-xs text-slate-400">
                Based on milestones: {completedMilestonesCount} of {projectMilestones.length} completed
              </span>
              <button
                onClick={() => setActiveTab('milestones')}
                className="ml-auto text-xs text-blue-500 hover:text-blue-600 font-medium"
              >
                View Milestones →
              </button>
            </div>
          ) : (
            canEditProject && (
              <div className="flex items-center gap-2 mt-3">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={project.progress}
                  onChange={(e) => updateProgress(Number(e.target.value))}
                  className="flex-1"
                />
                <span className="text-xs text-slate-400 w-16 text-right">{project.progress}%</span>
              </div>
            )
          )}
        </div>

        {/* Overdue Alert */}
        {overdueTasks.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-8 flex items-center gap-3">
            <AlertTriangle size={18} className="text-red-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">
                {overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}
              </p>
              <p className="text-xs text-red-600">
                {overdueTasks.map((t) => t.title).join(', ')}
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1.5 mb-8 w-full sm:w-fit overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4! py-2! rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? 'bg-blue-500 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <tab.icon size={15} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Task Status Breakdown */}
            <div className="bg-white rounded-xl border border-slate-200 p-8">
              <h4 className="text-sm font-semibold text-slate-900 mb-5">Task Status Breakdown</h4>
              <div className="space-y-3">
                {([
                  { status: 'todo' as TaskStatus, count: todoTasks, color: '#94a3b8' },
                  { status: 'in-progress' as TaskStatus, count: inProgressTasks, color: '#3b82f6' },
                  { status: 'in-review' as TaskStatus, count: inReviewTasks, color: '#8b5cf6' },
                  { status: 'done' as TaskStatus, count: doneTasks, color: '#10b981' },
                ]).map((item) => (
                  <div key={item.status}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-600">{getStatusLabel(item.status)}</span>
                      <span className="text-xs font-medium text-slate-800">{item.count}</span>
                    </div>
                    <ProgressBar
                      value={item.count}
                      max={Math.max(projectTasks.length, 1)}
                      color={item.color}
                      size="sm"
                      showLabel={false}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-white rounded-xl border border-slate-200 p-8">
              <h4 className="text-sm font-semibold text-slate-900 mb-5">Project Timeline</h4>
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                    <Calendar size={14} className="text-green-500" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Start Date</p>
                    <p className="text-sm font-medium text-slate-800">{formatDate(project.startDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
                    <Calendar size={14} className="text-red-500" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">End Date</p>
                    <p className="text-sm font-medium text-slate-800">{formatDate(project.endDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                    <Clock size={14} className="text-blue-500" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Days Remaining</p>
                    <p className="text-sm font-medium text-slate-800">
                      {Math.max(0, Math.ceil((new Date(project.endDate).getTime() - Date.now()) / 86400000))} days
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Team Quick View */}
            <div className="bg-white rounded-xl border border-slate-200 p-8">
              <div className="flex items-center justify-between mb-5">
                <h4 className="text-sm font-semibold text-slate-900">Assigned Team</h4>
                {canManageTeam && (
                  <button
                    onClick={() => setIsManageMembersOpen(true)}
                    className="text-xs text-blue-500 hover:text-blue-600"
                  >
                    Manage
                  </button>
                )}
              </div>
              <div className="space-y-4">
                {teamMembers.slice(0, 5).map((member) => {
                  const memberTaskCount = projectTasks.filter((t) => t.assigneeId === member.id).length;
                  return (
                    <div key={member.id} className="flex items-center gap-4">
                      <Avatar initials={member.avatar} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-800 truncate">{member.name}</p>
                        <p className="text-[10px] text-slate-400">{member.role}</p>
                      </div>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5! py-0.5! rounded">
                        {memberTaskCount} tasks
                      </span>
                    </div>
                  );
                })}
                {teamMembers.length > 5 && (
                  <p className="text-xs text-slate-400 text-center">+{teamMembers.length - 5} more</p>
                )}
                {teamMembers.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-2!">No members assigned yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MILESTONES TAB */}
        {activeTab === 'milestones' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-slate-500">
                {completedMilestonesCount} of {projectMilestones.length} milestones completed
                {hasMilestones && (
                  <span className="ml-2 font-semibold text-slate-700">· {displayProgress}% progress</span>
                )}
              </p>
              {canEditProject && (
                <button
                  onClick={openCreateMilestone}
                  className="flex items-center gap-2 px-3! py-1.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-xs font-medium"
                >
                  <Plus size={14} /> Add Milestone
                </button>
              )}
            </div>

            {projectMilestones.length === 0 ? (
              <div className="text-center py-16! bg-white rounded-xl border border-slate-200">
                <Flag size={36} className="mx-auto text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-500 mb-1">No milestones yet</p>
                <p className="text-xs text-slate-400 mb-4">Add milestones to track project phases and auto-calculate progress.</p>
                {canEditProject && (
                  <button
                    onClick={openCreateMilestone}
                    className="px-4! py-2! bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Add First Milestone
                  </button>
                )}
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-slate-200 z-0" />
                <div className="space-y-4">
                  {projectMilestones.map((ms, idx) => {
                    const isOverdue = !ms.completed && ms.dueDate && new Date(ms.dueDate) < new Date();
                    const isUpcoming = !ms.completed && !isOverdue;
                    return (
                      <div key={ms.id} className="relative flex items-start gap-5 pl-12">
                        {/* Timeline dot */}
                        <button
                          onClick={() => apiToggleMilestone(ms.id)}
                          className={`absolute left-2.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all z-10 ${
                            ms.completed
                              ? 'bg-green-500 border-green-500 text-white'
                              : isOverdue
                              ? 'bg-white border-red-400 hover:border-red-500'
                              : 'bg-white border-slate-300 hover:border-blue-400'
                          }`}
                          title={ms.completed ? 'Mark incomplete' : 'Mark complete'}
                        >
                          {ms.completed && <CheckCircle2 size={12} />}
                        </button>

                        <div className={`flex-1 bg-white rounded-xl border p-5 transition-all ${
                          ms.completed ? 'border-green-200 bg-green-50/30' : isOverdue ? 'border-red-200' : 'border-slate-200'
                        }`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="text-xs text-slate-400 font-medium">Step {idx + 1}</span>
                                {ms.completed && (
                                  <span className="text-[10px] px-2! py-0.5! bg-green-100 text-green-700 rounded-full font-medium">✓ Completed</span>
                                )}
                                {isOverdue && (
                                  <span className="text-[10px] px-2! py-0.5! bg-red-100 text-red-600 rounded-full font-medium">⚠ Overdue</span>
                                )}
                                {isUpcoming && (
                                  <span className="text-[10px] px-2! py-0.5! bg-blue-50 text-blue-500 rounded-full font-medium">Upcoming</span>
                                )}
                              </div>
                              <h4 className={`text-sm font-semibold mb-1 ${ms.completed ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                                {ms.title}
                              </h4>
                              {ms.description && (
                                <p className="text-xs text-slate-500 leading-relaxed">{ms.description}</p>
                              )}
                            </div>
                            {canEditProject && (
                              <div className="flex gap-1 flex-shrink-0">
                                <button
                                  onClick={() => openEditMilestone(ms)}
                                  className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  onClick={() => handleDeleteMilestone(ms)}
                                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100">
                            <div className="flex items-center gap-1.5 text-xs text-slate-400">
                              <Calendar size={12} />
                              {ms.dueDate ? (
                                <span className={isOverdue ? 'text-red-500 font-medium' : ''}>
                                  Due {formatDate(ms.dueDate)}
                                </span>
                              ) : (
                                <span>No due date</span>
                              )}
                            </div>
                            {ms.completedAt && (
                              <div className="flex items-center gap-1.5 text-xs text-green-600">
                                <CheckCircle2 size={12} />
                                <span>Completed {new Date(ms.completedAt).toLocaleDateString()}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TASKS TAB */}
        {activeTab === 'tasks' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-slate-500">
                {doneTasks} of {projectTasks.length} tasks completed
              </p>
              {canCreateTask && (
                <button
                  onClick={openCreateTask}
                  className="flex items-center gap-2 px-3! py-1.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-xs font-medium"
                >
                  <Plus size={14} /> Add Task
                </button>
              )}
            </div>

            {/* Board view by status */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {statuses.map((status) => {
                const statusTasks = projectTasks.filter((t) => t.status === status);
                return (
                  <div key={status}>
                    <div className="flex items-center justify-between mb-3 px-1!">
                      <h5 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        {getStatusLabel(status)}
                      </h5>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-2! py-0.5! rounded-full font-medium">
                        {statusTasks.length}
                      </span>
                    </div>
                    <div className="space-y-3 min-h-[120px]">
                      {statusTasks.map((task) => {
                        const assignee = task.assigneeId ? getMemberById(task.assigneeId) : null;
                        const isOverdue = task.status !== 'done' && new Date(task.dueDate) < new Date();
                        return (
                          <div
                            key={task.id}
                            className="bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md transition-shadow group"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <span className={`text-[10px] px-1.5! py-0.5! rounded font-medium ${getPriorityBg(task.priority)}`}>
                                {task.priority}
                              </span>
                              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                {canEditTask && (
                                  <button onClick={() => openEditTask(task)} className="p-1 text-slate-400 hover:text-blue-500">
                                    <Edit2 size={11} />
                                  </button>
                                )}
                                {canDeleteTask && (
                                  <button onClick={() => handleDeleteTask(task)} className="p-1 text-slate-400 hover:text-red-500">
                                    <Trash2 size={11} />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-sm font-medium text-slate-800 mb-2 leading-snug">{task.title}</p>
                            {task.description && (
                              <p className="text-[11px] text-slate-400 mb-2 line-clamp-2">{task.description}</p>
                            )}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] ${isOverdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
                                  {task.dueDate ? formatDate(task.dueDate) : 'No date'}
                                  {isOverdue && ' ⚠'}
                                </span>
                                <span className="text-[10px] text-slate-400">{task.loggedHours}/{task.estimatedHours}h</span>
                              </div>
                              {assignee && <Avatar initials={assignee.avatar} size="sm" />}
                            </div>
                            {/* Quick status change */}
                            {task.status !== 'done' && (
                              <div className="mt-2 pt-2 border-t border-slate-50">
                                <select
                                  value={task.status}
                                  onChange={(e) => updateTaskStatus(task, e.target.value as TaskStatus)}
                                  className="text-[10px] w-full px-1.5! py-1! rounded border border-slate-200 text-slate-600 cursor-pointer bg-white"
                                  disabled={!canEditTask}
                                >
                                  {statuses.map((s) => (
                                    <option key={s} value={s}>{getStatusLabel(s)}</option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {statusTasks.length === 0 && (
                        <div className="text-center py-6! text-xs text-slate-300">No tasks</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TEAM TAB */}
        {activeTab === 'team' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-slate-500">{teamMembers.length} members assigned to this project</p>
              {canManageTeam && (
                <button
                  onClick={() => setIsManageMembersOpen(true)}
                  className="flex items-center gap-2 px-3! py-1.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-xs font-medium"
                >
                  <UserPlus size={14} /> Add / Remove Members
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {teamMembers.map((member) => {
                const memberProjectTasks = projectTasks.filter((t) => t.assigneeId === member.id);
                const memberDone = memberProjectTasks.filter((t) => t.status === 'done').length;
                const memberLogged = memberProjectTasks.reduce((s, t) => s + t.loggedHours, 0);
                const utilization= getMemberUtilization(member.id);

                return (
                  <div key={member.id} className="bg-white rounded-xl border border-slate-200 p-6">
                    <div className="flex items-center gap-4 mb-5">
                      <Avatar initials={member.avatar} size="lg" />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-slate-900">{member.name}</h4>
                        <p className="text-xs text-slate-500">{member.role} · {member.department}</p>
                        <p className="text-[11px] text-slate-400">{member.email}</p>
                      </div>
                      {canManageTeam && (
                        <button
                          onClick={() => toggleProjectMember(member.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove from project"
                        >
                          <UserMinus size={16} />
                        </button>
                      )}
                    </div>

                    {/* Member stats on this project */}
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center bg-slate-50 rounded-lg p-3">
                        <p className="text-lg font-bold text-blue-600">{memberProjectTasks.length}</p>
                        <p className="text-[10px] text-slate-400">Tasks</p>
                      </div>
                      <div className="text-center bg-slate-50 rounded-lg p-3">
                        <p className="text-lg font-bold text-green-600">{memberDone}</p>
                        <p className="text-[10px] text-slate-400">Done</p>
                      </div>
                      <div className="text-center bg-slate-50 rounded-lg p-3">
                        <p className="text-lg font-bold text-amber-600">{memberLogged}h</p>
                        <p className="text-[10px] text-slate-400">Logged</p>
                      </div>
                    </div>

                    {/* Global utilization */}
                    {utilization && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] text-slate-400">Overall Utilization</span>
                          <span className="text-[11px] font-medium text-slate-600">
                            {utilization.utilizationPercent}%
                          </span>
                        </div>
                        <ProgressBar
                          value={utilization.utilizationPercent}
                          color={utilization.utilizationPercent > 90 ? '#ef4444' : '#3b82f6'}
                          size="sm"
                          showLabel={false}
                        />
                      </div>
                    )}

                    {/* Active tasks list */}
                    {memberProjectTasks.filter((t) => t.status !== 'done').length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-2">Active Tasks</p>
                        {memberProjectTasks
                          .filter((t) => t.status !== 'done')
                          .map((task) => (
                            <div key={task.id} className="flex items-center gap-2 py-1!">
                              <span className={`text-[9px] px-1! py-0.5! rounded font-medium ${getStatusColor(task.status)}`}>
                                {getStatusLabel(task.status)}
                              </span>
                              <span className="text-[11px] text-slate-600 truncate">{task.title}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {teamMembers.length === 0 && (
              <div className="text-center py-12! bg-white rounded-xl border border-slate-200">
                <Users size={32} className="mx-auto text-slate-300 mb-3" />
                <p className="text-sm text-slate-400">No team members assigned yet</p>
                {canManageTeam && (
                  <button
                    onClick={() => setIsManageMembersOpen(true)}
                    className="mt-3 text-sm text-blue-500 hover:text-blue-600"
                  >
                    Add team members
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ACTIVITY & NOTES TAB */}
        {activeTab === 'activity' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Activity Log */}
            <div className="bg-white rounded-xl border border-slate-200 p-8">
              <h4 className="text-sm font-semibold text-slate-900 mb-5 flex items-center gap-2">
                <Activity size={16} className="text-blue-500" />
                Activity Log
              </h4>
              {activities.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8!">
                  No activity yet. Actions on this project will appear here.
                </p>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto">
                  {activities.map((activity) => (
                    <div key={activity.id} className="flex gap-4 items-start">
                      <div className="mt-0.5">
                        {activity.type === 'task_completed' && <CheckCircle2 size={14} className="text-green-500" />}
                        {activity.type === 'task_created' && <Plus size={14} className="text-blue-500" />}
                        {activity.type === 'task_updated' && <Edit2 size={14} className="text-amber-500" />}
                        {activity.type === 'member_added' && <UserPlus size={14} className="text-purple-500" />}
                        {activity.type === 'member_removed' && <UserMinus size={14} className="text-red-500" />}
                        {activity.type === 'status_changed' && <Target size={14} className="text-cyan-500" />}
                        {activity.type === 'note_added' && <StickyNote size={14} className="text-yellow-500" />}
                        {activity.type === 'progress_updated' && <Target size={14} className="text-blue-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-700">{activity.message}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {new Date(activity.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notes / Follow-up section */}
            <div className="bg-white rounded-xl border border-slate-200 p-8">
              <h4 className="text-sm font-semibold text-slate-900 mb-5 flex items-center gap-2">
                <MessageSquare size={16} className="text-purple-500" />
                Follow-up Notes
              </h4>

              {/* Add note */}
              {canEditProject && (
                <div className="flex gap-3 mb-5">
                  <textarea
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    rows={2}
                    className="flex-1 px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
                    placeholder="Add a follow-up note, update, or decision..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        handleAddNote();
                      }
                    }}
                  />
                  <button
                    onClick={handleAddNote}
                    disabled={!noteInput.trim()}
                    className="self-end p-2.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Send size={16} />
                  </button>
                </div>
              )}

              {notes.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8!">
                  No follow-up notes yet. Add notes to track decisions, updates, and blockers.
                </p>
              ) : (
                <div className="space-y-4 max-h-[400px] overflow-y-auto">
                  {notes.map((note) => (
                    <div key={note.id} className="bg-slate-50 rounded-lg p-4 group">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-[9px] font-bold">
                            {note.authorName.split(' ').map((n) => n[0]).join('')}
                          </div>
                          <span className="text-xs font-medium text-slate-700">{note.authorName}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(note.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className={`p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all ${!canEditProject ? 'hidden' : ''}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap ml-8">{note.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Milestone Modal */}
      <Modal
        isOpen={isMilestoneModalOpen}
        onClose={() => { setIsMilestoneModalOpen(false); resetMilestoneForm(); }}
        title={editingMilestone ? 'Edit Milestone' : 'Add Milestone'}
        size="md"
      >
        <form onSubmit={handleMilestoneSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Milestone Title *</label>
            <input
              type="text"
              required
              value={milestoneForm.title}
              onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              placeholder="e.g. Design Approval, Development Complete"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              value={milestoneForm.description}
              onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
              rows={3}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
              placeholder="Describe what needs to be completed for this milestone..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
            <input
              type="date"
              value={milestoneForm.dueDate}
              onChange={(e) => setMilestoneForm({ ...milestoneForm, dueDate: e.target.value })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => { setIsMilestoneModalOpen(false); resetMilestoneForm(); }}
              className="px-4! py-2! text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6! py-2! bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
            >
              {editingMilestone ? 'Update Milestone' : 'Add Milestone'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Task Modal */}
      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => { setIsTaskModalOpen(false); resetTaskForm(); }}
        title={editingTask ? 'Edit Task' : 'Add Task to Project'}
        size="lg"
      >
        <form onSubmit={handleTaskSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Task Title *</label>
              <input
                type="text"
                required
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="Enter task title"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
              <textarea
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                rows={2}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
                placeholder="Describe the task"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Assign To</label>
              <select
                value={taskForm.assigneeId || ''}
                onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value || null })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} - {m.role}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as Priority })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
              <select
                value={taskForm.status}
                onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="in-review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Estimated Hours</label>
              <input
                type="number"
                min="0"
                value={taskForm.estimatedHours}
                onChange={(e) => setTaskForm({ ...taskForm, estimatedHours: Number(e.target.value) })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Logged Hours</label>
              <input
                type="number"
                min="0"
                value={taskForm.loggedHours}
                onChange={(e) => setTaskForm({ ...taskForm, loggedHours: Number(e.target.value) })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Tags (comma separated)</label>
              <input
                type="text"
                value={taskForm.tags}
                onChange={(e) => setTaskForm({ ...taskForm, tags: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="e.g. frontend, design, bug"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={() => { setIsTaskModalOpen(false); resetTaskForm(); }}
              className="px-4! py-2! text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6! py-2! bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
            >
              {editingTask ? 'Update Task' : 'Add Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Team Members Modal */}
      <Modal
        isOpen={isManageMembersOpen}
        onClose={() => setIsManageMembersOpen(false)}
        title="Manage Project Team"
        size="md"
      >
        <p className="text-xs text-slate-500 mb-5">
          Click a member to add/remove them from <strong>{project.name}</strong>.
        </p>
        <div className="space-y-3 max-h-[400px] overflow-y-auto">
          {state.teamMembers.map((member) => {
            const isAssigned = project.teamMemberIds.includes(member.id);
            const memberTaskCount = projectTasks.filter((t) => t.assigneeId === member.id).length;
            return (
              <div
                key={member.id}
                onClick={() => toggleProjectMember(member.id)}
                className={`flex items-center gap-4 p-4 rounded-lg cursor-pointer transition-all ${
                  isAssigned
                    ? 'bg-blue-50 border border-blue-200'
                    : 'bg-white border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Avatar initials={member.avatar} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{member.name}</p>
                  <p className="text-xs text-slate-500">{member.role} · {member.department}</p>
                </div>
                {isAssigned && memberTaskCount > 0 && (
                  <span className="text-[10px] bg-blue-100 text-blue-600 px-2! py-0.5! rounded-full">
                    {memberTaskCount} tasks
                  </span>
                )}
                <div
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    isAssigned ? 'border-blue-500 bg-blue-500 text-white' : 'border-slate-300'
                  }`}
                >
                  {isAssigned && <CheckCircle2 size={14} />}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-end pt-5 mt-5 border-t border-slate-200">
          <button
            onClick={() => setIsManageMembersOpen(false)}
            className="px-6! py-2! bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
          >
            Done
          </button>
        </div>
      </Modal>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}) {
  const bgStyle: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-500',
    purple: 'bg-purple-50 text-purple-500',
    green: 'bg-green-50 text-green-500',
    amber: 'bg-amber-50 text-amber-500',
    cyan: 'bg-cyan-50 text-cyan-500',
    emerald: 'bg-emerald-50 text-emerald-500',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${bgStyle[color]}`}>
        {icon}
      </div>
      <p className="text-lg font-bold text-slate-900">{value}</p>
      <p className="text-[11px] text-slate-400">{label}</p>
    </div>
  );
}
