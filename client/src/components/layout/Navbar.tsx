import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import logoImg from '@/assets/logo.png';
import { SUPPORTED_LANGUAGES } from '@/constants/languages';
import i18n, { applyDocumentLanguage } from '@/locales/i18n';
import { logoutUser } from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { clearAuth } from '@/store/authSlice';
import { setLanguage, toggleTheme } from '@/store/uiSlice';
import toast from 'react-hot-toast';

export function Navbar() {
  const { t } = useTranslation();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { theme, language } = useSelector((s: RootState) => s.ui);
  const { user, profile } = useSelector((s: RootState) => s.auth);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [schemesOpen, setSchemesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLanguageChange = (lang: string) => {
    dispatch(setLanguage(lang));
    i18n.changeLanguage(lang);
    applyDocumentLanguage(lang);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileOpen(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    dispatch(clearAuth());
    setProfileOpen(false);
    toast.success('Signed out successfully');
    navigate('/');
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img src={logoImg} alt="Yojana Mitra Logo" className="h-10 w-10 rounded-xl object-contain" />
          <div className="leading-tight">
            <div className="font-heading text-lg font-extrabold tracking-tight text-ink">
              Yojana <span className="text-primary">Mitra</span>
            </div>
            <div className="hidden text-[10px] font-medium text-ink-secondary sm:block">
              {t('brand.tagline')}
            </div>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main Navigation">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-mint text-primary' : 'text-ink-secondary hover:text-ink'
              }`
            }
          >
            {t('nav.home')}
          </NavLink>

          <div
            className="relative"
            onMouseEnter={() => setSchemesOpen(true)}
            onMouseLeave={() => setSchemesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setSchemesOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition hover:text-ink"
            >
              {t('nav.schemes')}
              <ChevronDown className="h-4 w-4" />
            </button>
            {schemesOpen ? (
              <div className="absolute left-0 top-full w-60 rounded-card border border-border bg-surface p-2 shadow-elevated">
                <Link
                  to="/schemes"
                  onClick={() => setSchemesOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-mint hover:text-primary"
                >
                  {t('nav.allSchemes')}
                </Link>
                <Link
                  to="/schemes/central"
                  onClick={() => setSchemesOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-mint hover:text-primary"
                >
                  {t('nav.centralSchemes')}
                </Link>
                <Link
                  to="/schemes/state"
                  onClick={() => setSchemesOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-mint hover:text-primary"
                >
                  {t('nav.stateSchemes')}
                </Link>
              </div>
            ) : null}
          </div>

          <NavLink
            to="/scholarships"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-mint text-primary' : 'text-ink-secondary hover:text-ink'
              }`
            }
          >
            {t('nav.scholarships')}
          </NavLink>

          <NavLink
            to="/jobs"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-mint text-primary' : 'text-ink-secondary hover:text-ink'
              }`
            }
          >
            {t('nav.jobs')}
          </NavLink>

          <NavLink
            to="/eligibility-checker"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-mint text-primary' : 'text-ink-secondary hover:text-ink'
              }`
            }
          >
            {t('nav.eligibilityChecker')}
          </NavLink>
        </nav>

        {/* Search + Controls */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <form onSubmit={handleSearch} className="relative w-56 xl:w-64">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              aria-label="Search opportunities"
              className="w-full rounded-xl border border-border bg-background py-1.5 pl-3.5 pr-9 text-sm text-ink placeholder:text-ink-secondary focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-primary"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-primary" />
            <select
              aria-label="Language selector"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="max-w-[130px] bg-transparent text-xs font-semibold text-ink focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-surface text-ink">
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => dispatch(toggleTheme())}
            aria-label="Toggle dark mode"
            className="rounded-xl border border-border bg-background p-2 text-ink transition hover:border-primary hover:text-primary"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-accent" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((p) => !p)}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-mint px-3 py-1.5 text-sm font-semibold text-primary"
              >
                <User className="h-4 w-4" />
                <span className="max-w-[110px] truncate">
                  {profile?.personal?.fullName || user.displayName || 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {profileOpen ? (
                <div className="absolute right-0 top-full mt-2 w-52 rounded-card border border-border bg-surface p-2 shadow-elevated">
                  <Link
                    to="/dashboard"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-mint hover:text-primary"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    {t('nav.dashboard')}
                  </Link>
                  {isAdmin ? (
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-mint hover:text-primary"
                    >
                      <Shield className="h-4 w-4" />
                      {t('nav.adminPanel')}
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-danger hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    {t('nav.logout')}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl border border-border px-3.5 py-1.5 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-primary px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => dispatch(toggleTheme())}
            aria-label="Toggle dark mode"
            className="rounded-xl border border-border p-2 text-ink"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-accent" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="rounded-xl border border-border p-2 text-ink"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen ? (
        <div className="border-t border-border bg-surface px-4 pb-5 pt-3 lg:hidden">
          <form onSubmit={handleSearch} className="relative mb-3">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              className="w-full rounded-xl border border-border bg-background py-2 pl-3.5 pr-9 text-sm text-ink"
            />
            <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-primary">
              <Search className="h-4 w-4" />
            </button>
          </form>

          <div className="grid gap-1 text-sm font-medium">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.home')}
            </Link>
            <Link to="/schemes" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.allSchemes')}
            </Link>
            <Link to="/schemes/central" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.centralSchemes')}
            </Link>
            <Link to="/schemes/state" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.stateSchemes')}
            </Link>
            <Link to="/scholarships" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.scholarships')}
            </Link>
            <Link to="/jobs" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.jobs')}
            </Link>
            <Link to="/jobs/psu" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.psuJobs')}
            </Link>
            <Link to="/internships" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-mint">
              {t('nav.internships')}
            </Link>
            <Link
              to="/eligibility-checker"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 font-semibold text-primary hover:bg-mint"
            >
              {t('nav.eligibilityChecker')}
            </Link>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
            <select
              aria-label="Mobile language selector"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="max-w-[180px] rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-ink"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>

            {user ? (
              <div className="flex gap-2">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white dark:text-navy"
                >
                  {t('nav.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-danger"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white dark:text-navy"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
