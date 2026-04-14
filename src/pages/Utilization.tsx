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
} from 'recharts';
import { AlertTriangle, TrendingUp, TrendingDown, Users, Clock } from 'lucide-react';
import Header from '../components/layout/Header';
import Avatar from '../components/ui/Avatar';
import ProgressBar from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';

export default function Utilization() {
  const { state, getUtilizationData, getMemberById } = useApp();
  const { projects, tasks } = state;
  const utilizationData = getUtilizationData();

  const overloaded = utilizationData.filter((u) => u.utilizationPercent > 90);
  const underutilized = utilizationData.filter((u) => u.utilizationPercent < 40);
  const optimal = utilizationData.filter(
    (u) => u.utilizationPercent >= 40 && u.utilizationPercent <= 90
  );

  const avgUtilization = Math.round(
    utilizationData.reduce((sum, u) => sum + u.utilizationPercent, 0) / utilizationData.length
  );
  const totalAllocated = utilizationData.reduce((sum, u) => sum + u.allocatedHours, 0);
  const totalLogged = utilizationData.reduce((sum, u) => sum + u.loggedHours, 0);
  const totalCapacity = utilizationData.reduce((sum, u) => sum + u.maxHours, 0);

  // Bar chart: Allocated vs Logged vs Available per member
  const memberComparisonData = utilizationData.map((u) => ({
    name: u.memberName.split(' ')[0],
    allocated: u.allocatedHours,
    logged: u.loggedHours,
    available: u.availableHours,
  }));

  // Pie chart: Workload distribution by project
  const projectWorkload = projects.map((p) => {
    const projectTasks = tasks.filter((t) => t.projectId === p.id);
    const hours = projectTasks.reduce((sum, t) => sum + t.estimatedHours, 0);
    return { name: p.name, value: hours, color: p.color };
  }).filter((p) => p.value > 0);

  // Utilization distribution segments
  const distributionData = [
    { name: 'Overloaded (>90%)', value: overloaded.length, color: '#ef4444' },
    { name: 'Optimal (40-90%)', value: optimal.length, color: '#10b981' },
    { name: 'Under-utilized (<40%)', value: underutilized.length, color: '#f59e0b' },
  ].filter((d) => d.value > 0);

  return (
    <div className="min-h-screen">
      <Header title="Utilization & Reports" subtitle="Monitor team workload, capacity, and resource allocation" />

      <div className="p-4 sm:p-6 lg:p-10 space-y-6 sm:space-y-10">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                <TrendingUp size={22} className="text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{avgUtilization}%</p>
                <p className="text-xs text-slate-500">Avg Utilization</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-50 rounded-lg flex items-center justify-center">
                <Clock size={22} className="text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{totalAllocated}h</p>
                <p className="text-xs text-slate-500">Total Allocated</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
                <Users size={22} className="text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{totalLogged}h</p>
                <p className="text-xs text-slate-500">Total Logged</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-50 rounded-lg flex items-center justify-center">
                <TrendingDown size={22} className="text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{totalCapacity - totalAllocated}h</p>
                <p className="text-xs text-slate-500">Available Capacity</p>
              </div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {overloaded.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle size={16} className="text-red-500" />
              <span className="text-sm font-semibold text-red-800">
                {overloaded.length} Overloaded Member{overloaded.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {overloaded.map((u) => (
                <span key={u.memberId} className="text-xs bg-red-100 text-red-700 px-2! py-1! rounded-full">
                  {u.memberName} ({u.utilizationPercent}%)
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8">
          {/* Allocated vs Logged vs Available */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-8">
            <h3 className="text-base font-semibold text-slate-900 mb-6">Hours Breakdown by Member</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={memberComparisonData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  }}
                />
                <Legend iconType="circle" iconSize={8} />
                <Bar dataKey="allocated" fill="#3b82f6" radius={[2, 2, 0, 0]} name="Allocated" />
                <Bar dataKey="logged" fill="#10b981" radius={[2, 2, 0, 0]} name="Logged" />
                <Bar dataKey="available" fill="#f59e0b" radius={[2, 2, 0, 0]} name="Available" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Workload by Project */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-8">
            <h3 className="text-base font-semibold text-slate-900 mb-6">Workload by Project</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={projectWorkload}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  innerRadius={50}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, value }) => `${(name as string)?.split(' ')[0] ?? ''} (${value}h)`}
                  labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
                >
                  {projectWorkload.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value}h`} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Team Distribution */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-8">
            <h3 className="text-base font-semibold text-slate-900 mb-6">Team Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Utilization Gauge per project */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-8">
            <h3 className="text-base font-semibold text-slate-900 mb-6">Project Progress & Hours</h3>
            <div className="space-y-5">
              {projects.map((project) => {
                const projectTasks = tasks.filter((t) => t.projectId === project.id);
                const totalEst = projectTasks.reduce((sum, t) => sum + t.estimatedHours, 0);
                const totalLog = projectTasks.reduce((sum, t) => sum + t.loggedHours, 0);
                const efficiency = totalEst > 0 ? Math.round((totalLog / totalEst) * 100) : 0;
                return (
                  <div key={project.id}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: project.color }} />
                        <span className="text-sm font-medium text-slate-700">{project.name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>{totalLog}h / {totalEst}h</span>
                        <span className="font-medium">{efficiency}%</span>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <div className="flex-1">
                        <ProgressBar value={project.progress} color={project.color} size="sm" showLabel={false} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Detailed Utilization Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-8! py-5! border-b border-slate-100">
            <h3 className="text-base font-semibold text-slate-900">Detailed Utilization Report</h3>
          </div>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="text-left px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Member</th>
                <th className="text-left px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Role</th>
                <th className="text-center px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Projects</th>
                <th className="text-center px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Allocated</th>
                <th className="text-center px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Logged</th>
                <th className="text-center px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Available</th>
                <th className="text-left px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Utilization</th>
                <th className="text-center px-4 sm:px-8! py-4! text-xs font-semibold text-slate-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody>
              {utilizationData
                .sort((a, b) => b.utilizationPercent - a.utilizationPercent)
                .map((u) => {
                  const member = getMemberById(u.memberId);
                  const status =
                    u.utilizationPercent > 90
                      ? { label: 'Overloaded', color: 'bg-red-100 text-red-700' }
                      : u.utilizationPercent < 40
                      ? { label: 'Available', color: 'bg-amber-100 text-amber-700' }
                      : { label: 'Optimal', color: 'bg-green-100 text-green-700' };
                  return (
                    <tr key={u.memberId} className="border-b border-slate-50 hover:bg-slate-50/50">
                      <td className="px-4 sm:px-8! py-4!">
                        <div className="flex items-center gap-3">
                          {member && <Avatar initials={member.avatar} size="sm" />}
                          <span className="text-sm font-medium text-slate-800">{u.memberName}</span>
                        </div>
                      </td>
                      <td className="px-4 sm:px-8! py-4! text-xs text-slate-500">{member?.role}</td>
                      <td className="px-4 sm:px-8! py-4! text-center text-sm text-slate-700">{u.projects.length}</td>
                      <td className="px-4 sm:px-8! py-4! text-center text-sm text-slate-700">{u.allocatedHours}h</td>
                      <td className="px-4 sm:px-8! py-4! text-center text-sm text-slate-700">{u.loggedHours}h</td>
                      <td className="px-4 sm:px-8! py-4! text-center text-sm text-slate-700">{u.availableHours}h</td>
                      <td className="px-4 sm:px-8! py-4!">
                        <div className="w-28">
                          <ProgressBar
                            value={u.utilizationPercent}
                            color={u.utilizationPercent > 90 ? '#ef4444' : u.utilizationPercent < 40 ? '#f59e0b' : '#10b981'}
                            size="sm"
                          />
                        </div>
                      </td>
                      <td className="px-4 sm:px-8! py-4! text-center">
                        <span className={`text-[11px] px-2.5! py-1! rounded-full font-medium ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>
  );
}
