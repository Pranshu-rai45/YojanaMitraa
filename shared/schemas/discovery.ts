import { z } from 'zod';
import type {
  FinalYearEligibility,
  GovernmentLevel,
  Opportunity,
  OpportunityType,
} from '../types';

export const discoveredOpportunitySchema = z.object({
  title: z.string().trim().min(3).max(260),
  description: z.string().trim().min(10).max(4000),
  type: z.enum(['scheme', 'scholarship', 'job', 'internship']),
  category: z.string().trim().min(2).max(120),
  organization: z.string().trim().min(2).max(220),
  governmentLevel: z.enum(['central', 'state', 'psu', 'unknown']).default('unknown'),
  state: z.string().trim().max(120).default('All India'),
  eligibility: z.array(z.string().trim().max(400)).default([]),
  minimumAge: z.number().int().min(0).max(100).nullable().default(null),
  maximumAge: z.number().int().min(0).max(100).nullable().default(null),
  incomeLimit: z.number().min(0).max(100000000).nullable().default(null),
  qualification: z.array(z.string().trim().max(120)).default([]),
  eligibleBranches: z.array(z.string().trim().max(120)).default([]),
  finalYearEligibility: z
    .enum(['allowed', 'not_allowed', 'conditional', 'unknown'])
    .default('unknown'),
  degreeProofRequirement: z.string().trim().max(500).default(''),
  benefits: z.array(z.string().trim().max(400)).default([]),
  scholarshipAmount: z.union([z.string().max(200), z.number()]).nullable().default(null),
  salary: z.string().trim().max(240).default(''),
  vacancies: z.union([z.number().int().min(0), z.string().max(100)]).nullable().default(null),
  requiredDocuments: z.array(z.string().trim().max(240)).default([]),
  applicationProcess: z.array(z.string().trim().max(500)).default([]),
  startDate: z.string().trim().max(40).nullable().default(null),
  lastDate: z.string().trim().max(40).nullable().default(null),
  officialWebsite: z.string().trim().max(500).default(''),
  applicationLink: z.string().trim().max(500).default(''),
  notificationLink: z.string().trim().max(500).default(''),
  sourceUrl: z.string().trim().max(500).default(''),
  notificationId: z.string().trim().max(140).optional().default(''),
  verificationStatus: z
    .enum(['pending', 'verified', 'rejected', 'needs_correction'])
    .default('pending'),
  lastUpdated: z.string().trim().max(60).default(''),
});

export type DiscoveredOpportunity = z.infer<typeof discoveredOpportunitySchema>;

export const DISCOVERY_CATEGORIES = [
  'Central Government Schemes',
  'State Government Schemes',
  'Government Scholarships',
  'Undergraduate Scholarships',
  'Postgraduate Scholarships',
  'Engineering Scholarships',
  'Government Jobs',
  'PSU Jobs',
  'Government Internships',
  'Skill Development Programs',
  'Education Loan Schemes',
  'Agriculture Schemes',
  'Women Empowerment Schemes',
  'Financial Assistance Schemes',
  'Employment Opportunities',
  'Startup and Entrepreneurship Schemes',
] as const;

export type DiscoveryCategory = (typeof DISCOVERY_CATEGORIES)[number];

function mapFinalYear(val: DiscoveredOpportunity['finalYearEligibility']): FinalYearEligibility {
  switch (val) {
    case 'allowed':
      return 'final_year_allowed';
    case 'not_allowed':
      return 'completed_degree_required';
    case 'conditional':
      return 'conditional';
    default:
      return 'eligibility_unclear';
  }
}

function makeSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
}

/**
 * Converts a Zod-validated Gemini discovered record into the platform's canonical Opportunity format
 * staged in pending/draft mode until verified by an administrator.
 */
export function toCanonicalOpportunityDraft(
  item: DiscoveredOpportunity,
  groundingChunks: Array<{ title?: string; uri?: string }> = [],
): Partial<Opportunity> {
  const now = new Date().toISOString();
  const oppType: OpportunityType = item.type;
  const govLevel: GovernmentLevel =
    item.governmentLevel === 'state' || item.governmentLevel === 'psu'
      ? item.governmentLevel
      : 'central';

  const applicableStates =
    item.state && item.state.trim() && item.state.toLowerCase() !== 'unknown'
      ? item.state.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
      : ['All India'];

  const officialUrl = item.applicationLink || item.officialWebsite || item.sourceUrl;
  const isOngoing = !item.lastDate;

  const base: Partial<Opportunity> = {
    slug: makeSlug(item.title),
    title: item.title,
    description: item.description,
    opportunityType: oppType,
    governmentLevel: govLevel,
    organization: item.organization,
    category: item.category,
    applicableStates,
    benefits:
      item.benefits.length > 0
        ? item.benefits
        : ['Refer to linked official portal for complete benefits'],
    requiredDocuments: item.requiredDocuments,
    applicationMode: 'online',
    applicationProcedure: item.applicationProcess,
    eligibilitySummary: item.eligibility,
    eligibilityRules: {
      minAge: item.minimumAge ?? undefined,
      maxAge: item.maximumAge ?? undefined,
      maxAnnualIncome: item.incomeLimit ?? undefined,
      allowedStates: applicableStates,
      requiredQualifications: item.qualification.length > 0 ? item.qualification : undefined,
      eligibleBranches: item.eligibleBranches.length > 0 ? item.eligibleBranches : undefined,
      finalYearEligibility:
        oppType === 'job' || oppType === 'internship'
          ? mapFinalYear(item.finalYearEligibility)
          : undefined,
      degreeProofRequirement: item.degreeProofRequirement || undefined,
    },
    officialUrl,
    officialNotificationUrl: item.notificationLink || undefined,
    sourceUrl: item.sourceUrl || officialUrl,
    sourceOrganization: item.organization,
    originalNotificationRef: item.notificationId || undefined,
    applicationStartDate: item.startDate ?? undefined,
    applicationDeadline: item.lastDate ?? undefined,
    isOngoing,
    lifecycleStatus: isOngoing ? 'ongoing' : 'active',
    verificationStatus: 'pending',
    publicationStatus: 'draft',
    retrievedAt: now,
    lastVerifiedAt: item.lastUpdated || now,
    tags: [
      oppType,
      govLevel,
      ...applicableStates.map((s) => s.toLowerCase().replace(/\s+/g, '-')),
      ...(groundingChunks.length > 0 ? ['google-search-grounded'] : []),
    ],
    isDemoFixture: false,
    createdAt: now,
    updatedAt: now,
  };

  if (oppType === 'scholarship') {
    return {
      ...base,
      opportunityType: 'scholarship',
      provider: item.organization,
      scholarshipAmount:
        item.scholarshipAmount !== null ? String(item.scholarshipAmount) : 'As per official guidelines',
      educationLevels: item.qualification.length > 0 ? item.qualification : ['Eligible Students'],
      applicableCourses: item.eligibleBranches.length > 0 ? item.eligibleBranches : ['Listed Courses'],
      academicYear: '2026-27',
      applicationCycle: 'both',
      scholarshipTypes: [item.category],
    };
  }

  if (oppType === 'job' || oppType === 'internship') {
    return {
      ...base,
      opportunityType: oppType,
      advertisementNumber: item.notificationId || undefined,
      vacancies: item.vacancies ?? undefined,
      recruitmentType: oppType === 'internship' ? 'internship' : 'permanent',
      jobLocation: applicableStates,
      salaryOrPayLevel: item.salary || 'As per official notification',
      selectionProcess: ['Refer to official notification'],
      isPsu: govLevel === 'psu',
    };
  }

  return base;
}
