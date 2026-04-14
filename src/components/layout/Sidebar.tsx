import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Award,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import type { PermissionAction } from '../../context/AuthContext';

interface NavItem {
  to: string;
  icon: typeof LayoutDashboard;
  label: string;
  requiredPermission?: PermissionAction;
  badge?: () => number;
}

export default function Sidebar({ collapsed, onToggle, mobileOpen = false, isMobile = false }: { collapsed: boolean; onToggle: () => void; mobileOpen?: boolean; isMobile?: boolean }) {
  const { currentUser, logout, hasPermission } = useAuth();
  const { state } = useApp();

  const overdueTasks = state.tasks.filter(
    (t) => t.status !== 'done' && new Date(t.dueDate) < new Date()
  ).length;

  const navItems: NavItem[] = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/projects', icon: FolderKanban, label: 'Projects', badge: () => state.projects.filter((p) => p.status === 'active').length },
    { to: '/tasks', icon: ListTodo, label: 'Tasks', badge: () => overdueTasks },
    { to: '/team', icon: Users, label: 'Team', requiredPermission: 'manage_team' },
    { to: '/evaluations', icon: Award, label: 'Evaluations', requiredPermission: 'manage_team' },
    { to: '/utilization', icon: BarChart3, label: 'Utilization', requiredPermission: 'view_utilization' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.requiredPermission || hasPermission(item.requiredPermission)
  );

  return (
    <aside
      style={{ width: isMobile ? 260 : (collapsed ? 70 : 260) }}
      className={`fixed left-0 top-0 h-full bg-slate-900 text-white transition-all duration-300 z-50 flex flex-col ${
        isMobile ? (mobileOpen ? 'translate-x-0' : '-translate-x-full') : ''
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-700/50">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/20">
          <FolderKanban size={18} />
        </div>
        {!collapsed && (
          <div>
            <span className="font-bold text-lg whitespace-nowrap tracking-tight">PTM</span>
            <p className="text-[9px] text-slate-500 -mt-0.5 tracking-wider">PROJECT MANAGER</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className={`flex-1 py-4 px-3 space-y-1 overflow-x-hidden ${collapsed ? 'overflow-y-hidden' : 'overflow-y-auto'}`}>
        {visibleNavItems.map((item) => {
          const badgeCount = item.badge?.() || 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  isActive
                    ? 'bg-blue-500/20 text-blue-400 font-medium shadow-sm shadow-blue-500/5'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Active indicator bar */}
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-blue-400 rounded-r-full" />
                  )}
                  <item.icon size={20} className="flex-shrink-0" />
                  {!collapsed && (
                    <span className="text-sm whitespace-nowrap flex-1">{item.label}</span>
                  )}
                  {/* Badge */}
                  {badgeCount > 0 && !collapsed && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      item.to === '/tasks' ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-300'
                    }`}>
                      {badgeCount}
                    </span>
                  )}
                  {badgeCount > 0 && collapsed && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                  )}
                  {/* Tooltip when collapsed */}
                  {collapsed && (
                    <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap shadow-xl z-50 pointer-events-none">
                      {item.label}
                      {badgeCount > 0 && <span className="ml-1 text-blue-300">({badgeCount})</span>}
                    </div>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User + Logout */}
      {currentUser && (
        <div className="border-t border-slate-700/50 px-3 py-3 flex gap-3 flex-col align-start">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500/30 to-blue-600/30 rounded-full flex items-center justify-center text-blue-300 text-xs font-bold flex-shrink-0 ring-1 ring-blue-500/20">
              {currentUser.avatar}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-200 truncate">{currentUser.name}</p>
                <p className="text-[10px] text-slate-500 capitalize">{currentUser.role}</p>
              </div>
            )}
          </div>
          <button
            onClick={logout}
            className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Log out"
          >
            <LogOut size={18} className="flex-shrink-0" />
            {!collapsed && <span className="text-sm font-medium">Log Out</span>}
          </button>
        </div>
      )}

      {/* Collapse Button */}
      <button
        onClick={onToggle}
        className="flex items-center justify-center h-12 border-t border-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>
    </aside>
  );
}
