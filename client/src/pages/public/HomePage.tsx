import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  HelpCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { rankOpportunities } from '@shared/eligibility/engine';
import { DEFAULT_CATEGORIES } from '@shared/fixtures/opportunities';
import { isClosingSoonIST } from '@shared/utils/dates';
import { OpportunityCard } from '@/components/cards/OpportunityCard';
import { HeroIllustration } from '@/components/common/HeroIllustration';
import { SeoHead } from '@/components/common/SeoHead';
import { EmptyState, SkeletonCard } from '@/components/common/SkeletonCard';
import { toggleUserBookmark } from '@/services/userService';
import type { AppDispatch, RootState } from '@/store';
import { loadOpportunities, setBookmarks } from '@/store/opportunitiesSlice';
import { openChatbotWithPrompt } from '@/store/uiSlice';
import toast from 'react-hot-toast';

import AgricultureIcon from '@/assets/categories/Agriculture.svg';
import BankingIcon from '@/assets/categories/Banking.svg';
import EducationIcon from '@/assets/categories/Education.svg';
import HealthIcon from '@/assets/categories/Health.svg';
import HousingIcon from '@/assets/categories/Housing.svg';
import PublicSafetyIcon from '@/assets/categories/Public Safety.svg';
import ScienceIcon from '@/assets/categories/Science.svg';
import SkillsIcon from '@/assets/categories/Skills.svg';
import SportsIcon from '@/assets/categories/Sports.svg';
import UtilityIcon from '@/assets/categories/Utility.svg';

const CATEGORY_ICON_MAP: Record<string, string> = {
  Agriculture: AgricultureIcon,
  Banking: BankingIcon,
  Education: EducationIcon,
  Health: HealthIcon,
  Housing: HousingIcon,
  'Public Safety': PublicSafetyIcon,
  Science: ScienceIcon,
  Skills: SkillsIcon,
  Sports: SportsIcon,
  Utility: UtilityIcon,
};

