import { useState } from 'react';
import {
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Building2,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import { YojanaMitraChatbot } from '@/components/chatbot/YojanaMitraChatbot';
import { Navbar } from '@/components/layout/Navbar';
import { logoutUser } from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { clearAuth } from '@/store/authSlice';
import toast from 'react-hot-toast';

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/profile', label: 'My Profile', icon: User },
  { to: '/dashboard/recommended', label: 'Recommended For Me', icon: Sparkles },
  { to: '/dashboard/schemes', label: 'Government Schemes', icon: Landmark },
  { to: '/dashboard/scholarships', label: 'Scholarships', icon: GraduationCap },
  { to: '/dashboard/jobs', label: 'Government Jobs', icon: Briefcase },
  { to: '/dashboard/psu-jobs', label: 'PSU Jobs', icon: Building2 },
  { to: '/dashboard/eligibility-checker', label: 'Eligibility Checker', icon: CheckSquare },
  { to: '/dashboard/saved', label: 'Saved Opportunities', icon: Bookmark },
  { to: '/dashboard/applications', label: 'My Applications', icon: ClipboardCheck },
  { to: '/dashboard/documents', label: 'Documents Checklist', icon: FileCheck2 },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { notifications } = useSelector((s: RootState) => s.opportunities);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logoutUser();
    dispatch(clearAuth());
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background text-ink">
      <Navbar />

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Mobile Sidebar Toggle */}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-semibold shadow-elevated lg:hidden"
        >
          <Menu className="h-4 w-4 text-primary" />
          Dashboard Menu
        </button>

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto border-r border-border bg-surface p-4 transition-transform lg:static lg:z-auto lg:block lg:w-64 lg:shrink-0 lg:translate-x-0 lg:rounded-hero lg:border lg:shadow-soft ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <img src={logoImg} alt="Yojana Mitra" className="h-8 w-8" />
              <span className="font-heading font-bold">Yojana Mitra</span>
            </Link>
            <button type="button" onClick={() => setSidebarOpen(false)}>
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="User Dashboard Navigation">
            {SIDEBAR_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-primary text-white dark:text-navy'
                      : 'text-ink-secondary hover:bg-mint hover:text-primary'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.to === '/dashboard/notifications' && unreadCount > 0 ? (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-navy">
                    {unreadCount}
                  </span>
                ) : null}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-danger transition hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <YojanaMitraChatbot />
    </div>
  );
}
