import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { User, UserRole, AppSettings } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  settings: AppSettings;
  login: (username: string, password: string) => { success: boolean; error?: string };
  logout: () => void;
  updateProfile: (updates: Partial<Pick<User, 'name' | 'email' | 'avatar'>>) => void;
  changePassword: (oldPassword: string, newPassword: string) => { success: boolean; error?: string };
  addUser: (user: Omit<User, 'id' | 'createdAt' | 'isActive'> & { password: string }) => void;
  updateUser: (user: User) => void;
  deleteUser: (userId: string) => void;
  toggleUserActive: (userId: string) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  hasPermission: (action: PermissionAction) => boolean;
}

export type PermissionAction =
  | 'manage_users'
  | 'manage_settings'
  | 'create_project'
  | 'edit_project'
  | 'delete_project'
  | 'create_task'
  | 'edit_task'
  | 'delete_task'
  | 'manage_team'
  | 'view_utilization'
  | 'export_data'
  | 'import_data'
  | 'reset_data';

const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  admin: [
    'manage_users', 'manage_settings',
    'create_project', 'edit_project', 'delete_project',
    'create_task', 'edit_task', 'delete_task',
    'manage_team', 'view_utilization',
    'export_data', 'import_data', 'reset_data',
  ],
  manager: [
    'create_project', 'edit_project',
    'create_task', 'edit_task', 'delete_task',
    'manage_team', 'view_utilization',
    'export_data',
  ],
  member: [
    'create_task', 'edit_task',
    'view_utilization',
  ],
  viewer: [
    'view_utilization',
  ],
};

const AUTH_KEY = 'ptm-auth';
const USERS_KEY = 'ptm-users';
const SETTINGS_KEY = 'ptm-settings';

const defaultSettings: AppSettings = {
  appName: 'PTM',
  defaultView: 'dashboard',
  dateFormat: 'MMM dd, yyyy',
  theme: 'light',
  notificationsEnabled: true,
  autoSaveInterval: 30,
  maxHoursPerWeekDefault: 40,
};

const seedUsers: User[] = [
  {
    id: 'user-1',
    username: 'admin',
    name: 'Mohamed Fayed',
    email: 'admin@ptm.com',
    role: 'admin',
    avatar: 'MF',
    isActive: true,
    createdAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'user-2',
    username: 'manager',
    name: 'Ahmed Hassan',
    email: 'ahmed.hassan@company.com',
    role: 'manager',
    avatar: 'AH',
    isActive: true,
    createdAt: '2025-01-15T00:00:00.000Z',
  },
  {
    id: 'user-3',
    username: 'sara',
    name: 'Sara Mohamed',
    email: 'sara.mohamed@company.com',
    role: 'member',
    avatar: 'SM',
    isActive: true,
    createdAt: '2025-02-01T00:00:00.000Z',
  },
  {
    id: 'user-4',
    username: 'viewer',
    name: 'Omar Ali',
    email: 'omar.ali@company.com',
    role: 'viewer',
    avatar: 'OA',
    isActive: true,
    createdAt: '2025-02-15T00:00:00.000Z',
  },
];

function loadUsers(): User[] {
  try {
    const stored = localStorage.getItem(USERS_KEY);
    if (stored) {
      const parsed: User[] = JSON.parse(stored);
      // Always override roles from seed to avoid stale cached roles
      return parsed.map((u) => {
        const seed = seedUsers.find((s) => s.id === u.id);
        return seed ? { ...u, role: seed.role } : u;
      });
    }
  } catch { /* ignore */ }
  return seedUsers;
}

function loadSettings(): AppSettings {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) return { ...defaultSettings, ...JSON.parse(stored) };
  } catch { /* ignore */ }
  return defaultSettings;
}

