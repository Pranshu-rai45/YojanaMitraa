import { useMemo, useState } from 'react';
import {
  Bell,
  BookmarkCheck,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Landmark,
  Briefcase,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { rankOpportunities } from '@shared/eligibility/engine';
import type { ApplicationRecord, ApplicationStatus, ChatMessage } from '@shared/types';
import { formatDateIST, isClosingSoonIST } from '@shared/utils/dates';
import { OpportunityCard } from '@/components/cards/OpportunityCard';
import { SeoHead } from '@/components/common/SeoHead';
import { EmptyState } from '@/components/common/SkeletonCard';
import { APPLICATION_STATUSES, INDIAN_STATES, QUALIFICATION_OPTIONS } from '@/constants';
import { SUPPORTED_LANGUAGES } from '@/constants/languages';
import i18n, { applyDocumentLanguage } from '@/locales/i18n';
import { apiRequest } from '@/services/apiClient';
import { sendChatbotMessage } from '@/services/chatbotService';
import {
  markNotificationAsRead,
  reauthenticateAndDeleteAccount,
  saveUserProfile,
  toggleUserBookmark,
  upsertUserApplication,
} from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { clearAuth, setUserProfile } from '@/store/authSlice';
import {
  markNotificationReadLocally,
  setApplications,
  setBookmarks,
} from '@/store/opportunitiesSlice';
import { setLanguage, toggleTheme } from '@/store/uiSlice';
import toast from 'react-hot-toast';

export function DashboardOverviewPage() {
  const { user, profile } = useSelector((s: RootState) => s.auth);
  const { items, bookmarks, applications, notifications } = useSelector(
    (s: RootState) => s.opportunities,
  );
  const { recentlyViewedIds } = useSelector((s: RootState) => s.ui);

  const ranked = useMemo(() => rankOpportunities(items, profile ?? {}), [items, profile]);
  const eligibleMatches = ranked.filter((r) => r.evaluation.status !== 'Does Not Meet Listed Criteria');

  const matchingSchemes = eligibleMatches.filter((r) => r.opportunity.opportunityType === 'scheme');
  const matchingScholarships = eligibleMatches.filter(
    (r) => r.opportunity.opportunityType === 'scholarship',
  );
  const matchingJobs = eligibleMatches.filter(
    (r) => r.opportunity.opportunityType === 'job' || r.opportunity.opportunityType === 'internship',
  );
  const closingSoon = eligibleMatches.filter((r) =>
    isClosingSoonIST(r.opportunity.applicationDeadline, 14),
  );
  const recentlyViewed = items.filter((i) => recentlyViewedIds.includes(i.id));

  const summaryCards = [
    { label: 'Matching Schemes', value: matchingSchemes.length, icon: Landmark, to: '/dashboard/schemes' },
    {
      label: 'Matching Scholarships',
      value: matchingScholarships.length,
      icon: GraduationCap,
      to: '/dashboard/scholarships',
    },
    { label: 'Matching Jobs', value: matchingJobs.length, icon: Briefcase, to: '/dashboard/jobs' },
    { label: 'Saved Opportunities', value: bookmarks.length, icon: BookmarkCheck, to: '/dashboard/saved' },
    { label: 'Applied / Tracked', value: applications.length, icon: ClipboardList, to: '/dashboard/applications' },
    { label: 'Upcoming Deadlines', value: closingSoon.length, icon: CalendarClock, to: '/dashboard/recommended' },
  ];

  const completion = profile?.profileCompletionPercentage ?? 15;

  return (
    <div className="space-y-6">
      <SeoHead title="Dashboard Overview" description="Your Yojana Mitra citizen dashboard." noIndex />

      {/* Welcome & Profile Completion */}
      <div className="rounded-hero border border-border bg-surface p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-ink">
              Welcome, {profile?.personal?.fullName || user?.displayName || 'Citizen'}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              {profile?.personal?.state
                ? `Showing personalized opportunities for ${profile.personal.state}`
                : 'Complete your profile to unlock exact state, income, and branch matching.'}
            </p>
          </div>
          <Link
            to="/onboarding"
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
          >
            {completion < 80 ? 'Complete Onboarding' : 'Update Wizard'}
          </Link>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-ink-secondary">Profile Completion</span>
            <span className="text-primary">{completion}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${completion}%` }} />
          </div>
        </div>
      </div>

      {/* Summary Cards (100% real calculated counts) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="flex items-center justify-between rounded-card border border-border bg-surface p-5 shadow-soft transition hover:border-primary"
          >
            <div>
              <div className="text-xs font-medium text-ink-secondary">{card.label}</div>
              <div className="mt-1 font-heading text-2xl font-extrabold text-ink">{card.value}</div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mint text-primary">
              <card.icon className="h-5 w-5" />
            </div>
          </Link>
        ))}
      </div>

      {/* Top Recommendation Explanations */}
      <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold text-ink">Top Personalized Matches</h2>
          <Link to="/dashboard/recommended" className="text-xs font-semibold text-primary hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {eligibleMatches.slice(0, 4).map(({ opportunity, evaluation }) => (
            <OpportunityCard key={opportunity.id} opportunity={opportunity} evaluation={evaluation} />
          ))}
        </div>
      </div>

      {/* Application Status & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-ink">Application Tracker Overview</h2>
            <Link to="/dashboard/applications" className="text-xs font-semibold text-primary hover:underline">
              Manage →
            </Link>
          </div>
          {applications.length === 0 ? (
            <p className="text-sm text-ink-secondary">
              No tracked applications yet. Open any scheme, scholarship, or job and click &ldquo;Track Application&rdquo;.
            </p>
          ) : (
            <div className="space-y-2.5">
              {applications.slice(0, 4).map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
                >
                  <span className="truncate font-medium text-ink">{app.opportunityTitle}</span>
                  <span className="shrink-0 rounded-full bg-mint px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-ink">Recent Notifications</h2>
            <Link to="/dashboard/notifications" className="text-xs font-semibold text-primary hover:underline">
              All notifications →
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-ink-secondary">You are all caught up. No new alerts right now.</p>
          ) : (
            <div className="space-y-2.5">
              {notifications.slice(0, 4).map((n) => (
                <div key={n.id} className="rounded-xl border border-border bg-background p-3 text-xs">
                  <div className="font-semibold text-ink">{n.title}</div>
                  <div className="mt-0.5 text-ink-secondary">{n.body}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 ? (
        <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
          <h2 className="mb-4 font-heading text-lg font-bold text-ink">Recently Viewed Opportunities</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentlyViewed.slice(0, 3).map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function RecommendedForMePage() {
  const { items } = useSelector((s: RootState) => s.opportunities);
  const { profile } = useSelector((s: RootState) => s.auth);
  const ranked = useMemo(() => rankOpportunities(items, profile ?? {}), [items, profile]);

  return (
    <div className="space-y-6">
      <SeoHead title="Recommended For Me" description="Personalized opportunities ranked by eligibility." noIndex />
      <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
        <div className="flex items-center gap-2 text-primary">
          <Sparkles className="h-5 w-5" />
          <h1 className="font-heading text-2xl font-extrabold text-ink">Recommended For Me</h1>
        </div>
        <p className="mt-1 text-sm text-ink-secondary">
          Evaluated deterministically using your saved profile. Update your profile any time to recalculate.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {ranked.map(({ opportunity, evaluation }) => (
          <OpportunityCard key={opportunity.id} opportunity={opportunity} evaluation={evaluation} />
        ))}
      </div>
    </div>
  );
}

export function MyProfilePage() {
  const dispatch = useDispatch<AppDispatch>();
  const { profile, user } = useSelector((s: RootState) => s.auth);

  const [fullName, setFullName] = useState(profile?.personal?.fullName || user?.displayName || '');
  const [state, setState] = useState(profile?.personal?.state || '');
  const [income, setIncome] = useState(
    profile?.economicSocial?.annualFamilyIncome !== undefined
      ? String(profile.economicSocial.annualFamilyIncome)
      : '',
  );
  const [qualification, setQualification] = useState(profile?.education?.currentCourse || '');
  const [branch, setBranch] = useState(profile?.education?.branch || '');
  const [socialCategory, setSocialCategory] = useState(profile?.economicSocial?.socialCategory || '');
  const [isFinalYear, setIsFinalYear] = useState(Boolean(profile?.education?.isFinalYear));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await saveUserProfile({
        personal: { fullName, state: state || undefined },
        education: {
          currentCourse: qualification || undefined,
          highestQualification: qualification || undefined,
          branch: branch || undefined,
          isFinalYear,
        },
        economicSocial: {
          annualFamilyIncome: income ? Number(income) : undefined,
          socialCategory: (socialCategory || undefined) as 'General' | 'OBC' | 'SC' | 'ST' | 'EWS' | undefined,
        },
      });
      dispatch(setUserProfile(updated));
      toast.success('Profile updated & recommendations recalculated!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="My Profile" description="Manage your citizen profile." noIndex />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-6 shadow-soft">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-ink">My Eligibility Profile</h1>
          <p className="text-sm text-ink-secondary">
            Changes immediately recalculate your deterministic eligibility matches.
          </p>
        </div>
        <Link
          to="/onboarding"
          className="rounded-xl border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-mint"
        >
          Open Full 5-Step Wizard
        </Link>
      </div>

      <form onSubmit={handleSave} className="grid gap-4 rounded-card border border-border bg-surface p-6 shadow-soft sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Full Name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">State / UT</label>
          <select
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          >
            <option value="">Select state</option>
            {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Course / Qualification</label>
          <select
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          >
            <option value="">Select</option>
            {QUALIFICATION_OPTIONS.map((q) => (
              <option key={q} value={q}>{q}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Branch</label>
          <input
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="Computer Science"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Annual Family Income (₹)</label>
          <input
            type="number"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Social Category</label>
          <select
            value={socialCategory}
            onChange={(e) => setSocialCategory(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          >
            <option value="">Not specified</option>
            <option value="General">General</option>
            <option value="OBC">OBC</option>
            <option value="SC">SC</option>
            <option value="ST">ST</option>
            <option value="EWS">EWS</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-ink sm:col-span-2">
          <input type="checkbox" checked={isFinalYear} onChange={(e) => setIsFinalYear(e.target.checked)} />
          Final-Year Student
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
          >
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function SavedOpportunitiesPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { items, bookmarks } = useSelector((s: RootState) => s.opportunities);
  const { user } = useSelector((s: RootState) => s.auth);

  const savedItems = items.filter((i) => bookmarks.some((b) => b.opportunityId === i.id));

  const handleRemove = async (opp: (typeof items)[number]) => {
    if (!user) return;
    await toggleUserBookmark(user.uid, opp.id, opp.opportunityType, true);
    dispatch(setBookmarks(bookmarks.filter((b) => b.opportunityId !== opp.id)));
    toast.success('Removed from saved list');
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Saved Opportunities" description="Bookmarked schemes, scholarships and jobs." noIndex />
      <h1 className="font-heading text-2xl font-extrabold text-ink">Saved Opportunities</h1>
      {savedItems.length === 0 ? (
        <EmptyState
          title="No saved opportunities yet"
          description="Bookmark schemes, scholarships, or jobs while browsing to compare and track them here."
          action={
            <Link to="/schemes" className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white dark:text-navy">
              Explore Schemes
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {savedItems.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} isBookmarked onToggleBookmark={handleRemove} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MyApplicationsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { applications } = useSelector((s: RootState) => s.opportunities);
  const { user } = useSelector((s: RootState) => s.auth);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleUpdate = async (
    app: ApplicationRecord,
    patch: Partial<ApplicationRecord>,
  ) => {
    if (!user) return;
    try {
      const updated = await upsertUserApplication(user.uid, {
        opportunityId: app.opportunityId,
        opportunityTitle: app.opportunityTitle,
        opportunityType: app.opportunityType,
        organization: app.organization,
        officialUrl: app.officialUrl,
        status: (patch.status ?? app.status) as ApplicationStatus,
        appliedDate: patch.appliedDate ?? app.appliedDate,
        deadlineDate: patch.deadlineDate ?? app.deadlineDate,
        referenceNumber: patch.referenceNumber ?? app.referenceNumber,
        notes: patch.notes ?? app.notes,
        documentChecklist: patch.documentChecklist ?? app.documentChecklist,
        reminderDaysBefore: patch.reminderDaysBefore ?? app.reminderDaysBefore,
        prevTimeline: app.timeline,
        prevStatus: app.status,
        prevCreatedAt: app.createdAt,
      });
      dispatch(setApplications(applications.map((a) => (a.id === updated.id ? updated : a))));
      toast.success('Application tracker updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update application');
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="My Applications" description="Track personal applications and deadlines." noIndex />
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-ink">My Applications Tracker</h1>
        <p className="mt-1 text-xs text-ink-secondary">
          Your personal tracking workspace. Statuses are private and updated manually by you—open the official
          portal to check live government portal statuses.
        </p>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No tracked applications"
          description="Open any opportunity detail page and click Track Application to build your document checklist and timeline."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="rounded-card border border-border bg-surface p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-bold text-ink">{app.opportunityTitle}</h2>
                  <p className="text-xs text-ink-secondary">
                    {app.organization} • Deadline: {formatDateIST(app.deadlineDate)} (IST)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Application status"
                    value={app.status}
                    onChange={(e) => handleUpdate(app, { status: e.target.value as ApplicationStatus })}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary"
                  >
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <a
                    href={app.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary"
                  >
                    Official Portal <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {/* Document Checklist */}
              {app.documentChecklist.length > 0 ? (
                <div className="mt-4 rounded-xl bg-background p-3">
                  <div className="mb-2 text-xs font-bold text-ink">Document Checklist</div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {app.documentChecklist.map((docItem, idx) => (
                      <label key={docItem.name} className="flex items-center gap-2 text-xs text-ink-secondary">
                        <input
                          type="checkbox"
                          checked={docItem.completed}
                          onChange={() => {
                            const nextDocs = app.documentChecklist.map((d, i) =>
                              i === idx ? { ...d, completed: !d.completed } : d,
                            );
                            handleUpdate(app, { documentChecklist: nextDocs });
                          }}
                        />
                        <span className={docItem.completed ? 'line-through opacity-60' : ''}>
                          {docItem.name}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Notes & Timeline Toggle */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setEditingId(editingId === app.id ? null : app.id)}
                  className="font-semibold text-primary hover:underline"
                >
                  {editingId === app.id ? 'Hide Notes & Timeline' : 'Edit Notes / Ref No & View Timeline'}
                </button>
                {app.referenceNumber ? (
                  <span className="text-ink-secondary">Ref: {app.referenceNumber}</span>
                ) : null}
              </div>

              {editingId === app.id ? (
                <div className="mt-3 space-y-3 border-t border-border pt-3 text-xs">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      placeholder="Reference / Application Number (optional)"
                      defaultValue={app.referenceNumber || ''}
                      onBlur={(e) => handleUpdate(app, { referenceNumber: e.target.value })}
                      className="rounded-xl border border-border bg-background px-3 py-2 text-ink"
                    />
                    <input
                      type="date"
                      defaultValue={app.appliedDate || ''}
                      onBlur={(e) => handleUpdate(app, { appliedDate: e.target.value })}
                      className="rounded-xl border border-border bg-background px-3 py-2 text-ink"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Personal notes..."
                    defaultValue={app.notes || ''}
                    onBlur={(e) => handleUpdate(app, { notes: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-ink"
                  />
                  <div>
                    <div className="mb-1.5 font-bold text-ink">Status Timeline</div>
                    <ul className="space-y-1 text-ink-secondary">
                      {app.timeline.map((t, idx) => (
                        <li key={idx}>
                          • <strong>{t.status}</strong> — {formatDateIST(t.timestamp)}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DocumentsChecklistPage() {
  const { applications, items } = useSelector((s: RootState) => s.opportunities);
  const { profile } = useSelector((s: RootState) => s.auth);

  const recommended = useMemo(
    () =>
      rankOpportunities(items, profile ?? {})
        .filter((r) => r.evaluation.status !== 'Does Not Meet Listed Criteria')
        .slice(0, 5),
    [items, profile],
  );

  const uniqueDocs = useMemo(() => {
    const set = new Set<string>();
    applications.forEach((a) => a.documentChecklist.forEach((d) => set.add(d.name)));
    recommended.forEach((r) => r.opportunity.requiredDocuments.forEach((d) => set.add(d)));
    return Array.from(set);
  }, [applications, recommended]);

  return (
    <div className="space-y-6">
      <SeoHead title="Documents Checklist" description="Master checklist of documents needed." noIndex />
      <h1 className="font-heading text-2xl font-extrabold text-ink">Master Documents Checklist</h1>
      <p className="text-sm text-ink-secondary">
        Consolidated list of documents commonly required across your tracked and top-matching opportunities.
      </p>
      <div className="rounded-card border border-border bg-surface p-6 shadow-soft">
        <ul className="grid gap-3 sm:grid-cols-2">
          {uniqueDocs.map((docName) => (
            <li
              key={docName}
              className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3 text-sm text-ink"
            >
              <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{docName}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { notifications } = useSelector((s: RootState) => s.opportunities);

  const handleMarkRead = async (id: string) => {
    dispatch(markNotificationReadLocally(id));
    await markNotificationAsRead(id).catch(() => undefined);
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Notifications" description="Your Yojana Mitra alerts and reminders." noIndex />
      <h1 className="font-heading text-2xl font-extrabold text-ink">Notifications & Reminders</h1>
      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="Deadline reminders (30/15/7/3/1 days IST) and newly verified matching schemes will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 rounded-card border p-4 ${
                n.read ? 'border-border bg-surface' : 'border-primary/40 bg-mint/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <div className="text-sm font-bold text-ink">{n.title}</div>
                  <div className="mt-0.5 text-xs text-ink-secondary">{n.body}</div>
                  <div className="mt-1 text-[11px] text-ink-secondary">{formatDateIST(n.createdAt)}</div>
                </div>
              </div>
              {!n.read ? (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n.id)}
                  className="shrink-0 text-xs font-semibold text-primary hover:underline"
                >
                  Mark read
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AiAssistantPage() {
  const { profile } = useSelector((s: RootState) => s.auth);
  const { items } = useSelector((s: RootState) => s.opportunities);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      content:
        'Welcome to Yojana Mitra AI! Ask me in English, Hindi, or Hinglish about schemes, scholarships, or final-year PSU/Govt jobs.',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput('');
    const next = [
      ...messages,
      { id: `u_${Date.now()}`, role: 'user' as const, content: text, createdAt: new Date().toISOString() },
    ];
    setMessages(next);
    setLoading(true);
    try {
      const res = await sendChatbotMessage({
        message: text,
        userProfile: profile,
        catalogPool: items,
        history: next.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          citations: res.citations,
          disclaimer: res.disclaimer,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[75vh] flex-col rounded-hero border border-border bg-surface shadow-soft">
      <SeoHead title="AI Assistant" description="Yojana Mitra AI retrieval-grounded assistant." noIndex />
      <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
        <Bot className="h-5 w-5 text-primary" />
        <h1 className="font-heading text-lg font-bold text-ink">Yojana Mitra AI Workspace</h1>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[82%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm ${
                m.role === 'user'
                  ? 'bg-primary text-white dark:text-navy'
                  : 'border border-border bg-background text-ink'
              }`}
            >
              {m.content}
              {m.citations && m.citations.length > 0 ? (
                <div className="mt-2.5 space-y-1 border-t border-border pt-2 text-xs">
                  {m.citations.map((c) => (
                    <a
                      key={c.id}
                      href={c.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      {c.title} <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ))}
        {loading ? <div className="text-xs text-ink-secondary">Thinking with verified catalog...</div> : null}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-border p-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in English, Hindi, or Hinglish..."
          className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-ink"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white dark:text-navy"
        >
          <Send className="h-4 w-4" /> Send
        </button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { theme, language } = useSelector((s: RootState) => s.ui);
  const { profile } = useSelector((s: RootState) => s.auth);
  const [confirmPw, setConfirmPw] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleExportData = async () => {
    try {
      const payload = await apiRequest('/users/me/export');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yojana-mitra-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Data exported');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to export via API server');
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure? This permanently deletes your profile, bookmarks, and applications.')) {
      return;
    }
    setDeleting(true);
    try {
      await reauthenticateAndDeleteAccount(confirmPw || undefined);
      dispatch(clearAuth());
      toast.success('Account permanently deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reauthentication or deletion failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SeoHead title="Settings" description="Manage preferences, privacy and account." noIndex />
      <h1 className="font-heading text-2xl font-extrabold text-ink">Account & Privacy Settings</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-card border border-border bg-surface p-6 shadow-soft space-y-4">
          <h2 className="font-heading text-lg font-bold text-ink">Appearance & Language</h2>
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">Dark Mode</span>
            <button
              type="button"
              onClick={() => dispatch(toggleTheme())}
              className="rounded-xl border border-border px-4 py-1.5 text-xs font-semibold"
            >
              Current: {theme}
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">Interface Language</span>
            <select
              value={language}
              onChange={(e) => {
                const lang = e.target.value;
                dispatch(setLanguage(lang));
                i18n.changeLanguage(lang);
                applyDocumentLanguage(lang);
              }}
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-ink-secondary">Notification Opt-In</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <CheckCircle2 className="h-4 w-4" />
              {profile?.preferences?.emailNotifications ? 'Email Active' : 'Email Off'}
            </span>
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-6 shadow-soft space-y-4">
          <h2 className="font-heading text-lg font-bold text-ink">Data Export & Account Deletion</h2>
          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-xs font-semibold text-ink hover:border-primary"
          >
            <Download className="h-4 w-4 text-primary" />
            Export My Data (JSON)
          </button>

          <div className="border-t border-border pt-4 space-y-2">
            <label className="block text-xs font-semibold text-danger">
              Danger Zone: Confirm password (for email accounts) to delete account
            </label>
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Current password (leave blank for Google sign-in)"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-ink"
            />
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? 'Deleting...' : 'Permanently Delete Account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
