import { useEffect, useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { rankOpportunities } from '@shared/eligibility/engine';
import { DEFAULT_CATEGORIES } from '@shared/fixtures/opportunities';
import type { GovernmentLevel, OpportunityType } from '@shared/types';
import { getDaysUntilDeadlineIST, isClosingSoonIST } from '@shared/utils/dates';
import { OpportunityCard } from '@/components/cards/OpportunityCard';
import { SeoHead } from '@/components/common/SeoHead';
import { EmptyState, SkeletonCard } from '@/components/common/SkeletonCard';
import { INDIAN_STATES } from '@/constants';
import { toggleUserBookmark } from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { loadOpportunities, setBookmarks } from '@/store/opportunitiesSlice';
import toast from 'react-hot-toast';

interface CatalogPageProps {
  title: string;
  description: string;
  canonicalPath: string;
  fixedType?: OpportunityType;
  fixedLevel?: GovernmentLevel;
  defaultTagFilter?: string;
}

const SPECIAL_JOB_TAGS = [
  { id: 'btech-cse', label: 'B.Tech CSE' },
  { id: 'engineering', label: 'Engineering Jobs' },
  { id: 'it-jobs', label: 'IT Jobs' },
  { id: 'freshers', label: 'Freshers' },
  { id: 'final-year', label: 'Final-Year Students' },
  { id: '2027-graduates', label: '2027 Graduates' },
  { id: 'psu', label: 'PSU Jobs' },
  { id: 'without-gate', label: 'Without GATE' },
  { id: 'with-gate', label: 'With GATE' },
  { id: 'closing-soon', label: 'Closing Soon' },
];

export function OpportunityCatalogPage({
  title,
  description,
  canonicalPath,
  fixedType,
  fixedLevel,
  defaultTagFilter = '',
}: CatalogPageProps) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { items, loading, error, bookmarks, dataSource } = useSelector((s: RootState) => s.opportunities);
  const { user, profile } = useSelector((s: RootState) => s.auth);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedState, setSelectedState] = useState('');
  const [selectedTag, setSelectedTag] = useState(defaultTagFilter);
  const [sortBy, setSortBy] = useState<'relevance' | 'deadline' | 'latest'>('relevance');
  const [page, setPage] = useState(1);
  const pageSize = 9;

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || '');
    setPage(1);
  }, [searchParams]);

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.opportunityId)), [bookmarks]);

  const filteredRanked = useMemo(() => {
    const base = items.filter((item) => {
      if (fixedType && item.opportunityType !== fixedType) return false;
      if (fixedLevel && item.governmentLevel !== fixedLevel) return false;

      if (selectedCategory && !item.category.toLowerCase().includes(selectedCategory.toLowerCase())) {
        return false;
      }

      if (selectedState) {
        const matchesState = item.applicableStates.some(
          (s) =>
            s.toLowerCase() === selectedState.toLowerCase() || s.toLowerCase() === 'all india',
        );
        if (!matchesState) return false;
      }

      if (selectedTag) {
        if (selectedTag === 'closing-soon') {
          if (!isClosingSoonIST(item.applicationDeadline, 21)) return false;
        } else if (
          !item.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase()) &&
          !(selectedTag === 'psu' && item.governmentLevel === 'psu')
        ) {
          return false;
        }
      }

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = [
          item.title,
          item.titleHi ?? '',
          item.description,
          item.organization,
          item.category,
          item.tags.join(' '),
          item.applicableStates.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const ranked = profile
      ? rankOpportunities(base, profile)
      : base.map((opportunity) => ({ opportunity, evaluation: undefined }));

    if (sortBy === 'deadline') {
      return [...ranked].sort((a, b) => {
        const dA = getDaysUntilDeadlineIST(a.opportunity.applicationDeadline) ?? 9999;
        const dB = getDaysUntilDeadlineIST(b.opportunity.applicationDeadline) ?? 9999;
        return dA - dB;
      });
    }
    if (sortBy === 'latest') {
      return [...ranked].sort((a, b) =>
        b.opportunity.lastVerifiedAt.localeCompare(a.opportunity.lastVerifiedAt),
      );
    }
    return ranked;
  }, [items, fixedType, fixedLevel, selectedCategory, selectedState, selectedTag, query, sortBy, profile]);

  const totalPages = Math.max(1, Math.ceil(filteredRanked.length / pageSize));
  const paginated = filteredRanked.slice((page - 1) * pageSize, page * pageSize);

  const handleBookmark = async (opp: (typeof items)[number]) => {
    if (!user) {
      toast('Please sign in to save opportunities.');
      navigate('/login');
      return;
    }
    try {
      const saved = await toggleUserBookmark(
        user.uid,
        opp.id,
        opp.opportunityType,
        bookmarkedIds.has(opp.id),
      );
      if (saved) {
        dispatch(
          setBookmarks([
            ...bookmarks,
            {
              id: `${user.uid}_${opp.id}`,
              userId: user.uid,
              opportunityId: opp.id,
              opportunityType: opp.opportunityType,
              createdAt: new Date().toISOString(),
            },
          ]),
        );
        toast.success('Saved to bookmarks');
      } else {
        dispatch(setBookmarks(bookmarks.filter((b) => b.opportunityId !== opp.id)));
        toast.success('Removed from bookmarks');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update bookmark');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead title={title} description={description} canonicalPath={canonicalPath} />

      <div className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-3xl font-extrabold text-ink">{title}</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">{description}</p>
          </div>
          <span className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary">
            Showing {filteredRanked.length} verified records ({dataSource === 'demo_fixtures' ? 'Reference Fixtures' : 'Live Database'})
          </span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="mb-6 space-y-4 rounded-card border border-border bg-surface p-4 shadow-soft">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by keyword, ministry, organization, branch..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-10 pr-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 shrink-0 text-primary" />
            <select
              aria-label="Filter by state"
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="">All States / Nationwide</option>
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-primary" />
            <select
              aria-label="Sort results"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="deadline">Sort: Deadline (Soonest)</option>
              <option value="latest">Sort: Recently Verified</option>
            </select>
          </div>
        </div>

        {/* Category & Special Job Tags */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-ink"
          >
            <option value="">All Categories</option>
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          {fixedType === 'job' || fixedType === 'internship' || !fixedType ? (
            <div className="flex flex-wrap gap-1.5">
              {SPECIAL_JOB_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => {
                    setSelectedTag((prev) => (prev === tag.id ? '' : tag.id));
                    setPage(1);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selectedTag === tag.id
                      ? 'border-primary bg-primary text-white dark:text-navy'
                      : 'border-border bg-background text-ink-secondary hover:border-primary'
                  }`}
                >
                  {tag.label}
                </button>
              ))}
            </div>
          ) : null}

          {(query || selectedCategory || selectedState || selectedTag) ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('');
                setSelectedState('');
                setSelectedTag('');
                setPage(1);
              }}
              className="ml-auto text-xs font-semibold text-primary hover:underline"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-hero border border-danger/30 bg-red-50/70 p-8 text-center dark:bg-red-950/30">
          <h2 className="font-heading text-lg font-bold text-danger">Failed to Load Opportunities</h2>
          <p className="mt-1 text-sm text-ink-secondary">{error}</p>
          <button
            type="button"
            onClick={() => dispatch(loadOpportunities())}
            className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-white dark:text-navy"
          >
            Retry Loading
          </button>
        </div>
      ) : paginated.length === 0 ? (
        <EmptyState
          title="No matching opportunities found"
          description="Try clearing some filters, switching state to All India, or asking Yojana Mitra AI."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('');
                setSelectedState('');
                setSelectedTag('');
              }}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white dark:text-navy"
            >
              Clear All Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginated.map(({ opportunity, evaluation }) => (
              <OpportunityCard
                key={opportunity.id}
                opportunity={opportunity}
                evaluation={evaluation}
                isBookmarked={bookmarkedIds.has(opportunity.id)}
                onToggleBookmark={handleBookmark}
              />
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs font-medium text-ink-secondary">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
