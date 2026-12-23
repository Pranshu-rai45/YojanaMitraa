import { useEffect, useMemo } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { evaluateOpportunityEligibility } from '@shared/eligibility/engine';
import type { JobOpportunity, ScholarshipOpportunity } from '@shared/types';
import { formatDateIST } from '@shared/utils/dates';
import { SeoHead } from '@/components/common/SeoHead';
import { EligibilityBadge } from '@/components/common/StatusBadge';
import { toggleUserBookmark, upsertUserApplication } from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { setApplications, setBookmarks } from '@/store/opportunitiesSlice';
import { recordRecentlyViewed } from '@/store/uiSlice';
import toast from 'react-hot-toast';

export function OpportunityDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { items, bookmarks, applications } = useSelector((s: RootState) => s.opportunities);
  const { user, profile } = useSelector((s: RootState) => s.auth);

  const opportunity = useMemo(
    () => items.find((o) => o.slug === slug || o.id === slug),
    [items, slug],
  );

  useEffect(() => {
    if (opportunity) {
      dispatch(recordRecentlyViewed(opportunity.id));
    }
  }, [opportunity, dispatch]);

  const evaluation = useMemo(() => {
    if (!opportunity || !profile) return null;
    return evaluateOpportunityEligibility(opportunity, profile);
  }, [opportunity, profile]);

  if (!opportunity) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-ink">Opportunity Not Found</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          The requested record may have been archived or does not exist.
        </p>
        <Link
          to="/schemes"
          className="mt-6 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white dark:text-navy"
        >
          Browse All Opportunities
        </Link>
      </div>
    );
  }

  const isBookmarked = bookmarks.some((b) => b.opportunityId === opportunity.id);
  const isTracked = applications.some((a) => a.opportunityId === opportunity.id);

  const handleBookmark = async () => {
    if (!user) {
      toast('Please sign in to save opportunities.');
      navigate('/login');
      return;
    }
    try {
      const saved = await toggleUserBookmark(
        user.uid,
        opportunity.id,
        opportunity.opportunityType,
        isBookmarked,
      );
      if (saved) {
        dispatch(
          setBookmarks([
            ...bookmarks,
            {
              id: `${user.uid}_${opportunity.id}`,
              userId: user.uid,
              opportunityId: opportunity.id,
              opportunityType: opportunity.opportunityType,
              createdAt: new Date().toISOString(),
            },
          ]),
        );
        toast.success('Saved to bookmarks');
      } else {
        dispatch(setBookmarks(bookmarks.filter((b) => b.opportunityId !== opportunity.id)));
        toast.success('Removed from bookmarks');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update bookmark');
    }
  };

  const handleTrackApplication = async () => {
    if (!user) {
      toast('Sign in to track applications in your dashboard.');
      navigate('/login');
      return;
    }
    try {
      const record = await upsertUserApplication(user.uid, {
        opportunityId: opportunity.id,
        opportunityTitle: opportunity.title,
        opportunityType: opportunity.opportunityType,
        organization: opportunity.organization,
        officialUrl: opportunity.officialUrl,
        status: 'Preparing Documents',
        deadlineDate: opportunity.applicationDeadline,
        documentChecklist: opportunity.requiredDocuments.map((d) => ({ name: d, completed: false })),
        reminderDaysBefore: [30, 15, 7, 3, 1],
      });
      dispatch(setApplications([record, ...applications.filter((a) => a.id !== record.id)]));
      toast.success('Added to My Applications tracker');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to track application');
    }
  };

  const schol = opportunity.opportunityType === 'scholarship' ? (opportunity as ScholarshipOpportunity) : null;
  const job =
    opportunity.opportunityType === 'job' || opportunity.opportunityType === 'internship'
      ? (opportunity as JobOpportunity)
      : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title={opportunity.title}
        description={opportunity.description.slice(0, 155)}
        canonicalPath={`/${opportunity.opportunityType === 'scholarship' ? 'scholarships' : opportunity.opportunityType === 'scheme' ? 'schemes' : 'jobs'}/${opportunity.slug}`}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'GovernmentService',
          name: opportunity.title,
          description: opportunity.description,
          provider: { '@type': 'Organization', name: opportunity.organization },
          url: opportunity.officialUrl,
        }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-ink-secondary">
        <Link to="/" className="hover:text-primary">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          to={
            opportunity.opportunityType === 'scholarship'
              ? '/scholarships'
              : opportunity.opportunityType === 'scheme'
                ? '/schemes'
                : '/jobs'
          }
          className="capitalize hover:text-primary"
        >
          {opportunity.opportunityType}s
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-ink">{opportunity.title}</span>
      </nav>

      {/* Header Card */}
      <div className="rounded-hero border border-border bg-surface p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-primary">
            {opportunity.governmentLevel.toUpperCase()} • {opportunity.opportunityType.toUpperCase()}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-success dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified {formatDateIST(opportunity.lastVerifiedAt)}
          </span>
          {opportunity.isDemoFixture ? (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Reference Fixture — Check Official Portal for Latest Circular
            </span>
          ) : null}
        </div>

        <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
          {opportunity.title}
        </h1>
        {opportunity.titleHi ? (
          <p className="mt-1 text-base font-medium text-ink-secondary">{opportunity.titleHi}</p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="h-4 w-4 text-primary" />
            {opportunity.organization}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" />
            {opportunity.applicableStates.join(', ')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-4 w-4 text-primary" />
            Deadline: {formatDateIST(opportunity.applicationDeadline)} (IST)
          </span>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-ink">{opportunity.description}</p>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={opportunity.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
          >
            Apply on Official Portal
            <ExternalLink className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={handleBookmark}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold text-ink transition hover:border-primary"
          >
            {isBookmarked ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}
            {isBookmarked ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={handleTrackApplication}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold text-ink transition hover:border-primary"
          >
            <PlusCircle className="h-4 w-4 text-primary" />
            {isTracked ? 'Tracked in Applications' : 'Track Application'}
          </button>
        </div>
      </div>

      {/* Personalized Eligibility Breakdown */}
      {evaluation ? (
        <div className="mt-6 rounded-card border border-border bg-surface p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">Your Eligibility Analysis</h2>
            <EligibilityBadge status={evaluation.status} />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {evaluation.matchedReasons.length > 0 ? (
              <div className="rounded-xl bg-mint/60 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary">Matched Criteria</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-ink">
                  {evaluation.matchedReasons.map((r) => (
                    <li key={r} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {(evaluation.verificationRequiredReasons.length > 0 || evaluation.failedReasons.length > 0) ? (
              <div className="rounded-xl bg-amber-50/80 p-4 dark:bg-amber-950/30">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Verification & Attention Points
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-ink">
                  {evaluation.verificationRequiredReasons.map((r) => (
                    <li key={r} className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>{r}</span>
                    </li>
                  ))}
                  {evaluation.failedReasons.map((r) => (
                    <li key={r} className="flex items-start gap-2 text-danger">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Details Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-card border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-heading text-lg font-bold text-ink">Key Benefits</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            {opportunity.benefits.map((b) => (
              <li key={b} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-6 font-heading text-lg font-bold text-ink">Eligibility Criteria</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            {opportunity.eligibilitySummary.map((e) => (
              <li key={e} className="flex items-start gap-2">
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{e}</span>
              </li>
            ))}
            {opportunity.eligibilityRules.finalYearEligibility ? (
              <li className="rounded-xl border border-border bg-background p-3 text-xs text-ink">
                <strong>Final-Year Policy: </strong>
                {opportunity.eligibilityRules.finalYearEligibility.replace(/_/g, ' ')}
                {opportunity.eligibilityRules.degreeProofRequirement
                  ? ` — ${opportunity.eligibilityRules.degreeProofRequirement}`
                  : ''}
              </li>
            ) : null}
          </ul>
        </section>

        <section className="rounded-card border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-heading text-lg font-bold text-ink">Required Documents</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            {opportunity.requiredDocuments.map((d) => (
              <li key={d} className="flex items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{d}</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-6 font-heading text-lg font-bold text-ink">Application Procedure</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-secondary">
            {opportunity.applicationProcedure.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          {schol ? (
            <div className="mt-6 rounded-xl border border-border bg-background p-4 text-xs space-y-1">
              <div><strong>Scholarship Amount:</strong> {schol.scholarshipAmount}</div>
              <div><strong>Academic Year:</strong> {schol.academicYear} ({schol.applicationCycle})</div>
              <div><strong>Courses:</strong> {schol.applicableCourses.join(', ')}</div>
            </div>
          ) : null}

          {job ? (
            <div className="mt-6 rounded-xl border border-border bg-background p-4 text-xs space-y-1">
              <div><strong>Pay Level / Stipend:</strong> {job.salaryOrPayLevel}</div>
              <div><strong>Recruitment Type:</strong> {job.recruitmentType}</div>
              {job.advertisementNumber ? <div><strong>Ref / Advt No:</strong> {job.advertisementNumber}</div> : null}
              <div><strong>Selection Process:</strong> {job.selectionProcess.join(' → ')}</div>
              {job.gateStatus ? <div><strong>GATE Requirement:</strong> {job.gateStatus.replace('_', ' ')}</div> : null}
            </div>
          ) : null}
        </section>
      </div>

      {/* Source Attribution */}
      <div className="mt-6 rounded-card border border-border bg-surface p-4 text-xs text-ink-secondary">
        <strong>Source Attribution: </strong>
        {opportunity.sourceOrganization} —{' '}
        <a
          href={opportunity.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          {opportunity.sourceUrl}
        </a>
        . Last verified: {formatDateIST(opportunity.lastVerifiedAt)}.
      </div>
    </div>
  );
}
