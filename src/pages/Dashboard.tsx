import {
  FolderKanban,
  ListTodo,
  Users,
  Clock,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  Target,
  DollarSign,
  CheckCircle2,
  AlertCircle,

  Sparkles,
  BarChart3,
  Activity,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import Header from '../components/layout/Header';
import StatCard from '../components/ui/StatCard';
import ProgressBar from '../components/ui/ProgressBar';
import Avatar from '../components/ui/Avatar';
import { useApp } from '../context/AppContext';
import {
  getProjectStatusLabel,
  getProjectStatusColor,
  getPriorityBg,
  formatDate,
} from '../utils/helpers';

export default function Dashboard() {
  const { state, getUtilizationData, getTasksByProject, getMemberById, getTasksByMember } = useApp();
  const { projects, tasks, teamMembers } = state;
  const navigate = useNavigate();

  const activeTasks = tasks.filter((t) => t.status !== 'done').length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'done' && new Date(t.dueDate) < new Date()
  );
  const totalBudget= projects.reduce((sum, p) => sum + p.budget, 0);
  const avgProgress = projects.length > 0 ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length) : 0;

  const utilizationData = getUtilizationData();
  const avgUtilization = utilizationData.length > 0
    ? Math.round(utilizationData.reduce((sum, u) => sum + u.utilizationPercent, 0) / utilizationData.length)
    : 0;
  const overloadedMembers = utilizationData.filter((u) => u.utilizationPercent > 90);

  // Task status distribution for pie chart
  const taskStatusData = [
    { name: 'To Do', value: tasks.filter((t) => t.status === 'todo').length, color: '#94a3b8' },
    { name: 'In Progress', value: tasks.filter((t) => t.status === 'in-progress').length, color: '#3b82f6' },
    { name: 'In Review', value: tasks.filter((t) => t.status === 'in-review').length, color: '#8b5cf6' },
    { name: 'Done', value: tasks.filter((t) => t.status === 'done').length, color: '#10b981' },
  ];

  // Tasks per project comparison
  const tasksPerProjectData = projects.map((p) => {
    const pTasks = getTasksByProject(p.id);
    return {
      name: p.name.length > 15 ? p.name.slice(0, 15) + '…' : p.name,
      total: pTasks.length,
      completed: pTasks.filter((t) => t.status === 'done').length,
      inProgress: pTasks.filter((t) => t.status === 'in-progress' || t.status === 'in-review').length,
      todo: pTasks.filter((t) => t.status === 'todo').length,
    };
  });

  // Hours comparison
  const hoursComparisonData = projects.map((p) => {
    const pTasks = getTasksByProject(p.id);
    return {
      name: p.name.length > 15 ? p.name.slice(0, 15) + '…' : p.name,
      estimated: pTasks.reduce((s, t) => s + t.estimatedHours, 0),
      logged: pTasks.reduce((s, t) => s + t.loggedHours, 0),
    };
  });

  // Utilization bar chart
  const utilizationChartData = utilizationData.map((u) => ({
    name: u.memberName.split(' ')[0],
    utilization: u.utilizationPercent,
  }));

  // Member workload area chart
  const radarData = teamMembers.slice(0, 6).map((m) => {
    const mTasks = getTasksByMember(m.id);
    return {
      member: m.name.split(' ')[0],
      tasks: mTasks.length,
      hours: mTasks.reduce((s, t) => s + t.loggedHours, 0),
    };
  });

  // Recent tasks
  const recentTasks = [...tasks]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Completion rate
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  // Time-of-day greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const userName = state.teamMembers[0]?.name?.split(' ')[0] || 'there';

  return (
    <div className="min-h-screen">
      <Header
        title="Dashboard"
        subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
      />

      <div className="p-4 sm:p-6 lg:p-10 space-y-6 sm:space-y-8">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600 p-6 sm:p-8 text-white">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-white/5 rounded-full translate-y-1/2" />
          <div className="relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                  {greeting}, {userName}! <Sparkles size={20} className="text-yellow-300" />
                </h2>
                <p className="text-blue-100 text-sm mt-1.5 max-w-lg">
                  You have <span className="font-semibold text-white">{activeTasks} active tasks</span> across{' '}
                  <span className="font-semibold text-white">{projects.filter(p => p.status === 'active').length} projects</span>.
                  {overdueTasks.length > 0 && (
                    <span className="text-yellow-200 ml-1">
                      {overdueTasks.length} task{overdueTasks.length > 1 ? 's' : ''} need{overdueTasks.length === 1 ? 's' : ''} attention.
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-3 text-center">
                  <p className="text-2xl font-extrabold">{completionRate}%</p>
                  <p className="text-[11px] text-blue-100 font-medium">Completed</p>
                </div>
                <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-3 text-center">
                  <p className="text-2xl font-extrabold">{avgUtilization}%</p>
                  <p className="text-[11px] text-blue-100 font-medium">Utilization</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Risk Alerts */}
        {(overdueTasks.length > 0 || overloadedMembers.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {overdueTasks.length > 0 && (
              <div className="animate-soft-pulse bg-gradient-to-r from-red-50 to-rose-50 border border-red-200/80 rounded-2xl p-4 sm:p-5 flex items-center gap-4">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <AlertTriangle size={20} className="text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-red-800">
                    {overdueTasks.length} Overdue Task{overdueTasks.length > 1 ? 's' : ''}
                  </h4>
                  <p className="text-xs text-red-600 mt-0.5 truncate">
                    {overdueTasks.slice(0, 2).map((t) => t.title).join(', ')}{overdueTasks.length > 2 ? '...' : ''}
                  </p>
                </div>
                <Link to="/tasks" className="text-sm font-medium text-red-600 hover:text-red-700 flex items-center gap-1 flex-shrink-0 bg-red-100 hover:bg-red-200 px-3 py-1.5 rounded-lg transition-colors">
                  Review <ArrowRight size={14} />
                </Link>
              </div>
            )}
            {overloadedMembers.length > 0 && (
              <div className="animate-soft-pulse bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex items-center gap-4">
                <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <AlertCircle size={20} className="text-amber-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-amber-800">
                    {overloadedMembers.length} Overloaded Member{overloadedMembers.length > 1 ? 's' : ''}
                  </h4>
                  <p className="text-xs text-amber-600 mt-0.5 truncate">
                    {overloadedMembers.map((m) => `${m.memberName.split(' ')[0]} (${m.utilizationPercent}%)`).join(', ')}
                  </p>
                </div>
                <Link to="/utilization" className="text-sm font-medium text-amber-600 hover:text-amber-700 flex items-center gap-1 flex-shrink-0 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors">
                  Review <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5 items-stretch">
          <div className="animate-card-enter h-full" style={{ animationDelay: '0ms' }}>
            <StatCard
              title="Projects"
              value={projects.length}
              subtitle={`${projects.filter((p) => p.status === 'active').length} active`}
              icon={<FolderKanban size={22} />}
              color="#3b82f6"
              trend={{ value: 12, positive: true }}
              onClick={() => navigate('/projects')}
            />
          </div>
          <div className="animate-card-enter h-full" style={{ animationDelay: '60ms' }}>
            <StatCard
              title="Active Tasks"
              value={activeTasks}
              subtitle={`${completedTasks} completed`}
              icon={<ListTodo size={22} />}
              color="#8b5cf6"
              onClick={() => navigate('/tasks')}
            />
          </div>
          <div className="animate-card-enter h-full" style={{ animationDelay: '120ms' }}>
            <StatCard
              title="Team Members"
              value={teamMembers.length}
              subtitle={`Avg ${avgUtilization}% utilized`}
              icon={<Users size={22} />}
              color="#10b981"
              onClick={() => navigate('/team')}
            />
          </div>
          <div className="animate-card-enter h-full" style={{ animationDelay: '180ms' }}>
            <StatCard
              title="Completion"
              value={`${completionRate}%`}
              subtitle={`${completedTasks}/${tasks.length} tasks done`}
              icon={<CheckCircle2 size={22} />}
              color="#f59e0b"
              trend={{ value: 8, positive: true }}
            />
          </div>
          <div className="animate-card-enter h-full" style={{ animationDelay: '240ms' }}>
            <StatCard
              title="Total Budget"
              value={`$${(totalBudget / 1000).toFixed(0)}K`}
              subtitle={`${avgProgress}% avg progress`}
              icon={<DollarSign size={22} />}
              color="#ef4444"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Link
            to="/projects"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-all duration-200 shadow-sm"
          >
            <FolderKanban size={16} /> View Projects
          </Link>
          <Link
            to="/tasks"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition-all duration-200 shadow-sm"
          >
            <ListTodo size={16} /> Manage Tasks
          </Link>
          <Link
            to="/team"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 transition-all duration-200 shadow-sm"
          >
            <Users size={16} /> Team Overview
          </Link>
          <Link
            to="/utilization"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-700 transition-all duration-200 shadow-sm"
          >
            <Activity size={16} /> Utilization
          </Link>
        </div>

        {/* Row 1: Task Status Donut + Tasks Per Project Stacked Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center">
                <BarChart3 size={14} className="text-blue-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Task Status</h3>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={taskStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {taskStatusData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" iconType="circle" iconSize={8}
                  formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 bg-purple-50 rounded-lg flex items-center justify-center">
                <Target size={14} className="text-purple-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Tasks Per Project</h3>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={tasksPerProjectData} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} angle={-15} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="completed" stackId="a" fill="#10b981" name="Completed" />
                <Bar dataKey="inProgress" stackId="a" fill="#3b82f6" name="In Progress" />
                <Bar dataKey="todo" stackId="a" fill="#94a3b8" radius={[4, 4, 0, 0]} name="To Do" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Row 2: Hours Comparison + Team Utilization */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 bg-indigo-50 rounded-lg flex items-center justify-center">
                <Clock size={14} className="text-indigo-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Hours: Estimated vs Logged</h3>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={hoursComparisonData} barSize={16}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} angle={-15} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="estimated" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Estimated" />
                <Bar dataKey="logged" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Logged" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-cyan-50 rounded-lg flex items-center justify-center">
                  <Users size={14} className="text-cyan-500" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">Team Utilization</h3>
              </div>
              <Link to="/utilization" className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1">
                Details <ArrowRight size={12} />
              </Link>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={utilizationChartData} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} domain={[0, 100]} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="utilization" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Utilized %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Row 3: Member Workload Area + Projects Overview + Recent Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Member Workload Area Chart */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 bg-violet-50 rounded-lg flex items-center justify-center">
                <Zap size={14} className="text-violet-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Member Workload</h3>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={radarData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="member" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="tasks" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} name="Tasks" />
                <Area type="monotone" dataKey="hours" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.15} name="Hours" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Projects Overview */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center">
                  <FolderKanban size={14} className="text-blue-500" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">Projects</h3>
              </div>
              <Link to="/projects" className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1">
                View All <ArrowRight size={12} />
              </Link>
            </div>
            <div className="space-y-4">
              {projects.slice(0, 5).map((project) => {
                const projectTasks = getTasksByProject(project.id);
                const doneTasks = projectTasks.filter((t) => t.status === 'done').length;
                return (
                  <div key={project.id} className="cursor-pointer hover:bg-slate-50 rounded-lg p-2.5 -mx-2.5 transition-colors" onClick={() => navigate(`/projects/${project.id}`)}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: project.color }} />
                        <span className="text-sm font-medium text-slate-800 truncate">{project.name}</span>
                      </div>
                      <span className={`text-[10px] px-1.5! py-0.5! rounded-full font-medium ${getProjectStatusColor(project.status)}`}>
                        {getProjectStatusLabel(project.status)}
                      </span>
                    </div>
                    <div className="ml-4">
                      <ProgressBar value={project.progress} color={project.color} size="sm" />
                      <span className="text-[10px] text-slate-400 mt-0.5 block">{doneTasks}/{projectTasks.length} tasks · {project.progress}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Tasks */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-amber-50 rounded-lg flex items-center justify-center">
                  <ListTodo size={14} className="text-amber-500" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">Recent Tasks</h3>
              </div>
              <Link to="/tasks" className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1">
                View All <ArrowRight size={12} />
              </Link>
            </div>
            <div className="space-y-3">
              {recentTasks.map((task) => {
                const member = task.assigneeId ? getMemberById(task.assigneeId) : null;
                const isOverdue = task.status !== 'done' && new Date(task.dueDate) < new Date();
                return (
                  <div key={task.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{task.title}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[10px] px-1.5! py-0.5! rounded font-medium ${getPriorityBg(task.priority)}`}>
                          {task.priority}
                        </span>
                        <span className={`text-[10px] ${isOverdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
                          {isOverdue ? 'Overdue' : formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                    {member && <Avatar initials={member.avatar} size="sm" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Row 4: Team Members Quick View */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-emerald-50 rounded-lg flex items-center justify-center">
                <TrendingUp size={14} className="text-emerald-500" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Team Capacity</h3>
            </div>
            <Link to="/team" className="text-xs text-blue-500 hover:text-blue-600 flex items-center gap-1">
              Manage Team <ArrowRight size={12} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {utilizationData.map((u) => {
              const member = getMemberById(u.memberId);
              const isOverloaded = u.utilizationPercent > 90;
              const isUnderutilized = u.utilizationPercent < 40;
              return (
                <div key={u.memberId} className="text-center p-3 rounded-xl bg-slate-50/50 hover:bg-slate-100/80 transition-all duration-200 cursor-pointer border border-transparent hover:border-slate-200" onClick={() => navigate('/team')}>
                  <div className="flex justify-center mb-2">
                    {member && <Avatar initials={member.avatar} size="md" />}
                  </div>
                  <p className="text-xs font-semibold text-slate-800 truncate">{u.memberName.split(' ')[0]}</p>
                  <p className="text-[10px] text-slate-400 mb-2">{member?.role?.split(' ')[0]}</p>
                  <ProgressBar
                    value={u.utilizationPercent}
                    color={isOverloaded ? '#ef4444' : isUnderutilized ? '#f59e0b' : '#3b82f6'}
                    size="sm"
                  />
                  <span className={`text-[10px] font-medium mt-1 block ${isOverloaded ? 'text-red-500' : isUnderutilized ? 'text-amber-500' : 'text-slate-500'}`}>
                    {u.utilizationPercent}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
