import { describe, expect, it } from 'vitest';
import { evaluateOpportunityEligibility, rankOpportunities } from '../shared/eligibility/engine';
import { DEMO_OPPORTUNITIES } from '../shared/fixtures/opportunities';
import type { JobOpportunity } from '../shared/types';

const refDate = new Date('2026-12-22T06:00:00+05:30');

describe('Deterministic Eligibility Engine', () => {
  it('marks final-year B.Tech CSE student from UP with ₹1.8L income eligible for UP Post-Matric Scholarship', () => {
    const upSchol = DEMO_OPPORTUNITIES.find((o) => o.id === 'schol-up-postmatric')!;
    const result = evaluateOpportunityEligibility(
      upSchol,
      {
        age: 21,
        state: 'Uttar Pradesh',
        annualFamilyIncome: 180000,
        socialCategory: 'OBC',
        currentCourse: 'B.Tech',
        isStudent: true,
        isFinalYear: true,
      },
      refDate,
    );

    expect(result.status).toBe('Appears Eligible');
    expect(result.score).toBeGreaterThan(70);
    expect(result.matchedReasons.some((r) => r.includes('Uttar Pradesh'))).toBe(true);
  });

  it('evaluates OR/AND income rules accurately for General/OBC (₹2L limit) vs SC/ST (₹2.5L limit)', () => {
    const upSchol = DEMO_OPPORTUNITIES.find((o) => o.id === 'schol-up-postmatric')!;
    const obcAbove2L = evaluateOpportunityEligibility(
      upSchol,
      {
        state: 'Uttar Pradesh',
        annualFamilyIncome: 230000,
        socialCategory: 'OBC',
        currentCourse: 'B.Tech',
        isStudent: true,
      },
      refDate,
    );
    expect(obcAbove2L.status).toBe('Does Not Meet Listed Criteria');

    const scAt230k = evaluateOpportunityEligibility(
      upSchol,
      {
        state: 'Uttar Pradesh',
        annualFamilyIncome: 230000,
        socialCategory: 'SC',
        currentCourse: 'B.Tech',
        isStudent: true,
      },
      refDate,
    );
    expect(scAt230k.status).toBe('Appears Eligible');
  });

  it('never marks user Appears Eligible when required income or state is missing', () => {
    const upSchol = DEMO_OPPORTUNITIES.find((o) => o.id === 'schol-up-postmatric')!;
    const result = evaluateOpportunityEligibility(
      upSchol,
      {
        currentCourse: 'B.Tech',
        isStudent: true,
      },
      refDate,
    );

    expect(result.status).toBe('Needs Verification');
    expect(result.missingFields.length).toBeGreaterThan(0);
  });

  it('enforces final-year eligibility modes explicitly without inferring from degree name', () => {
    const completedOnlyJob = DEMO_OPPORTUNITIES.find((o) => o.id === 'job-ongc-gate-ref')!;
    const finalYearCandidate = {
      age: 21,
      currentCourse: 'B.Tech',
      branch: 'Computer Science',
      percentageOrCgpa: 78,
      isStudent: true,
      isFinalYear: true,
      hasGraduated: false,
      gateQualified: true,
    };

    const resCompletedOnly = evaluateOpportunityEligibility(completedOnlyJob, finalYearCandidate, refDate);
    expect(resCompletedOnly.status).toBe('Does Not Meet Listed Criteria');
    expect(resCompletedOnly.failedReasons.some((r) => r.includes('completed degree'))).toBe(true);

    const conditionalJob = DEMO_OPPORTUNITIES.find((o) => o.id === 'job-psu-bhel-engineer-trainee-ref')!;
    const resConditional = evaluateOpportunityEligibility(conditionalJob, finalYearCandidate, refDate);
    expect(resConditional.status).toBe('Needs Verification');
    expect(resConditional.verificationRequiredReasons.some((r) => r.includes('cutoff date'))).toBe(true);

    const unclearJob: JobOpportunity = {
      ...(conditionalJob as JobOpportunity),
      id: 'job-unclear-test',
      eligibilityRules: {
        ...conditionalJob.eligibilityRules,
        finalYearEligibility: 'eligibility_unclear',
      },
    };
    const resUnclear = evaluateOpportunityEligibility(unclearJob, finalYearCandidate, refDate);
    expect(resUnclear.status).toBe('Needs Verification');

    const allowedIntern = DEMO_OPPORTUNITIES.find((o) => o.id === 'intern-nic-digital-india-ref')!;
    const resAllowed = evaluateOpportunityEligibility(allowedIntern, finalYearCandidate, refDate);
    expect(resAllowed.status).toBe('Appears Eligible');
  });

  it('rejects ineligible branch clearly', () => {
    const isroJob = DEMO_OPPORTUNITIES.find((o) => o.id === 'job-isro-scientist-engineer-ref')!;
    const result = evaluateOpportunityEligibility(
      isroJob,
      {
        age: 22,
        currentCourse: 'B.Tech',
        branch: 'Civil Engineering',
        percentageOrCgpa: 75,
        isStudent: false,
        hasGraduated: true,
      },
      refDate,
    );

    expect(result.status).toBe('Does Not Meet Listed Criteria');
    expect(result.failedReasons).toContain('Your branch is not listed in the official notification.');
  });

  it('applies category age relaxation accurately', () => {
    const bhelJob = DEMO_OPPORTUNITIES.find((o) => o.id === 'job-psu-bhel-engineer-trainee-ref')!;
    const obcAge29 = evaluateOpportunityEligibility(
      bhelJob,
      {
        age: 29,
        socialCategory: 'OBC',
        currentCourse: 'B.Tech',
        branch: 'CSE',
        percentageOrCgpa: 72,
        hasGraduated: true,
        isFinalYear: false,
      },
      refDate,
    );
    expect(obcAge29.status).toBe('Appears Eligible');
    expect(obcAge29.matchedReasons.some((r) => r.includes('relaxation'))).toBe(true);
  });

  it('ranks eligible opportunities above Needs Verification and ineligible ones deterministically', () => {
    const ranked = rankOpportunities(
      DEMO_OPPORTUNITIES,
      {
        age: 21,
        gender: 'female',
        state: 'Uttar Pradesh',
        annualFamilyIncome: 180000,
        socialCategory: 'OBC',
        currentCourse: 'B.Tech',
        branch: 'Computer Science',
        percentageOrCgpa: 80,
        isStudent: true,
        isFinalYear: true,
        interests: ['scholarships', 'engineering', 'internship'],
      },
      refDate,
    );

    expect(ranked[0].evaluation.status).toBe('Appears Eligible');
    expect(ranked[ranked.length - 1].evaluation.status).toBe('Does Not Meet Listed Criteria');
  });
});
