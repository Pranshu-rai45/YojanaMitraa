import { describe, expect, it } from 'vitest';
import {
  calculateAgeOnDate,
  getDaysUntilDeadlineIST,
  isClosingSoonIST,
  isExpiredIST,
} from '../shared/utils/dates';
import {
  discoveredOpportunitySchema,
  toCanonicalOpportunityDraft,
} from '../shared/schemas/discovery';
import {
  detectDuplicateOpportunity,
  mergePreservingVerifiedFields,
  normalizeImportedRecord,
} from '../server/src/imports/ingestionService';
import {
  isOfficialIndianDomain,
  isUntrustedThirdPartyBlog,
  selectVerifiedOfficialUrl,
} from '../server/src/imports/sourcePolicy';
import { DEMO_OPPORTUNITIES } from '../shared/fixtures/opportunities';

describe('IST Date Calculations (Asia/Kolkata)', () => {
  const refDate = new Date('2026-12-22T12:00:00+05:30');

  it('computes days until deadline, closing-soon, and expired accurately', () => {
    expect(getDaysUntilDeadlineIST('2026-12-31', refDate)).toBe(9);
    expect(isClosingSoonIST('2026-12-31', 14, refDate)).toBe(true);
    expect(isExpiredIST('2026-12-20', refDate)).toBe(true);
    expect(isExpiredIST('2027-01-05', refDate)).toBe(false);
    expect(getDaysUntilDeadlineIST(undefined, refDate)).toBeNull();
  });

  it('calculates age on official cutoff date accurately', () => {
    expect(calculateAgeOnDate('2000-07-02', '2027-07-01')).toBe(26);
    expect(calculateAgeOnDate('2000-07-01', '2027-07-01')).toBe(27);
  });
});

describe('Official Source Policy & Grounded Extraction Schema', () => {
  it('accepts official Indian govt/PSU domains and rejects third-party blogs', () => {
    expect(isOfficialIndianDomain('https://www.myscheme.gov.in/schemes/pm-kisan')).toBe(true);
    expect(isOfficialIndianDomain('https://scholarships.gov.in/')).toBe(true);
    expect(isOfficialIndianDomain('https://www.aicte-india.org/')).toBe(true);
    expect(isOfficialIndianDomain('https://uppsc.up.nic.in/')).toBe(true);

    expect(isUntrustedThirdPartyBlog('https://www.sarkariresult.com/latestjob/')).toBe(true);
    expect(isOfficialIndianDomain('https://www.sarkariresult.com/latestjob/')).toBe(false);
    expect(isOfficialIndianDomain('https://www.freejobalert.com/')).toBe(false);

    const verified = selectVerifiedOfficialUrl(
      ['https://www.sarkariresult.com/fake', 'https://ssc.gov.in/notice'],
      ['https://ssc.gov.in/notice'],
    );
    expect(verified).toBe('https://ssc.gov.in/notice');
  });

  it('validates extracted JSON via Zod and maps to pending/draft canonical opportunity', () => {
    const parsed = discoveredOpportunitySchema.parse({
      title: 'AICTE Pragati Scholarship Scheme',
      description: 'Scholarship for meritorious girl students pursuing technical education.',
      type: 'scholarship',
      category: 'Engineering Scholarships',
      organization: 'AICTE',
      governmentLevel: 'central',
      state: 'All India',
      eligibility: ['Female students in 1st year B.Tech/Diploma', 'Family income <= 8 lakh'],
      minimumAge: null,
      maximumAge: null,
      incomeLimit: 800000,
      qualification: ['12th', 'Diploma'],
      eligibleBranches: ['All Engineering'],
      finalYearEligibility: 'unknown',
      degreeProofRequirement: '',
      benefits: ['₹50,000 per annum'],
      scholarshipAmount: 50000,
      salary: '',
      vacancies: null,
      requiredDocuments: ['Income Certificate'],
      applicationProcess: ['Apply on scholarships.gov.in'],
      startDate: null,
      lastDate: '2026-12-31',
      officialWebsite: 'https://www.aicte-india.org/',
      applicationLink: 'https://scholarships.gov.in/',
      notificationLink: '',
      sourceUrl: 'https://scholarships.gov.in/',
      verificationStatus: 'pending',
      lastUpdated: '2026-12-22T00:00:00Z',
    });

    const draft = toCanonicalOpportunityDraft(parsed);
    expect(draft.verificationStatus).toBe('pending');
    expect(draft.publicationStatus).toBe('draft');
    expect(draft.isDemoFixture).toBe(false);
    expect(draft.officialUrl).toBe('https://scholarships.gov.in/');
  });
});

describe('Import Normalization, Duplicate Detection & Verified Field Preservation', () => {
  it('stages valid imported records as draft/pending and rejects malformed URLs', () => {
    const valid = normalizeImportedRecord(
      {
        title: 'Test State Scholarship',
        organization: 'Higher Education Dept',
        applicableStates: 'Uttar Pradesh',
        officialUrl: 'https://scholarship.up.gov.in/',
      },
      {
        targetType: 'scholarship',
        sourceUrl: 'https://scholarship.up.gov.in/',
        sourceOrganization: 'UP Govt',
      },
    );

    expect(valid.valid).toBe(true);
    expect(valid.record?.publicationStatus).toBe('draft');
    expect(valid.record?.verificationStatus).toBe('pending');

    const invalid = normalizeImportedRecord(
      { title: 'AB', officialUrl: 'not-a-url' },
      { targetType: 'scheme', sourceUrl: 'https://india.gov.in/', sourceOrganization: 'NIC' },
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThan(0);
  });

  it('detects exact duplicate records by slug or normalized title and preserves verified fields', () => {
    const existing = DEMO_OPPORTUNITIES[0];
    const dup = detectDuplicateOpportunity(
      {
        title: existing.title,
        slug: existing.slug,
        description: existing.description,
        organization: existing.organization,
        category: existing.category,
        officialUrl: existing.officialUrl,
        applicationDeadline: existing.applicationDeadline,
        applicableStates: existing.applicableStates,
        benefits: existing.benefits,
        eligibilityRules: existing.eligibilityRules,
      },
      DEMO_OPPORTUNITIES,
    );

    expect(dup.isDuplicate).toBe(true);
    expect(dup.matchedId).toBe(existing.id);

    const merged = mergePreservingVerifiedFields(existing, {
      title: existing.title,
      description: 'Short',
      benefits: [],
      requiredDocuments: [],
    });
    expect(merged.description).toBe(existing.description);
    expect(merged.benefits).toEqual(existing.benefits);
  });
});