const FAQ_PREVIEW = [
  {
    q: 'Is Yojana Mitra an official government website?',
    a: 'No. Yojana Mitra is an independent discovery platform that organizes verified scheme, scholarship, and recruitment records and links directly to official government portals for applications.',
  },
  {
    q: 'How is my eligibility calculated?',
    a: 'A deterministic rule-based engine checks your age, state, income, category, qualification, branch, and final-year degree cutoff conditions. Gemini AI is only used to explain verified records—it never overrides official rules.',
  },
  {
    q: 'Do you collect Aadhaar numbers or bank credentials?',
    a: 'Never. Yojana Mitra does not ask for Aadhaar numbers, bank passwords, or sensitive identity document uploads during discovery or eligibility checks.',
  },
];

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { items, loading, error, bookmarks } = useSelector((s: RootState) => s.opportunities);
  const { user, profile } = useSelector((s: RootState) => s.auth);

  const [heroSearch, setHeroSearch] = useState('');
  const [regionTab, setRegionTab] = useState<'central' | 'state'>('central');
  const heroTextRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !heroTextRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
      });
    }, heroTextRef);
    return () => ctx.revert();
  }, []);

  const ranked = useMemo(
    () => (profile ? rankOpportunities(items, profile) : items.map((o) => ({ opportunity: o, evaluation: undefined }))),
    [items, profile],
  );

  const latestSchemes = useMemo(
    () => items.filter((i) => i.opportunityType === 'scheme').slice(0, 3),
    [items],
  );
  const latestScholarships = useMemo(
    () => items.filter((i) => i.opportunityType === 'scholarship').slice(0, 3),
    [items],
  );
  const latestJobs = useMemo(
    () => items.filter((i) => i.opportunityType === 'job' || i.opportunityType === 'internship').slice(0, 3),
    [items],
  );
  const closingSoon = useMemo(
    () => items.filter((i) => isClosingSoonIST(i.applicationDeadline, 21)).slice(0, 3),
    [items],
  );
  const regionalItems = useMemo(
    () =>
      items
        .filter((i) =>
          regionTab === 'central' ? i.governmentLevel !== 'state' : i.governmentLevel === 'state',
        )
        .slice(0, 3),
    [items, regionTab],
  );

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.opportunityId)), [bookmarks]);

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
        toast.success('Saved to your bookmarks');
      } else {
        dispatch(setBookmarks(bookmarks.filter((b) => b.opportunityId !== opp.id)));
        toast.success('Removed from bookmarks');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update bookmark');
    }
  };

  const handleUniversalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(heroSearch.trim())}`);
  };

  return (
    <div>
      <SeoHead
        title="Discover Government Schemes, Scholarships & Jobs"
        description="Find Indian government schemes, scholarships, PSU jobs, and internships personalized to your eligibility profile."
        canonicalPath="/"
      />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-mint/80 via-background to-background py-14 lg:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div ref={heroTextRef} className="lg:col-span-6">
            <span className="hero-reveal inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-surface px-3.5 py-1 text-xs font-semibold text-primary shadow-soft">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              {t('hero.badge')}
            </span>

            <h1 className="hero-reveal mt-5 font-heading text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
              {t('hero.headline')}
            </h1>

            <p className="hero-reveal mt-4 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              {t('hero.subtitle')}
            </p>

            {/* Real computed dataset counts */}
            <div className="hero-reveal mt-6 flex flex-wrap gap-4 text-xs font-semibold text-ink-secondary">
              <span className="rounded-xl border border-border bg-surface px-3 py-1.5">
                {items.filter((i) => i.opportunityType === 'scheme').length} Schemes Indexed
              </span>
              <span className="rounded-xl border border-border bg-surface px-3 py-1.5">
                {items.filter((i) => i.opportunityType === 'scholarship').length} Scholarships Indexed
              </span>
              <span className="rounded-xl border border-border bg-surface px-3 py-1.5">
                {items.filter((i) => i.opportunityType === 'job' || i.opportunityType === 'internship').length}{' '}
                Jobs & Internships Indexed
              </span>
            </div>

            <div className="hero-reveal mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/eligibility-checker"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-elevated transition hover:bg-primary-hover dark:text-navy"
              >
                {t('hero.primaryCta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/schemes"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-6 py-3.5 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary"
              >
                {t('hero.secondaryCta')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* 2. UNIVERSAL SEARCH BAR */}
      <section className="mx-auto -mt-7 max-w-4xl px-4 sm:px-6">
        <form
          onSubmit={handleUniversalSearch}
          className="flex flex-col gap-2 rounded-hero border border-border bg-surface p-2.5 shadow-elevated sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-primary" />
            <input
              type="search"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Search PM-KISAN, UP Scholarship, B.Tech CSE PSU jobs, Mudra loan..."
              className="w-full rounded-xl bg-transparent py-2.5 pl-11 pr-3 text-sm text-ink placeholder:text-ink-secondary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover dark:text-navy"
          >
            Search Catalog
          </button>
        </form>
      </section>

      {/* 3. BROWSE BY CATEGORY */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
              {t('sections.browseCategory')}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Explore welfare schemes, education grants, and career opportunities by sector.
            </p>
          </div>
          <Link to="/schemes" className="text-sm font-semibold text-primary hover:underline">
            View all directories →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {DEFAULT_CATEGORIES.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.25, delay: idx * 0.03 }}
            >
              <Link
                to={`/schemes?category=${encodeURIComponent(cat.name)}`}
                className="flex h-full flex-col items-center rounded-card border border-border bg-surface p-5 text-center shadow-soft transition hover:-translate-y-1 hover:border-primary hover:shadow-elevated"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-mint">
                  <img
                    src={CATEGORY_ICON_MAP[cat.iconName] || AgricultureIcon}
                    alt=""
                    className="h-7 w-7 object-contain"
                  />
                </div>
                <h3 className="font-heading text-sm font-bold text-ink">{cat.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">{cat.description}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. RECOMMENDED OPPORTUNITIES */}
      <section className="border-y border-border bg-surface/50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
                {t('sections.recommended')}
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                {profile
                  ? 'Ranked deterministically against your personal, educational, and economic profile.'
                  : 'Top verified opportunities. Sign in or run the Eligibility Checker for personalized explanations.'}
              </p>
            </div>
            <Link to="/eligibility-checker" className="text-sm font-semibold text-primary hover:underline">
              Personalize my matches →
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              [1, 2, 3].map((k) => <SkeletonCard key={k} />)
            ) : error ? (
              <div className="col-span-full rounded-card border border-danger/30 bg-red-50/70 p-6 text-center dark:bg-red-950/30">
                <p className="text-sm font-semibold text-danger">{error}</p>
                <button
                  type="button"
                  onClick={() => dispatch(loadOpportunities())}
                  className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white dark:text-navy"
                >
                  Retry Loading Opportunities
                </button>
              </div>
            ) : ranked.length === 0 ? (
              <div className="col-span-full">
                <EmptyState
                  title="No verified opportunities published in Firestore yet"
                  description="Use Admin → AI Data Management (or run npm run sync:all) to discover and verify official government opportunities."
                />
              </div>
            ) : (
              ranked.slice(0, 3).map(({ opportunity, evaluation }) => (
                <OpportunityCard
                  key={opportunity.id}
                  opportunity={opportunity}
                  evaluation={evaluation}
                  isBookmarked={bookmarkedIds.has(opportunity.id)}
                  onToggleBookmark={handleBookmark}
                />
              ))
            )}
          </div>
        </div>
      </section>

      {/* 5. LATEST SCHEMES, SCHOLARSHIPS, JOBS */}
      <section className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
        <div>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-heading text-2xl font-bold text-ink">{t('sections.latestSchemes')}</h2>
            <Link to="/schemes" className="text-sm font-semibold text-primary hover:underline">
              All Schemes →
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {latestSchemes.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                isBookmarked={bookmarkedIds.has(opp.id)}
                onToggleBookmark={handleBookmark}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-heading text-2xl font-bold text-ink">{t('sections.latestScholarships')}</h2>
            <Link to="/scholarships" className="text-sm font-semibold text-primary hover:underline">
              All Scholarships →
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {latestScholarships.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                isBookmarked={bookmarkedIds.has(opp.id)}
                onToggleBookmark={handleBookmark}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-heading text-2xl font-bold text-ink">{t('sections.latestJobs')}</h2>
            <Link to="/jobs" className="text-sm font-semibold text-primary hover:underline">
              All Jobs & Internships →
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {latestJobs.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                isBookmarked={bookmarkedIds.has(opp.id)}
                onToggleBookmark={handleBookmark}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 6. CENTRAL & STATE OPPORTUNITIES + CLOSING SOON */}
      <section className="border-y border-border bg-surface/50 py-14">
        <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-heading text-2xl font-bold text-ink">{t('sections.centralAndState')}</h2>
              <div className="inline-flex rounded-xl border border-border bg-background p-1">
                <button
                  type="button"
                  onClick={() => setRegionTab('central')}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                    regionTab === 'central' ? 'bg-primary text-white dark:text-navy' : 'text-ink-secondary'
                  }`}
                >
                  Central & PSU
                </button>
                <button
                  type="button"
                  onClick={() => setRegionTab('state')}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                    regionTab === 'state' ? 'bg-primary text-white dark:text-navy' : 'text-ink-secondary'
                  }`}
                >
                  State Opportunities
                </button>
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {regionalItems.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          </div>

          {closingSoon.length > 0 ? (
            <div>
              <div className="mb-6 flex items-center gap-2">
                <Clock className="h-5 w-5 text-accent" />
                <h2 className="font-heading text-2xl font-bold text-ink">{t('sections.closingSoon')}</h2>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {closingSoon.map((opp) => (
                  <OpportunityCard key={opp.id} opportunity={opp} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* 7. HOW IT WORKS + AI ASSISTANT INTRO */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-center font-heading text-2xl font-bold text-ink sm:text-3xl">
          {t('sections.howItWorks')}
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Compass,
              title: '1. Share Eligible Profile Details',
              desc: 'Provide state, income, education, branch, or final-year status. Sensitive fields can always be skipped.',
            },
            {
              icon: CheckCircle2,
              title: '2. Deterministic Rule Evaluation',
              desc: 'Our engine checks age cutoffs, category relaxations, income ceilings, and degree deadlines transparently.',
            },
            {
              icon: FileCheck2,
              title: '3. Track & Apply on Official Portals',
              desc: 'Use document checklists, deadline reminders (IST), and direct official links to complete applications.',
            },
          ].map((step) => (
            <div key={step.title} className="rounded-card border border-border bg-surface p-6 shadow-soft">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-primary">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-heading text-lg font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* AI Assistant Intro Card */}
        <div className="mt-12 grid items-center gap-8 rounded-hero border border-border bg-navy p-8 text-white lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-secondary">
              <Bot className="h-4 w-4" /> Retrieval-Grounded Gemini AI
            </div>
            <h3 className="mt-3 font-heading text-2xl font-bold">{t('sections.aiIntroTitle')}</h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              {t('sections.aiIntroDesc')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={() =>
                dispatch(
                  openChatbotWithPrompt(
                    'Main B.Tech final year mein hoon, kaun si jobs aur scholarships bhar sakta hoon?',
                  ),
                )
              }
              className="rounded-xl bg-secondary px-5 py-3 text-sm font-bold text-navy transition hover:bg-teal-300"
            >
              Ask Yojana Mitra AI
            </button>
          </div>
        </div>
      </section>

      {/* 8. FAQ PREVIEW */}
      <section className="border-t border-border bg-surface/50 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="font-heading text-2xl font-bold text-ink">{t('sections.faqTitle')}</h2>
            <Link to="/faq" className="text-sm font-semibold text-primary hover:underline">
              All FAQs →
            </Link>
          </div>
          <div className="space-y-4">
            {FAQ_PREVIEW.map((item) => (
              <div key={item.q} className="rounded-card border border-border bg-surface p-5 shadow-soft">
                <h3 className="flex items-start gap-2 font-heading text-base font-bold text-ink">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {item.q}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
