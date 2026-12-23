import type {
  ConditionCriterion,
  ConditionGroup,
  EligibilityCheckDetail,
  EligibilityEvaluation,
  EligibilityStatus,
  Opportunity,
  UserProfile,
} from '../types';
import { calculateAgeOnDate, getDaysUntilDeadlineIST, parseDateToUtcDay } from '../utils/dates';

export interface FlatCandidateProfile {
  age?: number;
  dateOfBirth?: string;
  gender?: string;
  state?: string;
  district?: string;
  residence?: string;
  annualFamilyIncome?: number;
  socialCategory?: string;
  isEws?: boolean;
  hasDisability?: boolean;
  isMinority?: boolean;
  isFarmer?: boolean;
  highestQualification?: string;
  currentCourse?: string;
  branch?: string;
  currentAcademicYear?: number;
  graduationYear?: number;
  percentageOrCgpa?: number;
  gradingScale?: 'percentage' | 'cgpa10';
  isStudent?: boolean;
  isFinalYear?: boolean;
  hasGraduated?: boolean;
  gateQualified?: boolean;
  employmentStatus?: string;
  occupation?: string;
  interests?: string[];
}

export function flattenUserProfile(profile: Partial<UserProfile>): FlatCandidateProfile {
  return {
    age: profile.personal?.age,
    dateOfBirth: profile.personal?.dateOfBirth,
    gender: profile.personal?.gender,
    state: profile.personal?.state,
    district: profile.personal?.district,
    residence: profile.personal?.residence,
    annualFamilyIncome: profile.economicSocial?.annualFamilyIncome,
    socialCategory: profile.economicSocial?.socialCategory,
    isEws: profile.economicSocial?.isEws ?? profile.economicSocial?.socialCategory === 'EWS',
    hasDisability: profile.economicSocial?.hasDisability,
    isMinority: profile.economicSocial?.isMinority,
    isFarmer:
      profile.economicSocial?.isFarmer ??
      profile.economicSocial?.employmentStatus === 'farmer',
    highestQualification: profile.education?.highestQualification,
    currentCourse: profile.education?.currentCourse,
    branch: profile.education?.branch,
    currentAcademicYear: profile.education?.currentAcademicYear,
    graduationYear: profile.education?.graduationYear,
    percentageOrCgpa: profile.education?.percentageOrCgpa,
    gradingScale: profile.education?.gradingScale,
    isStudent: profile.education?.isStudent,
    isFinalYear: profile.education?.isFinalYear,
    hasGraduated: profile.education?.hasGraduated,
    gateQualified: profile.education?.gateQualified,
    employmentStatus: profile.economicSocial?.employmentStatus,
    occupation: profile.economicSocial?.occupation,
    interests: profile.interests ?? [],
  };
}

function normalizeStr(val?: string): string {
  return (val ?? '').trim().toLowerCase();
}

function normalizePercentage(value?: number, scale?: 'percentage' | 'cgpa10'): number | undefined {
  if (value === undefined || value === null || Number.isNaN(value)) return undefined;
  if (scale === 'cgpa10' || (value <= 10 && scale !== 'percentage')) {
    return Number((value * 9.5).toFixed(2));
  }
  return value;
}

const QUALIFICATION_RANK: Record<string, number> = {
  below_10th: 1,
  '10th': 2,
  '12th': 3,
  iti: 3,
  diploma: 4,
  undergraduate: 5,
  graduate: 5,
  'b.tech': 5,
  btech: 5,
  'b.e': 5,
  be: 5,
  bsc: 5,
  ba: 5,
  bcom: 5,
  postgraduate: 6,
  'm.tech': 6,
  mtech: 6,
  msc: 6,
  mba: 6,
  phd: 7,
};

