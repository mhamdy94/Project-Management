import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  FolderKanban,
  ListTodo,
  Users,
  CornerDownLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getStatusLabel } from '../../utils/helpers';

interface SearchResult {
  id: string;
  type: 'project' | 'task' | 'member';
  title: string;
  subtitle: string;
  path: string;
  icon: typeof FolderKanban;
  color?: string;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GlobalSearch({ isOpen, onClose }: GlobalSearchProps) {
  const { state, getMemberById, getProjectById } = useApp();
  const { projects, tasks, teamMembers } = state;
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const results = useMemo((): SearchResult[] => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const items: SearchResult[] = [];

    // Search projects
    projects.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) {
        items.push({
          id: p.id,
          type: 'project',
          title: p.name,
          subtitle: `${p.status} · $${(p.budget / 1000).toFixed(0)}K budget · ${p.progress}% complete`,
          path: `/projects/${p.id}`,
          icon: FolderKanban,
          color: p.color,
        });
      }
    });

    // Search tasks
    tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q) || t.tags.some((tag) => tag.toLowerCase().includes(q))) {
        const project = getProjectById(t.projectId);
        const member = t.assigneeId ? getMemberById(t.assigneeId) : null;
        items.push({
          id: t.id,
          type: 'task',
          title: t.title,
          subtitle: `${project?.name || 'Unknown'} · ${getStatusLabel(t.status)}${member ? ` · ${member.name}` : ''}`,
          path: `/tasks`,
          icon: ListTodo,
          color: project?.color,
        });
      }
    });

    // Search members
    teamMembers.forEach((m) => {
      if (m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.department.toLowerCase().includes(q)) {
        items.push({
          id: m.id,
          type: 'member',
          title: m.name,
          subtitle: `${m.role} · ${m.department}`,
          path: `/team`,
          icon: Users,
        });
      }
    });

    return items.slice(0, 12);
  }, [query, projects, tasks, teamMembers, getProjectById, getMemberById]);

  const handleSelect = (result: SearchResult) => {
    navigate(result.path);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, onClose]);

  if (!isOpen) return null;

  const typeLabels: Record<string, string> = { project: 'Projects', task: 'Tasks', member: 'Team' };
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.type] ??= []).push(r);
    return acc;
  }, {});

  let flatIndex = 0;

  return (
    <div className="fixed inset-0 z-[150] flex items-start justify-center pt-[15vh]">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[600px] mx-4 overflow-hidden animate-scale-in">
        {/* Search input */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200">
          <Search size={20} className="text-slate-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            placeholder="Search projects, tasks, team members..."
            className="flex-1 text-base text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
          />
          <kbd className="hidden sm:flex items-center gap-0.5 px-2 py-1 bg-slate-100 rounded text-[10px] text-slate-500 font-mono">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[400px] overflow-y-auto">
          {query.trim() && results.length === 0 && (
            <div className="px-5 py-12 text-center">
              <Search size={32} className="mx-auto text-slate-300 mb-3" />
              <p className="text-sm text-slate-500">No results found for "{query}"</p>
              <p className="text-xs text-slate-400 mt-1">Try searching with different keywords</p>
            </div>
          )}

          {!query.trim() && (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-slate-400">Start typing to search across all your data</p>
              <div className="flex items-center justify-center gap-4 mt-4">
                <span className="flex items-center gap-1 text-[11px] text-slate-400">
                  <FolderKanban size={12} /> Projects
                </span>
                <span className="flex items-center gap-1 text-[11px] text-slate-400">
                  <ListTodo size={12} /> Tasks
                </span>
                <span className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Users size={12} /> Team
                </span>
              </div>
            </div>
          )}

          {Object.entries(grouped).map(([type, items]) => (
            <div key={type}>
              <div className="px-5 py-2 bg-slate-50">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  {typeLabels[type]}
                </span>
              </div>
              {items.map((result) => {
                const idx = flatIndex++;
                return (
                  <button
                    key={result.id}
                    onClick={() => handleSelect(result)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors ${
                      selectedIndex === idx ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    {result.type === 'member' ? (
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Users size={16} className="text-blue-600" />
                      </div>
                    ) : (
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${result.color || '#3b82f6'}15` }}
                      >
                        <result.icon size={16} style={{ color: result.color || '#3b82f6' }} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{result.title}</p>
                      <p className="text-xs text-slate-500 truncate">{result.subtitle}</p>
                    </div>
                    {selectedIndex === idx && (
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <CornerDownLeft size={12} /> Open
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        {results.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1 text-[10px] text-slate-400">
                <kbd className="px-1 py-0.5 bg-white border border-slate-200 rounded text-[10px]">↑↓</kbd> Navigate
              </span>
              <span className="flex items-center gap-1 text-[10px] text-slate-400">
                <kbd className="px-1 py-0.5 bg-white border border-slate-200 rounded text-[10px]">↵</kbd> Open
              </span>
            </div>
            <span className="text-[10px] text-slate-400">{results.length} results</span>
          </div>
        )}
      </div>
    </div>
  );
}
