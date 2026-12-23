import { lazy, Suspense } from 'react';
import { Toaster } from 'react-hot-toast';
import { Provider } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAppBootstrap } from '@/hooks/useAuthSync';
import { AdminLayout } from '@/layouts/AdminLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { store } from '@/store';

const HomePage = lazy(() => import('@/pages/public/HomePage').then((m) => ({ default: m.HomePage })));
const OpportunityCatalogPage = lazy(() =>
  import('@/pages/public/OpportunityCatalogPage').then((m) => ({ default: m.OpportunityCatalogPage })),
);
const OpportunityDetailPage = lazy(() =>
  import('@/pages/public/OpportunityDetailPage').then((m) => ({ default: m.OpportunityDetailPage })),
);
const EligibilityCheckerPage = lazy(() =>
  import('@/pages/public/EligibilityCheckerPage').then((m) => ({ default: m.EligibilityCheckerPage })),
);
const AboutPage = lazy(() => import('@/pages/public/InfoPages').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('@/pages/public/InfoPages').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('@/pages/public/InfoPages').then((m) => ({ default: m.FaqPage })));
const LegalPage = lazy(() => import('@/pages/public/InfoPages').then((m) => ({ default: m.LegalPage })));

const LoginPage = lazy(() => import('@/pages/auth/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/auth/AuthPages').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/AuthPages').then((m) => ({ default: m.ResetPasswordPage })),
);

