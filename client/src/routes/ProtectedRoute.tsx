import type { UserRole } from '@shared/types';
import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { RootState } from '@/store';

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const { initialized, user } = useSelector((s: RootState) => s.auth);
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    const loginPath = allowedRoles?.some((r) => r === 'admin' || r === 'super_admin')
      ? '/admin/login'
      : '/login';
    return <Navigate to={loginPath} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