function matchesQualification(userQual: string, requiredList: string[]): boolean {
  const normUser = normalizeStr(userQual);
  const normReqs = requiredList.map(normalizeStr);
  if (normReqs.some((req) => normUser.includes(req) || req.includes(normUser))) {
    return true;
  }
  // Check if user's qualification strictly exceeds a lower baseline like "10th" or "12th"
  const userRank = Object.entries(QUALIFICATION_RANK).find(([k]) => normUser.includes(k))?.[1];
  const minReqRank = Math.min(
    ...normReqs
      .map((r) => Object.entries(QUALIFICATION_RANK).find(([k]) => r.includes(k))?.[1] ?? 99)
  );
  if (userRank !== undefined && minReqRank !== 99 && userRank >= minReqRank) {
    // Only auto-satisfy if requirement is general (10th, 12th, graduate) rather than specific degree
    if (normReqs.some((r) => ['10th', '12th', 'graduate', 'any graduate', 'undergraduate'].includes(r))) {
      return true;
    }
  }
  return false;
}

function evaluateCriterion(
  criterion: ConditionCriterion,
  candidate: FlatCandidateProfile,
): { status: 'passed' | 'failed' | 'missing'; label: string } {
  const raw = candidate[criterion.field as keyof FlatCandidateProfile];
  if (raw === undefined || raw === null || raw === '') {
    return { status: 'missing', label: criterion.label };
  }

  const val = criterion.value;
  switch (criterion.operator) {
    case 'eq': {
      const ok =
        typeof raw === 'string' && typeof val === 'string'
          ? normalizeStr(raw) === normalizeStr(val)
          : raw === val;
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    case 'neq': {
      const ok =
        typeof raw === 'string' && typeof val === 'string'
          ? normalizeStr(raw) !== normalizeStr(val)
          : raw !== val;
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    case 'in': {
      const arr = Array.isArray(val) ? val : [val];
      const ok = arr.some((item) =>
        typeof raw === 'string' && typeof item === 'string'
          ? normalizeStr(raw) === normalizeStr(item)
          : raw === item,
      );
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    case 'not_in': {
      const arr = Array.isArray(val) ? val : [val];
      const ok = !arr.some((item) =>
        typeof raw === 'string' && typeof item === 'string'
          ? normalizeStr(raw) === normalizeStr(item)
          : raw === item,
      );
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    case 'lte': {
      const ok = typeof raw === 'number' && typeof val === 'number' && raw <= val;
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    case 'gte': {
      const ok = typeof raw === 'number' && typeof val === 'number' && raw >= val;
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    case 'between': {
      const arr = Array.isArray(val) ? val : [];
      const ok =
        typeof raw === 'number' &&
        arr.length === 2 &&
        raw >= Number(arr[0]) &&
        raw <= Number(arr[1]);
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    case 'contains': {
      const ok =
        typeof raw === 'string' &&
        typeof val === 'string' &&
        normalizeStr(raw).includes(normalizeStr(val));
      return { status: ok ? 'passed' : 'failed', label: criterion.label };
    }
    default:
      return { status: 'missing', label: criterion.label };
  }
}

export function evaluateConditionGroup(
  group: ConditionGroup,
  candidate: FlatCandidateProfile,
): { status: 'passed' | 'failed' | 'missing'; labels: string[] } {
  const outcomes = group.conditions.map((item) => {
    if ('logic' in item) {
      return evaluateConditionGroup(item, candidate);
    }
    const res = evaluateCriterion(item, candidate);
    return { status: res.status, labels: [res.label] };
  });

  if (group.logic === 'AND') {
    if (outcomes.some((o) => o.status === 'failed')) {
      return {
        status: 'failed',
        labels: outcomes.filter((o) => o.status === 'failed').flatMap((o) => o.labels),
      };
    }
    if (outcomes.some((o) => o.status === 'missing')) {
      return {
        status: 'missing',
        labels: outcomes.filter((o) => o.status === 'missing').flatMap((o) => o.labels),
      };
    }
    return { status: 'passed', labels: outcomes.flatMap((o) => o.labels) };
  }

  // OR group
  if (outcomes.some((o) => o.status === 'passed')) {
    return {
      status: 'passed',
      labels: outcomes.filter((o) => o.status === 'passed').flatMap((o) => o.labels),
    };
  }
  if (outcomes.some((o) => o.status === 'missing')) {
    return {
      status: 'missing',
      labels: outcomes.filter((o) => o.status === 'missing').flatMap((o) => o.labels),
    };
  }
  return { status: 'failed', labels: outcomes.flatMap((o) => o.labels) };
}

/**
 * Deterministic, explainable eligibility & recommendation scoring engine.
 * Never fabricates eligibility when required fields are missing.
 * Never infers final-year eligibility solely from qualification name.
 */
export function evaluateOpportunityEligibility(
  opportunity: Opportunity,
  candidateInput: FlatCandidateProfile | Partial<UserProfile>,
  referenceDate: Date = new Date(),
): EligibilityEvaluation {
  const candidate: FlatCandidateProfile =
    'personal' in candidateInput || 'education' in candidateInput || 'economicSocial' in candidateInput
      ? flattenUserProfile(candidateInput as Partial<UserProfile>)
      : (candidateInput as FlatCandidateProfile);

  const rules = opportunity.eligibilityRules ?? {};
  const details: EligibilityCheckDetail[] = [];
  const matchedReasons: string[] = [];
  const verificationRequiredReasons: string[] = [];
  const failedReasons: string[] = [];
  const missingFields: string[] = [];

  // 0. Deadline check (Asia/Kolkata)
  const daysLeft = getDaysUntilDeadlineIST(opportunity.applicationDeadline, referenceDate);
  if (daysLeft !== null && daysLeft < 0) {
    failedReasons.push('The application deadline for this opportunity has already passed.');
    details.push({
      criterion: 'Application Deadline',
      status: 'failed',
      message: `Closed ${Math.abs(daysLeft)} day(s) ago.`,
    });
  }

  // 1. Age & cutoff date & category relaxation
  const effectiveAge =
    candidate.dateOfBirth && candidate.dateOfBirth.length >= 10
      ? calculateAgeOnDate(candidate.dateOfBirth, rules.ageCutoffDate) ?? candidate.age
      : candidate.age;

  if (rules.minAge !== undefined || rules.maxAge !== undefined) {
    if (effectiveAge === undefined || effectiveAge === null) {
      missingFields.push('Date of birth / age');
      verificationRequiredReasons.push('Add your age or date of birth to verify age eligibility.');
      details.push({
        criterion: 'Age Limit',
        status: 'missing',
        message: 'Age / date of birth not provided.',
      });
    } else {
      let relaxationYears = 0;
      if (candidate.socialCategory && rules.ageRelaxationYearsByCategory?.[candidate.socialCategory as keyof typeof rules.ageRelaxationYearsByCategory]) {
        relaxationYears = Math.max(
          relaxationYears,
          rules.ageRelaxationYearsByCategory[candidate.socialCategory as keyof typeof rules.ageRelaxationYearsByCategory] ?? 0,
        );
      }
      if (candidate.hasDisability && rules.ageRelaxationYearsByCategory?.PwD) {
        relaxationYears = Math.max(relaxationYears, rules.ageRelaxationYearsByCategory.PwD ?? 0);
      }
      const effectiveMaxAge = rules.maxAge !== undefined ? rules.maxAge + relaxationYears : undefined;

      const minOk = rules.minAge === undefined || effectiveAge >= rules.minAge;
      const maxOk = effectiveMaxAge === undefined || effectiveAge <= effectiveMaxAge;

      if (minOk && maxOk) {
        const relaxNote = relaxationYears > 0 ? ` (including ${relaxationYears} years category relaxation)` : '';
        matchedReasons.push(`Your age (${effectiveAge}) meets the listed age criteria${relaxNote}.`);
        details.push({
          criterion: 'Age Limit',
          status: 'passed',
          message: `Age ${effectiveAge} within ${rules.minAge ?? 0}–${effectiveMaxAge ?? 'no upper'} years${relaxNote}.`,
        });
      } else {
        failedReasons.push(
          `Age (${effectiveAge}) is outside the listed range (${rules.minAge ?? 'any'}–${effectiveMaxAge ?? 'any'} years).`,
        );
        details.push({
          criterion: 'Age Limit',
          status: 'failed',
          message: `Age ${effectiveAge} outside required range.`,
        });
      }
    }
  }

  // 2. State / Domicile
  const applicableStates =
    rules.allowedStates && rules.allowedStates.length > 0
      ? rules.allowedStates
      : opportunity.applicableStates;
  const isAllIndia =
    applicableStates.length === 0 ||
    applicableStates.some((s) => ['all india', 'pan india', 'nationwide', 'india'].includes(normalizeStr(s)));

  if (!isAllIndia) {
    if (!candidate.state) {
      missingFields.push('State / domicile');
      verificationRequiredReasons.push(
        `This opportunity is limited to ${applicableStates.join(', ')}. Add your state to confirm.`,
      );
      details.push({
        criterion: 'State / Domicile',
        status: 'missing',
        message: `Restricted to ${applicableStates.join(', ')}.`,
      });
    } else if (applicableStates.some((s) => normalizeStr(s) === normalizeStr(candidate.state))) {
      matchedReasons.push(`Available for residents/applicants from ${candidate.state}.`);
      details.push({
        criterion: 'State / Domicile',
        status: 'passed',
        message: `Matches state ${candidate.state}.`,
      });
    } else {
      failedReasons.push(`Listed only for ${applicableStates.join(', ')}, whereas your state is ${candidate.state}.`);
      details.push({
        criterion: 'State / Domicile',
        status: 'failed',
        message: `State ${candidate.state} is not in ${applicableStates.join(', ')}.`,
      });
    }
  } else if (candidate.state) {
    matchedReasons.push(`Available nationwide including ${candidate.state}.`);
  }

  // 3. District if required
  if (rules.allowedDistricts && rules.allowedDistricts.length > 0) {
    if (!candidate.district) {
      missingFields.push('District');
      verificationRequiredReasons.push('Verify whether your district is covered under the official notification.');
    } else if (!rules.allowedDistricts.some((d) => normalizeStr(d) === normalizeStr(candidate.district))) {
      failedReasons.push(`District ${candidate.district} is not in the listed districts.`);
    }
  }

  // 4. Residence (Rural / Urban)
  if (rules.allowedResidences && rules.allowedResidences.length > 0) {
    if (!candidate.residence) {
      missingFields.push('Residence type (Rural/Urban)');
      verificationRequiredReasons.push(`Requires ${rules.allowedResidences.join('/')} residence verification.`);
    } else if (rules.allowedResidences.some((r) => normalizeStr(r) === normalizeStr(candidate.residence))) {
      matchedReasons.push(`Matches ${candidate.residence} residence requirement.`);
    } else {
      failedReasons.push(`Requires ${rules.allowedResidences.join(' or ')} residence.`);
    }
  }

  // 5. Gender
  if (rules.allowedGenders && rules.allowedGenders.length > 0) {
    if (!candidate.gender || candidate.gender === 'prefer_not_to_say') {
      missingFields.push('Gender');
      verificationRequiredReasons.push('Gender criterion applies; provide or verify your eligibility manually.');
    } else if (rules.allowedGenders.some((g) => normalizeStr(g) === normalizeStr(candidate.gender))) {
      matchedReasons.push('Meets the listed gender criteria.');
    } else {
      failedReasons.push(`Restricted to ${rules.allowedGenders.join(', ')} applicants.`);
    }
  }

  // 6. Income limit
  if (rules.maxAnnualIncome !== undefined) {
    if (candidate.annualFamilyIncome === undefined || candidate.annualFamilyIncome === null) {
      missingFields.push('Annual family income');
      verificationRequiredReasons.push(
        `Verify that your annual family income is within ₹${rules.maxAnnualIncome.toLocaleString('en-IN')}.`,
      );
      details.push({
        criterion: 'Income Limit',
        status: 'missing',
        message: `Max income ₹${rules.maxAnnualIncome.toLocaleString('en-IN')}.`,
      });
    } else if (candidate.annualFamilyIncome <= rules.maxAnnualIncome) {
      matchedReasons.push(
        `Your family income is within the listed income limit (₹${rules.maxAnnualIncome.toLocaleString('en-IN')}).`,
      );
      details.push({
        criterion: 'Income Limit',
        status: 'passed',
        message: `Within ₹${rules.maxAnnualIncome.toLocaleString('en-IN')} limit.`,
      });
    } else {
      failedReasons.push(
        `Family income exceeds the listed limit of ₹${rules.maxAnnualIncome.toLocaleString('en-IN')}.`,
      );
      details.push({
        criterion: 'Income Limit',
        status: 'failed',
        message: `Exceeds ₹${rules.maxAnnualIncome.toLocaleString('en-IN')}.`,
      });
    }
  }

  // 7. Social category / EWS / Disability / Minority / Farmer
  if (rules.allowedSocialCategories && rules.allowedSocialCategories.length > 0) {
    if (!candidate.socialCategory) {
      missingFields.push('Social category');
      verificationRequiredReasons.push(
        `Restricted to ${rules.allowedSocialCategories.join(', ')}; confirm your category.`,
      );
    } else if (
      rules.allowedSocialCategories.some((c) => normalizeStr(c) === normalizeStr(candidate.socialCategory))
    ) {
      matchedReasons.push(`Matches listed category (${candidate.socialCategory}).`);
    } else {
      failedReasons.push(`Listed for ${rules.allowedSocialCategories.join(', ')} categories only.`);
    }
  }

  if (rules.ewsRequired) {
    if (candidate.isEws === undefined) {
      missingFields.push('EWS status');
      verificationRequiredReasons.push('Requires valid EWS certificate.');
    } else if (!candidate.isEws) {
      failedReasons.push('Requires EWS (Economically Weaker Section) eligibility.');
    }
  }

  if (rules.disabilityRequired) {
    if (candidate.hasDisability === undefined) {
      missingFields.push('Disability status');
      verificationRequiredReasons.push('Applicable to Persons with Benchmark Disabilities (PwBD).');
    } else if (!candidate.hasDisability) {
      failedReasons.push('Specifically designated for Persons with Disabilities.');
    } else {
      matchedReasons.push('Matches disability eligibility criteria.');
    }
  }

  if (rules.minorityRequired) {
    if (candidate.isMinority === undefined) {
      missingFields.push('Minority status');
      verificationRequiredReasons.push('Verify notified minority community eligibility.');
    } else if (!candidate.isMinority) {
      failedReasons.push('Designated for notified minority community applicants.');
    } else {
      matchedReasons.push('Matches minority community criteria.');
    }
  }

  if (rules.farmerRequired) {
    if (candidate.isFarmer === undefined) {
      missingFields.push('Farmer / agricultural status');
      verificationRequiredReasons.push('Verify landholding/farmer eligibility criteria.');
    } else if (!candidate.isFarmer) {
      failedReasons.push('Applicable to eligible farmers/agricultural households.');
    } else {
      matchedReasons.push('Matches farmer eligibility criteria.');
    }
  }

  // 8. Education: Qualification, Course, Branch, Marks, GATE
  if (rules.requiredQualifications && rules.requiredQualifications.length > 0) {
    const userQual = candidate.currentCourse || candidate.highestQualification;
    if (!userQual) {
      missingFields.push('Educational qualification / course');
      verificationRequiredReasons.push(
        `Requires ${rules.requiredQualifications.join(' / ')}; add your qualification.`,
      );
    } else if (matchesQualification(userQual, rules.requiredQualifications)) {
      matchedReasons.push(`Your qualification (${userQual}) aligns with listed education requirements.`);
    } else if (
      candidate.highestQualification &&
      matchesQualification(candidate.highestQualification, rules.requiredQualifications)
    ) {
      matchedReasons.push(
        `Your qualification (${candidate.highestQualification}) aligns with listed education requirements.`,
      );
    } else {
      failedReasons.push(
        `Requires ${rules.requiredQualifications.join(' or ')}; your profile lists ${userQual}.`,
      );
    }
  }

  if (rules.eligibleBranches && rules.eligibleBranches.length > 0) {
    if (!candidate.branch) {
      missingFields.push('Engineering / study branch');
      verificationRequiredReasons.push(
        `Verify that your branch is among: ${rules.eligibleBranches.join(', ')}.`,
      );
    } else if (
      rules.eligibleBranches.some(
        (b) =>
          normalizeStr(b) === 'all branches' ||
          normalizeStr(candidate.branch).includes(normalizeStr(b)) ||
          normalizeStr(b).includes(normalizeStr(candidate.branch)),
      )
    ) {
      matchedReasons.push(`Your branch (${candidate.branch}) is listed in the official notification.`);
    } else {
      failedReasons.push('Your branch is not listed in the official notification.');
    }
  }

  if (rules.minPercentage !== undefined) {
    const pct = normalizePercentage(candidate.percentageOrCgpa, candidate.gradingScale);
    if (pct === undefined) {
      missingFields.push('Percentage / CGPA');
      verificationRequiredReasons.push(`Requires minimum ${rules.minPercentage}% marks.`);
    } else if (pct >= rules.minPercentage) {
      matchedReasons.push(`Your academic score (~${pct}%) meets the minimum ${rules.minPercentage}% requirement.`);
    } else {
      failedReasons.push(`Minimum ${rules.minPercentage}% marks required (profile shows ~${pct}%).`);
    }
  }

  if (rules.gateRequired) {
    if (candidate.gateQualified === undefined) {
      missingFields.push('GATE qualification status');
      verificationRequiredReasons.push('Check whether a valid GATE score is mandatory for this post.');
    } else if (!candidate.gateQualified) {
      failedReasons.push('Valid GATE score is listed as mandatory for this recruitment.');
    } else {
      matchedReasons.push('Matches GATE qualification requirement.');
    }
  }

  // 9. Final-Year & Degree-Proof Eligibility (CRITICAL: never infer solely from qualification name)
  if (rules.finalYearEligibility) {
    if (candidate.isFinalYear) {
      if (rules.finalYearEligibility === 'final_year_allowed') {
        matchedReasons.push('Official notification explicitly permits final-year students to apply.');
        if (rules.degreeCompletionCutoffDate) {
          verificationRequiredReasons.push(
            `Please verify whether your degree will be available before the required cutoff date (${rules.degreeCompletionCutoffDate}).`,
          );
        }
      } else if (rules.finalYearEligibility === 'conditional') {
        verificationRequiredReasons.push(
          rules.degreeProofRequirement ||
            `Final-year eligibility is conditional${
              rules.degreeCompletionCutoffDate
                ? ` — verify degree completion before ${rules.degreeCompletionCutoffDate}`
                : ''
            }.`,
        );
      } else if (rules.finalYearEligibility === 'eligibility_unclear') {
        verificationRequiredReasons.push(
          'Final-year eligibility is unclear in the summary; verify the official notification PDF before applying.',
        );
      } else if (rules.finalYearEligibility === 'completed_degree_required') {
        if (candidate.hasGraduated) {
          matchedReasons.push('Completed degree requirement satisfied.');
        } else {
          failedReasons.push(
            'Official notification requires a completed degree at the time of application; final-year candidates are not eligible.',
          );
        }
      }
    } else if (
      rules.finalYearEligibility === 'completed_degree_required' &&
      candidate.isStudent &&
      !candidate.hasGraduated
    ) {
      failedReasons.push('Requires a completed degree prior to application.');
    }
  }

  if (rules.graduationYearsAllowed && rules.graduationYearsAllowed.length > 0) {
    if (candidate.graduationYear === undefined) {
      missingFields.push('Graduation year');
      verificationRequiredReasons.push(
        `Verify graduation year requirement (${rules.graduationYearsAllowed.join(', ')}).`,
      );
    } else if (rules.graduationYearsAllowed.includes(candidate.graduationYear)) {
      matchedReasons.push(`Graduation year (${candidate.graduationYear}) is eligible.`);
    } else {
      failedReasons.push(
        `Restricted to graduation years ${rules.graduationYearsAllowed.join(', ')}.`,
      );
    }
  }

  // 10. Custom AND/OR rule group
  if (rules.customRuleGroup) {
    const customOutcome = evaluateConditionGroup(rules.customRuleGroup, candidate);
    if (customOutcome.status === 'failed') {
      failedReasons.push(`Did not meet condition(s): ${customOutcome.labels.join(', ')}.`);
    } else if (customOutcome.status === 'missing') {
      verificationRequiredReasons.push(
        `Additional profile details needed to verify: ${customOutcome.labels.join(', ')}.`,
      );
    } else {
      matchedReasons.push(`Satisfied additional criteria: ${customOutcome.labels.join(', ')}.`);
    }
  }

  if (rules.additionalConditionsText && rules.additionalConditionsText.length > 0) {
    verificationRequiredReasons.push(
      `Review official condition: ${rules.additionalConditionsText[0]}`,
    );
  }

  // Determine Final Deterministic Eligibility Status
  let status: EligibilityStatus;
  if (failedReasons.length > 0) {
    status = 'Does Not Meet Listed Criteria';
  } else if (verificationRequiredReasons.length > 0 || missingFields.length > 0) {
    status = 'Needs Verification';
  } else {
    status = 'Appears Eligible';
  }

  // Documented, testable deterministic scoring algorithm (0 to 100)
  // Weights: Eligibility (50), Interests (15), Qualification/Branch (15), Location (10), Deadline (5), Freshness (5)
  const eligibilityPoints =
    status === 'Appears Eligible' ? 50 : status === 'Needs Verification' ? 30 : 5;

  const userInterests = (candidate.interests ?? []).map(normalizeStr);
  const oppTagsAndCat = [opportunity.category, ...(opportunity.tags ?? []), opportunity.opportunityType].map(
    normalizeStr,
  );
  const interestMatches = userInterests.filter((i) =>
    oppTagsAndCat.some((t) => t.includes(i) || i.includes(t)),
  ).length;
  const interestPoints =
    userInterests.length === 0 ? 8 : Math.min(15, interestMatches > 0 ? 8 + interestMatches * 3 : 2);

  const qualificationPoints =
    rules.requiredQualifications || rules.eligibleBranches
      ? failedReasons.some((r) => r.includes('branch') || r.includes('qualification'))
        ? 0
        : matchedReasons.some((r) => r.includes('branch') || r.includes('qualification'))
          ? 15
          : 7
      : 10;

  const locationPoints = isAllIndia
    ? 8
    : candidate.state && applicableStates.some((s) => normalizeStr(s) === normalizeStr(candidate.state))
      ? 10
      : 2;

  const deadlinePoints =
    daysLeft === null ? 3 : daysLeft >= 0 && daysLeft <= 14 ? 5 : daysLeft > 14 ? 4 : 0;

  const verifiedUtc = parseDateToUtcDay(opportunity.lastVerifiedAt);
  const refUtc = parseDateToUtcDay(referenceDate.toISOString());
  const daysSinceVerified =
    verifiedUtc !== null && refUtc !== null ? Math.max(0, (refUtc - verifiedUtc) / 86400000) : 90;
  const freshnessPoints = daysSinceVerified <= 30 ? 5 : daysSinceVerified <= 90 ? 3 : 1;

  const totalScore = Math.min(
    100,
    Math.max(
      0,
      eligibilityPoints +
        interestPoints +
        qualificationPoints +
        locationPoints +
        deadlinePoints +
        freshnessPoints,
    ),
  );

  return {
    opportunityId: opportunity.id,
    status,
    score: totalScore,
    scoreBreakdown: {
      eligibilityPoints,
      interestPoints,
      qualificationPoints,
      locationPoints,
      deadlinePoints,
      freshnessPoints,
    },
    matchedReasons,
    verificationRequiredReasons,
    failedReasons,
    missingFields,
    details,
  };
}

export function rankOpportunities(
  opportunities: Opportunity[],
  candidate: FlatCandidateProfile | Partial<UserProfile>,
  referenceDate: Date = new Date(),
) {
  return opportunities
    .map((opportunity) => ({
      opportunity,
      evaluation: evaluateOpportunityEligibility(opportunity, candidate, referenceDate),
    }))
    .sort((a, b) => {
      const rankWeight = (s: EligibilityStatus) =>
        s === 'Appears Eligible' ? 3 : s === 'Needs Verification' ? 2 : 1;
      const diff = rankWeight(b.evaluation.status) - rankWeight(a.evaluation.status);
      if (diff !== 0) return diff;
      return b.evaluation.score - a.evaluation.score;
    });
}
