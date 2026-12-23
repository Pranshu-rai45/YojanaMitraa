import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  CheckSquare,
  Database,
  FolderTree,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Settings,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { logoutUser } from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { clearAuth } from '@/store/authSlice';
import toast from 'react-hot-toast';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/ai-discovery', label: 'AI Data Management', icon: Sparkles },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/schemes', label: 'Schemes', icon: Landmark },
  { to: '/admin/scholarships', label: 'Scholarships', icon: GraduationCap },
  { to: '/admin/jobs', label: 'Jobs & PSU', icon: Briefcase },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/imports', label: 'Data Imports', icon: Database },
  { to: '/admin/verification', label: 'Verification Queue', icon: CheckSquare },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/feedback', label: 'Feedback', icon: MessageSquareWarning },
  { to: '/admin/activity-logs', label: 'Activity Logs', icon: Activity },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { user } = useSelector((s: RootState) => s.auth);

  const handleLogout = async () => {
    await logoutUser();
    dispatch(clearAuth());
    toast.success('Signed out of Admin Portal');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0F172A] text-slate-200 transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="font-heading text-sm font-bold text-white">Yojana Mitra</div>
              <div className="text-[10px] uppercase tracking-wider text-[#2DD4BF]">
                {user?.role === 'super_admin' ? 'Super Admin' : 'Admin Console'}
              </div>
            </div>
          </Link>
          <button type="button" onClick={() => setOpen(false)} className="lg:hidden">
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Admin Navigation">
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#0F766E] text-white shadow-soft'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <Link
            to="/"
            className="mb-1.5 block rounded-xl px-3.5 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ← View Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-400 hover:bg-red-950/40"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Light Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-2 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-[#475569]">
              Signed in as {user?.email} ({user?.role})
            </span>
          </div>
          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#0F766E]">
            {user?.mfaEnrolled ? 'MFA Active' : 'Enable MFA in Firebase'}
          </span>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
