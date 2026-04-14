import { useState, useEffect, useRef } from 'react';
import { Bell, Search, LogOut, Clock, AlertTriangle, Command } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import GlobalSearch from '../ui/GlobalSearch';
import { formatDate } from '../../utils/helpers';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export default function Header({ title, subtitle }: HeaderProps) {
  const { state } = useApp();
  const { currentUser, logout } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const overdueTasks = state.tasks.filter(
    (t) => t.status !== 'done' && new Date(t.dueDate) < new Date()
  );
  const dueSoonTasks = state.tasks.filter((t) => {
    if (t.status === 'done') return false;
    const due = new Date(t.dueDate);
    const now = new Date();
    const diff = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 3;
  });
  const notifCount = overdueTasks.length + dueSoonTasks.length;

  // Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // Close notification dropdown on outside click
  useEffect(() => {
    if (!isNotifOpen) return;
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isNotifOpen]);

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-10 py-4 sm:py-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900 truncate">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {/* Search trigger */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-400 hover:bg-slate-100 hover:border-slate-300 transition-colors sm:w-64"
            >
              <Search size={16} />
              <span className="hidden sm:inline flex-1 text-left">Search...</span>
              <kbd className="hidden lg:flex items-center gap-0.5 px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] text-slate-400 font-mono">
                <Command size={10} />K
              </kbd>
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="relative p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                aria-label={`Notifications (${notifCount})`}
              >
                <Bell size={20} />
                {notifCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {notifCount > 9 ? '9+' : notifCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {isNotifOpen && (
                <div className="absolute right-0 top-12 w-[min(380px,calc(100vw-2rem))] bg-white border border-slate-200 rounded-xl shadow-xl z-50 animate-fade-in">
                  <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
                    <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                    <span className="text-[11px] text-slate-400">{notifCount} alerts</span>
                  </div>
                  <div className="max-h-[360px] overflow-y-auto">
                    {overdueTasks.length === 0 && dueSoonTasks.length === 0 && (
                      <div className="px-5 py-10 text-center">
                        <Bell size={28} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-sm text-slate-400">All caught up!</p>
                      </div>
                    )}
                    {overdueTasks.length > 0 && (
                      <div>
                        <div className="px-5 py-2 bg-red-50">
                          <span className="text-[10px] font-semibold text-red-600 uppercase tracking-wider flex items-center gap-1">
                            <AlertTriangle size={10} /> Overdue ({overdueTasks.length})
                          </span>
                        </div>
                        {overdueTasks.slice(0, 5).map((task) => (
                          <Link
                            key={task.id}
                            to="/tasks"
                            onClick={() => setIsNotifOpen(false)}
                            className="flex items-start gap-3 px-5 py-3 hover:bg-red-50/50 transition-colors"
                          >
                            <div className="w-2 h-2 bg-red-500 rounded-full mt-1.5 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm text-slate-800 truncate">{task.title}</p>
                              <p className="text-[11px] text-red-500">Due {formatDate(task.dueDate)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                    {dueSoonTasks.length > 0 && (
                      <div>
                        <div className="px-5 py-2 bg-amber-50">
                          <span className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider flex items-center gap-1">
                            <Clock size={10} /> Due Soon ({dueSoonTasks.length})
                          </span>
                        </div>
                        {dueSoonTasks.slice(0, 5).map((task) => (
                          <Link
                            key={task.id}
                            to="/tasks"
                            onClick={() => setIsNotifOpen(false)}
                            className="flex items-start gap-3 px-5 py-3 hover:bg-amber-50/50 transition-colors"
                          >
                            <div className="w-2 h-2 bg-amber-500 rounded-full mt-1.5 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm text-slate-800 truncate">{task.title}</p>
                              <p className="text-[11px] text-amber-600">Due {formatDate(task.dueDate)}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                  {notifCount > 0 && (
                    <div className="px-5 py-3 border-t border-slate-100">
                      <Link
                        to="/tasks"
                        onClick={() => setIsNotifOpen(false)}
                        className="text-xs text-blue-500 hover:text-blue-600 font-medium"
                      >
                        View all tasks →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User */}
            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-slate-200">
              <div className="w-8 h-8 sm:w-9 sm:h-9 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs sm:text-sm font-semibold flex-shrink-0">
                {currentUser?.avatar || 'U'}
              </div>
              <div className="hidden lg:block">
                <p className="text-sm font-semibold text-slate-900">{currentUser?.name || 'User'}</p>
                <p className="text-xs text-slate-500 capitalize">{currentUser?.role || 'guest'}</p>
              </div>
              <button
                onClick={logout}
                className="hidden sm:block p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-1"
                aria-label="Logout"
                title="Log out"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <GlobalSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