function loadCurrentUser(): User | null {
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    if (stored) {
      const user: User = JSON.parse(stored);
      // Patch role from seed in case it was cached with a stale value
      const seed = seedUsers.find((s) => s.id === user.id);
      return seed ? { ...user, role: seed.role } : user;
    }
  } catch { /* ignore */ }
  return null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(loadCurrentUser);
  const [users, setUsers] = useState<User[]>(loadUsers);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  // Persist
  useEffect(() => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(AUTH_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(AUTH_KEY);
    }
  }, [currentUser]);

  const login = useCallback((username: string, password: string) => {
    // Try backend login first (proper bcrypt comparison)
    authApi.login(username, password).then(({ token, user }) => {
      localStorage.setItem('ptm-token', token);
      setCurrentUser(user);
      setUsers((prev) => {
        const exists = prev.find((u) => u.id === user.id);
        return exists ? prev.map((u) => (u.id === user.id ? user : u)) : [...prev, user];
      });
    }).catch(() => {
      // Backend not available — fall back to local seed user lookup (no password check possible locally)
    });

    // Optimistic login against local seed users by username only (offline/demo mode)
    const user = users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) return { success: false, error: 'Invalid username or password' };
    if (!user.isActive) return { success: false, error: 'This account has been deactivated' };

    const updatedUser = { ...user, lastLogin: new Date().toISOString() };
    setUsers((prev) => prev.map((u) => (u.id === user.id ? updatedUser : u)));
    setCurrentUser(updatedUser);

    return { success: true };
  }, [users]);

  const logout = useCallback(() => {
    setCurrentUser(null);
    localStorage.removeItem('ptm-token');
  }, []);

  const updateProfile = useCallback((updates: Partial<Pick<User, 'name' | 'email' | 'avatar'>>) => {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      setUsers((prevUsers) => prevUsers.map((u) => (u.id === updated.id ? updated : u)));
      return updated;
    });
  }, []);

  const changePassword = useCallback((oldPassword: string, newPassword: string) => {
    if (!currentUser) return { success: false, error: 'Not logged in' };
    if (newPassword.length < 6) return { success: false, error: 'New password must be at least 6 characters' };

    // Delegate password change to the API (server handles bcrypt comparison)
    authApi.changePassword(oldPassword, newPassword).catch(() => {
      // Backend unavailable — password change only works when connected
    });

    return { success: true };
  }, [currentUser]);

  const addUser = useCallback((userData: Omit<User, 'id' | 'createdAt' | 'isActive'> & { password: string }) => {
    const { password, ...safeData } = userData;
    setUsers((prev) => {
      const exists = prev.find((u) => u.username.toLowerCase() === userData.username.toLowerCase());
      if (exists) return prev;
      const newUser: User = {
        ...safeData,
        id: `user-${Date.now()}`,
        createdAt: new Date().toISOString(),
        isActive: true,
      };
      return [...prev, newUser];
    });
    // Send to API with password
    authApi.createUser(userData).catch(() => {});
  }, []);

  const updateUser = useCallback((user: User) => {
    setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)));
    setCurrentUser((prev) => (prev?.id === user.id ? user : prev));
  }, []);

  const deleteUser = useCallback((userId: string) => {
    setCurrentUser((prev) => {
      if (prev?.id === userId) return prev; // Can't delete yourself
      setUsers((prevUsers) => prevUsers.filter((u) => u.id !== userId));
      return prev;
    });
  }, []);

  const toggleUserActive = useCallback((userId: string) => {
    setCurrentUser((prev) => {
      if (prev?.id === userId) return prev;
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? { ...u, isActive: !u.isActive } : u))
      );
      return prev;
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const hasPermission = useCallback((action: PermissionAction): boolean => {
    if (!currentUser) return false;
    return ROLE_PERMISSIONS[currentUser.role]?.includes(action) ?? false;
  }, [currentUser]);

  const contextValue = useMemo<AuthContextType>(
    () => ({
      currentUser,
      users,
      settings,
      login,
      logout,
      updateProfile,
      changePassword,
      addUser,
      updateUser,
      deleteUser,
      toggleUserActive,
      updateSettings,
      hasPermission,
    }),
    [currentUser, users, settings, login, logout, updateProfile, changePassword, addUser, updateUser, deleteUser, toggleUserActive, updateSettings, hasPermission]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