const OnboardingPage = lazy(() =>
  import('@/pages/user/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const DashboardOverviewPage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.DashboardOverviewPage })),
);
const MyProfilePage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.MyProfilePage })),
);
const RecommendedForMePage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.RecommendedForMePage })),
);
const SavedOpportunitiesPage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.SavedOpportunitiesPage })),
);
const MyApplicationsPage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.MyApplicationsPage })),
);
const DocumentsChecklistPage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.DocumentsChecklistPage })),
);
const NotificationsPage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.NotificationsPage })),
);
const AiAssistantPage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.AiAssistantPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/user/DashboardPages').then((m) => ({ default: m.SettingsPage })),
);

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminAiDataManagementPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminAiDataManagementPage })),
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminOpportunityManagerPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminOpportunityManagerPage })),
);
const AdminImportsPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminImportsPage })),
);
const AdminVerificationPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminVerificationPage })),
);
const AdminNotificationsPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminNotificationsPage })),
);
const AdminSimpleCollectionPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminSimpleCollectionPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function AppRouter() {
  useAppBootstrap();

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/search"
            element={
              <OpportunityCatalogPage
                title="Search All Opportunities"
                description="Search across all verified government schemes, scholarships, PSU jobs, and internships."
                canonicalPath="/search"
              />
            }
          />
          <Route
            path="/schemes"
            element={
              <OpportunityCatalogPage
                title="All Government Schemes"
                description="Browse verified central and state government welfare, agriculture, healthcare, housing, and entrepreneurship schemes."
                canonicalPath="/schemes"
                fixedType="scheme"
              />
            }
          />
          <Route
            path="/schemes/central"
            element={
              <OpportunityCatalogPage
                title="Central Government Schemes"
                description="Nationwide welfare and subsidy schemes administered by Government of India ministries."
                canonicalPath="/schemes/central"
                fixedType="scheme"
                fixedLevel="central"
              />
            }
          />
          <Route
            path="/schemes/state"
            element={
              <OpportunityCatalogPage
                title="State Government Schemes"
                description="State-specific welfare, skill development, and regional benefit programmes."
                canonicalPath="/schemes/state"
                fixedType="scheme"
                fixedLevel="state"
              />
            }
          />
          <Route
            path="/scholarships"
            element={
              <OpportunityCatalogPage
                title="Scholarships Directory"
                description="Central, state, merit-based, income-based, minority, girl student, disability, and engineering scholarships."
                canonicalPath="/scholarships"
                fixedType="scholarship"
              />
            }
          />
          <Route
            path="/jobs"
            element={
              <OpportunityCatalogPage
                title="Government & PSU Jobs"
                description="Discover SSC, UPSC, ISRO, DRDO, Railway, Banking, State PSC, and PSU recruitment profiles with explicit final-year rules."
                canonicalPath="/jobs"
                fixedType="job"
              />
            }
          />
          <Route
            path="/jobs/psu"
            element={
              <OpportunityCatalogPage
                title="PSU Recruitment & Engineering Jobs"
                description="Public Sector Undertaking (BHEL, ONGC, NTPC, BEL, GAIL) engineering and executive career profiles."
                canonicalPath="/jobs/psu"
                fixedType="job"
                fixedLevel="psu"
              />
            }
          />
          <Route
            path="/internships"
            element={
              <OpportunityCatalogPage
                title="Government Internships"
                description="Official government ministry and policy internships for undergraduate, B.Tech, and postgraduate students."
                canonicalPath="/internships"
                fixedType="internship"
              />
            }
          />
          <Route path="/schemes/:slug" element={<OpportunityDetailPage />} />
          <Route path="/scholarships/:slug" element={<OpportunityDetailPage />} />
          <Route path="/jobs/:slug" element={<OpportunityDetailPage />} />
          <Route path="/eligibility-checker" element={<EligibilityCheckerPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy-policy" element={<LegalPage kind="privacy" />} />
          <Route path="/terms" element={<LegalPage kind="terms" />} />
          <Route path="/disclaimer" element={<LegalPage kind="disclaimer" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin/login" element={<LoginPage adminMode />} />
        </Route>

        {/* Authenticated Onboarding */}
        <Route element={<ProtectedRoute />}>
          <Route element={<PublicLayout />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>

          {/* User Dashboard */}
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardOverviewPage />} />
            <Route path="profile" element={<MyProfilePage />} />
            <Route path="recommended" element={<RecommendedForMePage />} />
            <Route
              path="schemes"
              element={
                <OpportunityCatalogPage
                  title="Government Schemes"
                  description="Schemes evaluated against your profile."
                  canonicalPath="/dashboard/schemes"
                  fixedType="scheme"
                />
              }
            />
            <Route
              path="scholarships"
              element={
                <OpportunityCatalogPage
                  title="Scholarships"
                  description="Scholarships evaluated against your student profile."
                  canonicalPath="/dashboard/scholarships"
                  fixedType="scholarship"
                />
              }
            />
            <Route
              path="jobs"
              element={
                <OpportunityCatalogPage
                  title="Government Jobs"
                  description="Government recruitment evaluated against your qualification and branch."
                  canonicalPath="/dashboard/jobs"
                  fixedType="job"
                />
              }
            />
            <Route
              path="psu-jobs"
              element={
                <OpportunityCatalogPage
                  title="PSU Jobs"
                  description="PSU engineering & executive profiles."
                  canonicalPath="/dashboard/psu-jobs"
                  fixedType="job"
                  fixedLevel="psu"
                />
              }
            />
            <Route path="eligibility-checker" element={<EligibilityCheckerPage />} />
            <Route path="saved" element={<SavedOpportunitiesPage />} />
            <Route path="applications" element={<MyApplicationsPage />} />
            <Route path="documents" element={<DocumentsChecklistPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="ai-assistant" element={<AiAssistantPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Admin Console (RBAC enforced on both client & server/Firestore) */}
        <Route element={<ProtectedRoute allowedRoles={['admin', 'super_admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="ai-discovery" element={<AdminAiDataManagementPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route
              path="schemes"
              element={<AdminOpportunityManagerPage opportunityType="scheme" title="Scheme Management" />}
            />
            <Route
              path="scholarships"
              element={
                <AdminOpportunityManagerPage opportunityType="scholarship" title="Scholarship Management" />
              }
            />
            <Route
              path="jobs"
              element={<AdminOpportunityManagerPage opportunityType="job" title="Job & PSU Management" />}
            />
            <Route path="categories" element={<AdminSimpleCollectionPage kind="categories" />} />
            <Route path="imports" element={<AdminImportsPage />} />
            <Route path="verification" element={<AdminVerificationPage />} />
            <Route path="notifications" element={<AdminNotificationsPage />} />
            <Route path="analytics" element={<AdminDashboardPage />} />
            <Route path="feedback" element={<AdminSimpleCollectionPage kind="feedback" />} />
            <Route path="activity-logs" element={<AdminSimpleCollectionPage kind="logs" />} />
            <Route path="settings" element={<AdminSimpleCollectionPage kind="settings" />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AppRouter />
        <Toaster position="top-right" />
      </BrowserRouter>
    </Provider>
  );
}
