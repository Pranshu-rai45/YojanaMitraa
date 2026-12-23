import type { EligibilityEvaluation, Opportunity } from '@shared/types';
import { formatDateIST, getDaysUntilDeadlineIST } from '@shared/utils/dates';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarClock,
  ExternalLink,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EligibilityBadge } from '@/components/common/StatusBadge';

interface OpportunityCardProps {
  opportunity: Opportunity;
  evaluation?: EligibilityEvaluation;
  isBookmarked?: boolean;
  onToggleBookmark?: (opp: Opportunity) => void;
}

function getDetailPath(opp: Opportunity): string {
  if (opp.opportunityType === 'scholarship') return `/scholarships/${opp.slug}`;
  if (opp.opportunityType === 'job' || opp.opportunityType === 'internship') {
    return `/jobs/${opp.slug}`;
  }
  return `/schemes/${opp.slug}`;
}

export function OpportunityCard({
  opportunity,
  evaluation,
  isBookmarked = false,
  onToggleBookmark,
}: OpportunityCardProps) {
  const daysLeft = getDaysUntilDeadlineIST(opportunity.applicationDeadline);
  const closingSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 14;
  const detailPath = getDetailPath(opportunity);

  const typeLabel =
    opportunity.opportunityType === 'scheme'
      ? opportunity.governmentLevel === 'state'
        ? 'State Scheme'
        : 'Central Scheme'
      : opportunity.opportunityType === 'scholarship'
        ? 'Scholarship'
        : opportunity.opportunityType === 'internship'
          ? 'Govt Internship'
          : opportunity.governmentLevel === 'psu'
            ? 'PSU Job'
            : 'Govt Job';

  const explanation =
    evaluation?.matchedReasons[0] ||
    evaluation?.verificationRequiredReasons[0] ||
    evaluation?.failedReasons[0];

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group flex flex-col justify-between rounded-card border border-border bg-surface p-5 shadow-soft transition-shadow hover:shadow-elevated"
    >
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-primary">
              {typeLabel}
            </span>
            {closingSoon ? (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Closes in {daysLeft}d
              </span>
            ) : null}
            {opportunity.isDemoFixture ? (
              <span
                title="Reference / demonstration fixture record"
                className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
              >
                Reference Fixture
              </span>
            ) : null}
          </div>

          {onToggleBookmark ? (
            <button
              type="button"
              onClick={() => onToggleBookmark(opportunity)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Save opportunity'}
              className="rounded-lg p-1.5 text-ink-secondary transition hover:bg-mint hover:text-primary"
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-5 w-5 text-primary" />
              ) : (
                <Bookmark className="h-5 w-5" />
              )}
            </button>
          ) : null}
        </div>

        <Link to={detailPath} className="block">
          <h3 className="font-heading text-lg font-bold leading-snug text-ink transition-colors group-hover:text-primary">
            {opportunity.title}
          </h3>
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5 text-primary" />
            {opportunity.organization}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            {opportunity.applicableStates.slice(0, 2).join(', ')}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
          {opportunity.description}
        </p>

        {evaluation ? (
          <div className="mt-3 space-y-1.5 rounded-xl border border-border bg-background/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <EligibilityBadge status={evaluation.status} />
              <span className="text-xs font-semibold text-ink-secondary">
                Score: {evaluation.score}/100
              </span>
            </div>
            {explanation ? (
              <p className="text-xs leading-relaxed text-ink-secondary">{explanation}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <div className="mb-3 flex items-center justify-between text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="h-3.5 w-3.5" />
            {opportunity.applicationDeadline
              ? formatDateIST(opportunity.applicationDeadline)
              : 'Ongoing'}
          </span>
          <span className="inline-flex items-center gap-1 text-success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified {formatDateIST(opportunity.lastVerifiedAt)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link
            to={detailPath}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
          >
            View Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <a
            href={opportunity.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-ink transition hover:border-primary hover:text-primary"
          >
            Official Portal
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </motion.article>
  );
}
