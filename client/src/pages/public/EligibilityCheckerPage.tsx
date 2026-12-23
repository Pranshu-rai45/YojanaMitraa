import { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { useSelector } from 'react-redux';
import { evaluateOpportunityEligibility, rankOpportunities } from '@shared/eligibility/engine';
import type { EligibilityEvaluation, Opportunity, OpportunityType } from '@shared/types';
import { OpportunityCard } from '@/components/cards/OpportunityCard';
import { SeoHead } from '@/components/common/SeoHead';
import { EmptyState } from '@/components/common/SkeletonCard';
import { ENGINEERING_BRANCHES, INDIAN_STATES, QUALIFICATION_OPTIONS } from '@/constants';
import { apiRequest } from '@/services/apiClient';
import type { RootState } from '@/store';

export function EligibilityCheckerPage() {
  const { items } = useSelector((s: RootState) => s.opportunities);
  const { profile } = useSelector((s: RootState) => s.auth);
  const { language } = useSelector((s: RootState) => s.ui);

  const [age, setAge] = useState(profile?.personal?.age ? String(profile.personal.age) : '21');
  const [gender, setGender] = useState<string>(profile?.personal?.gender || 'male');
  const [state, setState] = useState(profile?.personal?.state || 'Uttar Pradesh');
  const [residence, setResidence] = useState<string>(profile?.personal?.residence || 'urban');
  const [socialCategory, setSocialCategory] = useState<string>(profile?.economicSocial?.socialCategory || 'General');
  const [annualIncome, setAnnualIncome] = useState(
    profile?.economicSocial?.annualFamilyIncome !== undefined
      ? String(profile.economicSocial.annualFamilyIncome)
      : '200000',
  );
  const [qualification, setQualification] = useState(profile?.education?.currentCourse || 'B.Tech');
  const [branch, setBranch] = useState(profile?.education?.branch || 'Computer Science');
  const [percentage, setPercentage] = useState(
    profile?.education?.percentageOrCgpa ? String(profile.education.percentageOrCgpa) : '75',
  );
  const [isFinalYear, setIsFinalYear] = useState(Boolean(profile?.education?.isFinalYear ?? true));
  const [isStudent, setIsStudent] = useState(Boolean(profile?.education?.isStudent ?? true));
  const [gateQualified, setGateQualified] = useState(Boolean(profile?.education?.gateQualified ?? false));
  const [isFarmer, setIsFarmer] = useState(Boolean(profile?.economicSocial?.isFarmer ?? false));
  const [hasDisability, setHasDisability] = useState(Boolean(profile?.economicSocial?.hasDisability ?? false));
  const [isMinority, setIsMinority] = useState(Boolean(profile?.economicSocial?.isMinority ?? false));
  const [selectedType, setSelectedType] = useState<OpportunityType | ''>('');

  const [results, setResults] = useState<Array<{ opportunity: Opportunity; evaluation: EligibilityEvaluation }> | null>(
    null,
  );
  const [totalEvaluated, setTotalEvaluated] = useState<number | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setAiSummary(null);

    const payload = {
      age: age ? Number(age) : undefined,
      gender: gender as 'male' | 'female' | 'other',
      state: state || undefined,
      residence: residence as 'rural' | 'urban',
      socialCategory: socialCategory as 'General' | 'OBC' | 'SC' | 'ST' | 'EWS',
      annualFamilyIncome: annualIncome ? Number(annualIncome) : undefined,
      highestQualification: qualification || undefined,
      currentCourse: qualification || undefined,
      branch: branch || undefined,
      percentageOrCgpa: percentage ? Number(percentage) : undefined,
      gradingScale: 'percentage' as const,
      isStudent,
      isFinalYear,
      hasGraduated: !isStudent,
      gateQualified,
      isFarmer,
      hasDisability,
      isMinority,
      opportunityTypes: selectedType ? [selectedType] : undefined,
    };

    try {
      const apiRes = await apiRequest<{
        totalEvaluated: number;
        recommendations: Array<{ opportunity: Opportunity; evaluation: EligibilityEvaluation }>;
        aiSummary: string | null;
      }>(`/recommendations/check?lang=${encodeURIComponent(language)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setTotalEvaluated(apiRes.totalEvaluated);
      setResults(apiRes.recommendations);
      setAiSummary(apiRes.aiSummary);
    } catch {
      // Deterministic client-side execution using shared engine when API server isn't reachable
      const pool = selectedType ? items.filter((i) => i.opportunityType === selectedType) : items;
      setTotalEvaluated(pool.length);
      const ranked = rankOpportunities(pool, payload).filter(
        (r) => r.evaluation.status !== 'Does Not Meet Listed Criteria',
      );
      setResults(
        ranked.length > 0
          ? ranked
          : pool.slice(0, 3).map((opp) => ({
              opportunity: opp,
              evaluation: evaluateOpportunityEligibility(opp, payload),
            })),
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Eligibility Checker"
        description="Check your eligibility for Indian government schemes, scholarships, PSU jobs, and internships with explainable deterministic rules."
        canonicalPath="/eligibility-checker"
      />

      <div className="mb-8 max-w-3xl">
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Deterministic Eligibility Checker
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Evaluates age cutoffs, state domicile, annual income, category, qualification, branch, and final-year
          degree-proof rules transparently. Missing fields are flagged as &ldquo;Needs Verification&rdquo; rather than
          assumed eligible.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-hero border border-border bg-surface p-6 shadow-soft lg:col-span-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Age (Years)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">State / Domicile</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              >
                {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Residence</label>
              <select
                value={residence}
                onChange={(e) => setResidence(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              >
                <option value="urban">Urban</option>
                <option value="rural">Rural</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Social Category</label>
              <select
                value={socialCategory}
                onChange={(e) => setSocialCategory(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              >
                <option value="General">General</option>
                <option value="OBC">OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="EWS">EWS</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Annual Family Income (₹)</label>
              <input
                type="number"
                min={0}
                step={10000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Qualification / Course</label>
              <select
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              >
                {QUALIFICATION_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Branch / Specialization</label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              >
                {ENGINEERING_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Marks Percentage (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Opportunity Focus</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as OpportunityType | '')}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-ink"
              >
                <option value="">All Types</option>
                <option value="scheme">Government Schemes</option>
                <option value="scholarship">Scholarships</option>
                <option value="job">Government & PSU Jobs</option>
                <option value="internship">Internships</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs font-medium text-ink">
            <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <input type="checkbox" checked={isStudent} onChange={(e) => setIsStudent(e.target.checked)} />
              Currently a Student
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <input type="checkbox" checked={isFinalYear} onChange={(e) => setIsFinalYear(e.target.checked)} />
              Final-Year Student
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <input type="checkbox" checked={gateQualified} onChange={(e) => setGateQualified(e.target.checked)} />
              GATE Qualified
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <input type="checkbox" checked={isFarmer} onChange={(e) => setIsFarmer(e.target.checked)} />
              Farmer Household
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <input type="checkbox" checked={isMinority} onChange={(e) => setIsMinority(e.target.checked)} />
              Minority Community
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
              <input type="checkbox" checked={hasDisability} onChange={(e) => setHasDisability(e.target.checked)} />
              Person with Disability
            </label>
          </div>

          <button
            type="submit"
            disabled={checking}
            className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60 dark:text-navy"
          >
            {checking ? 'Evaluating Eligibility Rules...' : 'Find Eligible Opportunities'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          {aiSummary ? (
            <div className="rounded-card border border-primary/30 bg-mint p-4 text-sm text-ink">
              <div className="mb-1 flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-primary">
                <Sparkles className="h-4 w-4" /> AI Explanation Summary
              </div>
              <p className="leading-relaxed">{aiSummary}</p>
            </div>
          ) : null}

          {!results ? (
            <div className="flex h-full flex-col items-center justify-center rounded-hero border border-dashed border-border bg-surface/60 p-10 text-center">
              <CheckCircle2 className="h-10 w-10 text-primary" />
              <h2 className="mt-3 font-heading text-lg font-bold text-ink">
                Ready to Evaluate Your Profile
              </h2>
              <p className="mt-1 max-w-md text-sm text-ink-secondary">
                Adjust the criteria on the left and click &ldquo;Find Eligible Opportunities&rdquo; to see
                ranked matches with exact rule explanations.
              </p>
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              title={
                totalEvaluated === 0
                  ? 'Firestore Catalog Has 0 Published Records Yet'
                  : 'No Opportunities Matched Your Filters'
              }
              description={
                totalEvaluated === 0
                  ? 'Your Firebase & Gemini APIs are connected, but the Firestore collections (schemes, scholarships, jobs) do not have published records yet. Add or import verified records via Admin (/admin/imports) or run scripts/seed-firestore.ts.'
                  : `Evaluated ${totalEvaluated} verified records, and none matched all selected criteria. Try broadening your category, income, or state filters.`
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {results.map(({ opportunity, evaluation }) => (
                <OpportunityCard key={opportunity.id} opportunity={opportunity} evaluation={evaluation} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
