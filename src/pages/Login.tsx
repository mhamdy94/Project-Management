import { useState } from 'react';
import { FolderKanban, LogIn, Eye, EyeOff, AlertCircle, Zap, Shield, Users, BarChart3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password');
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      const result = login(username, password);
      if (!result.success) {
        setError(result.error || 'Login failed');
      }
      setIsLoading(false);
    }, 500);
  };

  const handleDemoLogin = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setSelectedDemo(user);
    setError('');
  };

  const features = [
    { icon: <BarChart3 size={16} />, text: 'Interactive dashboards & charts' },
    { icon: <Users size={16} />, text: 'Team evaluation system' },
    { icon: <Shield size={16} />, text: 'Role-based access control' },
    { icon: <Zap size={16} />, text: 'Real-time task tracking' },
  ];

  const demoAccounts = [
    { user: 'admin', pass: 'admin123', role: 'Admin', desc: 'Full access', color: 'border-red-200 bg-red-50/50 hover:bg-red-50', badge: 'bg-red-100 text-red-700' },
    { user: 'manager', pass: 'manager123', role: 'Manager', desc: 'Projects & team', color: 'border-blue-200 bg-blue-50/50 hover:bg-blue-50', badge: 'bg-blue-100 text-blue-700' },
    { user: 'sara', pass: 'sara123', role: 'Member', desc: 'Tasks & reports', color: 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
    { user: 'viewer', pass: 'viewer123', role: 'Viewer', desc: 'Read-only', color: 'border-slate-200 bg-slate-50/50 hover:bg-slate-50', badge: 'bg-slate-100 text-slate-700' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center px-16 py-12">
        <div className="max-w-md">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-500 rounded-2xl shadow-lg shadow-blue-500/30 mb-6">
            <FolderKanban size={28} className="text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3 leading-tight">
            Project & Task<br />Manager
          </h1>
          <p className="text-blue-300/70 text-base mb-10">
            Plan, track, and deliver projects with your team — all in one place.
          </p>
          <div className="space-y-4">
            {features.map((f, i) => (
              <div key={i} className="flex items-center gap-3 text-blue-200/60">
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                  {f.icon}
                </div>
                <span className="text-sm">{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="text-center mb-8 lg:hidden">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-500 rounded-2xl shadow-lg shadow-blue-500/30 mb-3">
              <FolderKanban size={28} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Project & Task Manager</h1>
          </div>

          <div className="bg-white rounded-2xl shadow-2xl shadow-black/20 p-7">
            <h2 className="text-lg font-semibold text-slate-900 mb-1">Sign in</h2>
            <p className="text-sm text-slate-400 mb-6">Enter your credentials to continue</p>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-lg flex items-center gap-2 text-sm animate-fade-in">
                <AlertCircle size={15} className="flex-shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setSelectedDemo(null); }}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-colors"
                  placeholder="Enter your username"
                  autoFocus
                  autoComplete="username"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setSelectedDemo(null); }}
                    className="w-full px-3.5 py-2.5 pr-10 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-colors"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:scale-[0.98] transition-all text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed shadow-sm shadow-blue-500/20"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn size={16} />
                    Sign In
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Access */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-3 text-center">Quick Demo Access</p>
              <div className="grid grid-cols-2 gap-2">
                {demoAccounts.map((cred) => (
                  <button
                    key={cred.user}
                    type="button"
                    onClick={() => handleDemoLogin(cred.user, cred.pass)}
                    className={`text-left px-3 py-2 rounded-lg border text-xs transition-all ${cred.color} ${selectedDemo === cred.user ? 'ring-2 ring-blue-400 ring-offset-1' : ''}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold ${cred.badge}`}>{cred.role}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">{cred.desc}</p>
                  </button>
                ))}
              </div>
              {selectedDemo && (
                <p className="text-[10px] text-blue-500 text-center mt-2 animate-fade-in">
                  Credentials filled — click Sign In
                </p>
              )}
            </div>
          </div>

          <p className="text-center text-blue-300/30 text-[11px] mt-5">
            Data persists in your browser's local storage
          </p>
        </div>
      </div>
    </div>
  );
}
