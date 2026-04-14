import { useState } from 'react';
import {
  RefreshCw, Download, Upload, Trash2, Check, User as UserIcon,
  Shield, Settings as SettingsIcon, Database, Edit2,
  Eye, EyeOff, ToggleLeft, ToggleRight, Save, Lock,
  UserPlus, AlertCircle,
} from 'lucide-react';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import { seedData } from '../data/seedData';
import { User, UserRole, AppSettings } from '../types';

type SettingsTab = 'profile' | 'app' | 'users' | 'data';

export default function Settings() {
  const { state, dispatch } = useApp();
  const { currentUser, users, settings, updateProfile, changePassword, addUser, updateUser, deleteUser, toggleUserActive, updateSettings, hasPermission } = useAuth();
  const [notification, setNotification] = useState('');
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  // --- Profile state ---
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    avatar: currentUser?.avatar || '',
  });
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passError, setPassError] = useState('');

  const handleSaveProfile = () => {
    updateProfile(profileForm);
    showNotification('Profile updated successfully');
  };

  const handleChangePassword = () => {
    setPassError('');
    if (!passwordForm.oldPassword || !passwordForm.newPassword) {
      setPassError('All fields are required');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPassError('New passwords do not match');
      return;
    }
    const result = changePassword(passwordForm.oldPassword, passwordForm.newPassword);
    if (result.success) {
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      showNotification('Password changed successfully');
    } else {
      setPassError(result.error || 'Failed to change password');
    }
  };

  // --- App Settings state ---
  const [appForm, setAppForm] = useState<AppSettings>({ ...settings });

  const handleSaveAppSettings = () => {
    updateSettings(appForm);
    showNotification('Application settings saved');
  };

  // --- User Management ---
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userForm, setUserForm] = useState({
    username: '',
    password: '',
    name: '',
    email: '',
    role: 'member' as UserRole,
    avatar: '',
  });

  const resetUserForm = () => {
    setUserForm({ username: '', password: '', name: '', email: '', role: 'member', avatar: '' });
    setEditingUser(null);
  };

  const openEditUser = (user: User) => {
    setEditingUser(user);
    setUserForm({
      username: user.username,
      password: '',
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    });
    setIsUserModalOpen(true);
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.username.trim() || !userForm.name.trim()) return;
    if (editingUser) {
      const updatedUser: User = {
        ...editingUser,
        username: userForm.username,
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
        avatar: userForm.avatar || userForm.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
      };
      updateUser(updatedUser);
      // If password was provided, update it via API
      if (userForm.password) {
        authApi.updateUser(editingUser.id, { password: userForm.password }).catch(() => {});
      }
      showNotification(`User "${userForm.name}" updated`);
    } else {
      if (!userForm.password) return;
      addUser({
        username: userForm.username,
        password: userForm.password,
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
        avatar: userForm.avatar || userForm.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
      });
      showNotification(`User "${userForm.name}" created`);
    }
    setIsUserModalOpen(false);
    resetUserForm();
  };

  const handleDeleteUser = (user: User) => {
    if (user.id === currentUser?.id) return;
    if (window.confirm(`Delete user "${user.name}"? This cannot be undone.`)) {
      deleteUser(user.id);
      showNotification(`User "${user.name}" deleted`);
    }
  };

  // --- Data management ---
  const handleResetData = () => {
    if (window.confirm('This will reset all project data to defaults. Are you sure?')) {
      dispatch({
        type: 'SET_STATE',
        payload: {
          teamMembers: seedData.teamMembers,
          projects: seedData.projects,
          tasks: seedData.tasks,
          activityLogs: [],
          projectNotes: [],
        },
      });
      showNotification('Data has been reset to defaults');
    }
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(state, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ptm-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Data exported successfully');
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string);
          if (data.teamMembers && data.projects && data.tasks) {
            dispatch({ type: 'SET_STATE', payload: { ...data, activityLogs: data.activityLogs || [], projectNotes: data.projectNotes || [] } });
            showNotification('Data imported successfully');
          } else {
            alert('Invalid data format');
          }
        } catch {
          alert('Failed to parse the import file');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleClearAll = () => {
    if (window.confirm('This will DELETE ALL project data. This cannot be undone. Continue?')) {
      dispatch({
        type: 'SET_STATE',
        payload: { teamMembers: [], projects: [], tasks: [], activityLogs: [], projectNotes: [] },
      });
      showNotification('All data cleared');
    }
  };

  const getRoleBadge = (role: UserRole) => {
    const styles: Record<UserRole, string> = {
      admin: 'bg-red-100 text-red-700',
      manager: 'bg-blue-100 text-blue-700',
      member: 'bg-green-100 text-green-700',
      viewer: 'bg-slate-100 text-slate-600',
    };
    return styles[role];
  };

  const tabs = [
    { key: 'profile' as SettingsTab, label: 'Profile', icon: UserIcon },
    { key: 'app' as SettingsTab, label: 'App Settings', icon: SettingsIcon },
    ...(hasPermission('manage_users') ? [{ key: 'users' as SettingsTab, label: 'User Management', icon: Shield }] : []),
    { key: 'data' as SettingsTab, label: 'Data', icon: Database },
  ];

  return (
    <div className="min-h-screen">
      <Header title="Settings" subtitle="Manage your profile, application settings, and users" />

      <div className="p-4 sm:p-6 lg:p-10!">
        {notification && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-5! py-4! rounded-lg flex items-center gap-3 animate-pulse max-w-4xl">
            <Check size={16} />
            <span className="text-sm">{notification}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1.5! mb-8 w-full sm:w-fit overflow-x-auto">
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

        <div className="max-w-4xl">
          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Profile Info */}
              <div className="bg-white rounded-xl border border-slate-200 p-8!">
                <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">
                  <UserIcon size={18} className="text-blue-500" />
                  Profile Information
                </h3>
                <div className="flex items-start gap-8">
                  <div className="flex-shrink-0 text-center">
                    <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center text-white text-2xl font-bold mb-2">
                      {profileForm.avatar || 'U'}
                    </div>
                    <span className={`text-[11px] px-2! py-0.5! rounded-full font-medium ${getRoleBadge(currentUser?.role || 'viewer')}`}>
                      {currentUser?.role?.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                        <input
                          type="text"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                        <input
                          type="email"
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                          className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Avatar Initials</label>
                        <input
                          type="text"
                          value={profileForm.avatar}
                          maxLength={3}
                          onChange={(e) => setProfileForm({ ...profileForm, avatar: e.target.value.toUpperCase() })}
                          className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Username</label>
                        <input
                          type="text"
                          value={currentUser?.username || ''}
                          disabled
                          className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-500"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={handleSaveProfile}
                        className="flex items-center gap-2 px-5! py-2.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                      >
                        <Save size={16} /> Save Profile
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Change Password */}
              <div className="bg-white rounded-xl border border-slate-200 p-8!">
                <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">
                  <Lock size={18} className="text-amber-500" />
                  Change Password
                </h3>
                {passError && (
                  <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4! py-3! rounded-lg flex items-center gap-2 text-sm">
                    <AlertCircle size={16} /> {passError}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Current Password</label>
                    <div className="relative">
                      <input
                        type={showOldPass ? 'text' : 'password'}
                        value={passwordForm.oldPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                        className="w-full px-3! py-2! pr-10! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                      />
                      <button type="button" onClick={() => setShowOldPass(!showOldPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                        {showOldPass ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                        className="w-full px-3! py-2! pr-10! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                      />
                      <button type="button" onClick={() => setShowNewPass(!showNewPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                        {showNewPass ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirm New Password</label>
                    <input
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={handleChangePassword}
                    className="flex items-center gap-2 px-5! py-2.5! bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors text-sm font-medium"
                  >
                    <Lock size={16} /> Change Password
                  </button>
                </div>
              </div>

              {/* Account Info */}
              <div className="bg-white rounded-xl border border-slate-200 p-8!">
                <h3 className="text-base font-semibold text-slate-900 mb-4">Account Info</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Role</span>
                    <span className={`text-xs px-2! py-1! rounded-full font-medium ${getRoleBadge(currentUser?.role || 'viewer')}`}>
                      {currentUser?.role}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Member Since</span>
                    <span className="font-medium text-slate-800">{currentUser?.createdAt ? new Date(currentUser.createdAt).toLocaleDateString() : '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Last Login</span>
                    <span className="font-medium text-slate-800">{currentUser?.lastLogin ? new Date(currentUser.lastLogin).toLocaleString() : '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Storage</span>
                    <span className="font-medium text-green-600">Local Browser (Persistent)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* APP SETTINGS TAB */}
          {activeTab === 'app' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-8!">
                <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">
                  <SettingsIcon size={18} className="text-blue-500" />
                  Application Settings
                </h3>
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Application Name</label>
                      <input
                        type="text"
                        value={appForm.appName}
                        onChange={(e) => setAppForm({ ...appForm, appName: e.target.value })}
                        className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        disabled={!hasPermission('manage_settings')}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Default View</label>
                      <select
                        value={appForm.defaultView}
                        onChange={(e) => setAppForm({ ...appForm, defaultView: e.target.value as AppSettings['defaultView'] })}
                        className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        disabled={!hasPermission('manage_settings')}
                      >
                        <option value="dashboard">Dashboard</option>
                        <option value="projects">Projects</option>
                        <option value="tasks">Tasks</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Date Format</label>
                      <select
                        value={appForm.dateFormat}
                        onChange={(e) => setAppForm({ ...appForm, dateFormat: e.target.value as AppSettings['dateFormat'] })}
                        className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="MMM dd, yyyy">MMM dd, yyyy (Mar 04, 2026)</option>
                        <option value="dd/MM/yyyy">dd/MM/yyyy (04/03/2026)</option>
                        <option value="yyyy-MM-dd">yyyy-MM-dd (2026-03-04)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Default Hours/Week</label>
                      <input
                        type="number"
                        min="1"
                        max="80"
                        value={appForm.maxHoursPerWeekDefault}
                        onChange={(e) => setAppForm({ ...appForm, maxHoursPerWeekDefault: Number(e.target.value) })}
                        className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  {/* Toggle settings */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-800">Notifications</p>
                        <p className="text-xs text-slate-400">Enable in-app notifications for task updates</p>
                      </div>
                      <button
                        onClick={() => setAppForm({ ...appForm, notificationsEnabled: !appForm.notificationsEnabled })}
                        className="text-slate-400 hover:text-blue-500 transition-colors"
                      >
                        {appForm.notificationsEnabled
                          ? <ToggleRight size={32} className="text-blue-500" />
                          : <ToggleLeft size={32} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-100">
                    <button
                      onClick={handleSaveAppSettings}
                      className="flex items-center gap-2 px-5! py-2.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                    >
                      <Save size={16} /> Save Settings
                    </button>
                  </div>
                </div>
              </div>

              {/* App Info (read-only) */}
              <div className="bg-white rounded-xl border border-slate-200 p-8!">
                <h3 className="text-base font-semibold text-slate-900 mb-5">System Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-sm">
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Version</span>
                    <span className="font-medium text-slate-800">1.0.0</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Projects</span>
                    <span className="font-medium text-slate-800">{state.projects.length}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Tasks</span>
                    <span className="font-medium text-slate-800">{state.tasks.length}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Team Members</span>
                    <span className="font-medium text-slate-800">{state.teamMembers.length}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Users</span>
                    <span className="font-medium text-slate-800">{users.length}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-xs mb-1">Storage</span>
                    <span className="font-medium text-green-600">Local Browser (Persistent)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* USERS TAB */}
          {activeTab === 'users' && hasPermission('manage_users') && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-8!">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                    <Shield size={18} className="text-purple-500" />
                    User Management
                  </h3>
                  <button
                    onClick={() => { resetUserForm(); setIsUserModalOpen(true); }}
                    className="flex items-center gap-2 px-4! py-2! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                  >
                    <UserPlus size={16} /> Add User
                  </button>
                </div>

                {/* Role Legend */}
                <div className="flex items-center gap-3 mb-5 flex-wrap">
                  {(['admin', 'manager', 'member', 'viewer'] as UserRole[]).map((role) => (
                    <span key={role} className={`text-[11px] px-2! py-1! rounded-full font-medium ${getRoleBadge(role)}`}>
                      {role}: {role === 'admin' ? 'Full access' : role === 'manager' ? 'Create & manage' : role === 'member' ? 'Create tasks' : 'View only'}
                    </span>
                  ))}
                </div>

                {/* Users list */}
                <div className="space-y-3">
                  {users.map((user) => (
                    <div
                      key={user.id}
                      className={`flex items-center gap-4 p-4! rounded-lg border transition-all ${
                        !user.isActive ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200 hover:border-blue-200'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 ${
                        user.isActive ? 'bg-blue-500' : 'bg-slate-400'
                      }`}>
                        {user.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                          {user.id === currentUser?.id && (
                            <span className="text-[10px] bg-blue-100 text-blue-600 px-1.5! py-0.5! rounded-full">You</span>
                          )}
                          {!user.isActive && (
                            <span className="text-[10px] bg-red-100 text-red-600 px-1.5! py-0.5! rounded-full">Inactive</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">@{user.username} · {user.email}</p>
                      </div>
                      <span className={`text-[11px] px-2.5! py-1! rounded-full font-medium ${getRoleBadge(user.role)}`}>
                        {user.role}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => toggleUserActive(user.id)}
                          disabled={user.id === currentUser?.id}
                          className={`p-2! rounded-lg transition-colors ${
                            user.id === currentUser?.id
                              ? 'text-slate-300 cursor-not-allowed'
                              : user.isActive
                                ? 'text-green-500 hover:bg-green-50'
                                : 'text-slate-400 hover:bg-slate-100'
                          }`}
                          title={user.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {user.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                        </button>
                        <button
                          onClick={() => openEditUser(user)}
                          className="p-2! text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user)}
                          disabled={user.id === currentUser?.id}
                          className={`p-2! rounded-lg transition-colors ${
                            user.id === currentUser?.id
                              ? 'text-slate-300 cursor-not-allowed'
                              : 'text-slate-400 hover:text-red-500 hover:bg-red-50'
                          }`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* DATA TAB */}
          {activeTab === 'data' && (
            <div className="bg-white rounded-xl border border-slate-200 p-8!">
              <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">
                <Database size={18} className="text-green-500" />
                Data Management
              </h3>
              <div className="space-y-4">
                {hasPermission('export_data') && (
                  <button
                    onClick={handleExportData}
                    className="w-full flex items-center gap-4 px-5! py-4! text-sm text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <Download size={18} className="text-blue-500" />
                    <div className="text-left">
                      <p className="font-medium">Export Data</p>
                      <p className="text-xs text-slate-400 mt-0.5">Download all project data as a JSON file</p>
                    </div>
                  </button>
                )}

                {hasPermission('import_data') && (
                  <button
                    onClick={handleImportData}
                    className="w-full flex items-center gap-4 px-5! py-4! text-sm text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <Upload size={18} className="text-green-500" />
                    <div className="text-left">
                      <p className="font-medium">Import Data</p>
                      <p className="text-xs text-slate-400 mt-0.5">Load data from a previously exported JSON file</p>
                    </div>
                  </button>
                )}

                {hasPermission('reset_data') && (
                  <>
                    <button
                      onClick={handleResetData}
                      className="w-full flex items-center gap-4 px-5! py-4! text-sm text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <RefreshCw size={18} className="text-amber-500" />
                      <div className="text-left">
                        <p className="font-medium">Reset to Defaults</p>
                        <p className="text-xs text-slate-400 mt-0.5">Restore all project data to the original sample data</p>
                      </div>
                    </button>

                    <button
                      onClick={handleClearAll}
                      className="w-full flex items-center gap-4 px-5! py-4! text-sm text-red-700 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={18} className="text-red-500" />
                      <div className="text-left">
                        <p className="font-medium">Clear All Data</p>
                        <p className="text-xs text-red-400 mt-0.5">Permanently delete all projects, tasks, and team data</p>
                      </div>
                    </button>
                  </>
                )}

                {!hasPermission('export_data') && !hasPermission('import_data') && !hasPermission('reset_data') && (
                  <div className="text-center py-10!">
                    <Lock size={24} className="mx-auto text-slate-300 mb-3" />
                    <p className="text-sm text-slate-400">You don't have permission to manage data</p>
                    <p className="text-xs text-slate-300 mt-1">Contact an admin to request access</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit User Modal */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => { setIsUserModalOpen(false); resetUserForm(); }}
        title={editingUser ? 'Edit User' : 'Add New User'}
        size="md"
      >
        <form onSubmit={handleUserSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Username *</label>
              <input
                type="text"
                required
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="username"
                disabled={!!editingUser}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password {editingUser ? '(leave blank to keep)' : '*'}
              </label>
              <input
                type="password"
                required={!editingUser}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder={editingUser ? '••••••' : 'Password'}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name *</label>
              <input
                type="text"
                required
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="Full Name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="user@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="admin">Admin — Full access</option>
                <option value="manager">Manager — Create & manage projects</option>
                <option value="member">Member — Create & edit tasks</option>
                <option value="viewer">Viewer — View only</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Avatar Initials</label>
              <input
                type="text"
                value={userForm.avatar}
                maxLength={3}
                onChange={(e) => setUserForm({ ...userForm, avatar: e.target.value.toUpperCase() })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                placeholder="e.g. JD"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={() => { setIsUserModalOpen(false); resetUserForm(); }}
              className="px-4! py-2! text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6! py-2! bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
            >
              {editingUser ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
