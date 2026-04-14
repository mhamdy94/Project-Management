import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/ui/LoadingSpinner';
import Login from './pages/Login';
import { useAuth } from './context/AuthContext';
import type { PermissionAction } from './context/AuthContext';

// Lazy-load page components for code splitting
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Team = lazy(() => import('./pages/Team'));
const Utilization = lazy(() => import('./pages/Utilization'));
const Evaluations = lazy(() => import('./pages/Evaluations'));
const Settings = lazy(() => import('./pages/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** Renders children only if user has required permission, otherwise redirects to dashboard */
function ProtectedRoute({ permission, children }: { permission: PermissionAction; children: React.ReactNode }) {
  const { hasPermission } = useAuth();
  if (!hasPermission(permission)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Login />;
  }

  return (
    <ErrorBoundary>
      <Layout>
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/team" element={
              <ProtectedRoute permission="manage_team">
                <Team />
              </ProtectedRoute>
            } />
            <Route path="/evaluations" element={
              <ProtectedRoute permission="manage_team">
                <Evaluations />
              </ProtectedRoute>
            } />
            <Route path="/utilization" element={
              <ProtectedRoute permission="view_utilization">
                <Utilization />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </ErrorBoundary>
  );
}
