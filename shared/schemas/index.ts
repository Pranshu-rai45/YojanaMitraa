import { z } from 'zod';

export const genderSchema = z.enum(['male', 'female', 'other', 'prefer_not_to_say']);
export const residenceSchema = z.enum(['rural', 'urban']);
export const socialCategorySchema = z.enum(['General', 'OBC', 'SC', 'ST', 'EWS']);
export const opportunityTypeSchema = z.enum(['scheme', 'scholarship', 'job', 'internship']);
export const applicationStatusSchema = z.enum([
  'Saved',
  'Interested',
  'Preparing Documents',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Examination Scheduled',
  'Interview Scheduled',
  'Document Verification',
  'Selected',
  'Rejected',
  'Completed',
]);

export const userProfileUpdateSchema = z.object({
  onboardingCompleted: z.boolean().optional(),
  privacyConsent: z
    .object({
      analyticsConsent: z.boolean(),
      aiPersonalizationConsent: z.boolean(),
      chatHistoryConsent: z.boolean(),
      updatedAt: z.string().optional(),
    })
    .optional(),
  personal: z
    .object({
      fullName: z.string().trim().min(2).max(120),
      dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
      age: z.number().int().min(0).max(120).optional(),
      gender: genderSchema.optional(),
      state: z.string().trim().max(80).optional(),
      district: z.string().trim().max(80).optional(),
      residence: residenceSchema.optional(),
    })
    .optional(),
  education: z
    .object({
      highestQualification: z.string().trim().max(100).optional(),
      currentCourse: z.string().trim().max(100).optional(),
      branch: z.string().trim().max(100).optional(),
      currentAcademicYear: z.number().int().min(1).max(8).optional(),
      semester: z.number().int().min(1).max(16).optional(),
      graduationYear: z.number().int().min(1980).max(2040).optional(),
      percentageOrCgpa: z.number().min(0).max(100).optional(),
      gradingScale: z.enum(['percentage', 'cgpa10']).optional(),
      isStudent: z.boolean().optional(),
      isFinalYear: z.boolean().optional(),
      hasGraduated: z.boolean().optional(),
      gateQualified: z.boolean().optional(),
    })
    .optional(),
  economicSocial: z
    .object({
      annualFamilyIncome: z.number().min(0).max(100000000).optional(),
      employmentStatus: z
        .enum(['student', 'unemployed', 'employed', 'self_employed', 'farmer', 'retired'])
        .optional(),
      occupation: z.string().trim().max(100).optional(),
      socialCategory: socialCategorySchema.optional(),
      isEws: z.boolean().optional(),
      hasDisability: z.boolean().optional(),
      disabilityPercentage: z.number().min(0).max(100).optional(),
      isMinority: z.boolean().optional(),
      isFarmer: z.boolean().optional(),
    })
    .optional(),
  interests: z.array(z.string().trim().max(80)).max(25).optional(),
  preferences: z
    .object({
      preferredStates: z.array(z.string().trim().max(80)).max(36),
      preferredJobLocations: z.array(z.string().trim().max(80)).max(36),
      preferredLanguage: z.string().trim().min(2).max(10),
      emailNotifications: z.boolean(),
      pushNotifications: z.boolean(),
      deadlineReminders: z.boolean(),
      reminderDaysBefore: z.array(z.number().int().min(1).max(60)).max(10),
    })
    .optional(),
});

export const eligibilityCheckInputSchema = z.object({
  age: z.number().int().min(0).max(120).optional(),
  dateOfBirth: z.string().optional(),
  gender: genderSchema.optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  residence: residenceSchema.optional(),
  socialCategory: socialCategorySchema.optional(),
  isEws: z.boolean().optional(),
  hasDisability: z.boolean().optional(),
  isMinority: z.boolean().optional(),
  isFarmer: z.boolean().optional(),
  annualFamilyIncome: z.number().min(0).max(100000000).optional(),
  highestQualification: z.string().trim().max(100).optional(),
  currentCourse: z.string().trim().max(100).optional(),
  branch: z.string().trim().max(100).optional(),
  currentAcademicYear: z.number().int().min(1).max(8).optional(),
  graduationYear: z.number().int().min(1980).max(2040).optional(),
  percentageOrCgpa: z.number().min(0).max(100).optional(),
  gradingScale: z.enum(['percentage', 'cgpa10']).optional(),
  isStudent: z.boolean().optional(),
  isFinalYear: z.boolean().optional(),
  hasGraduated: z.boolean().optional(),
  gateQualified: z.boolean().optional(),
  employmentStatus: z
    .enum(['student', 'unemployed', 'employed', 'self_employed', 'farmer', 'retired'])
    .optional(),
  occupation: z.string().trim().max(100).optional(),
  interests: z.array(z.string().trim().max(80)).optional(),
  opportunityTypes: z.array(opportunityTypeSchema).optional(),
});

export const opportunityPayloadSchema = z.object({
  title: z.string().trim().min(3).max(220),
  titleHi: z.string().trim().max(260).optional(),
  slug: z.string().trim().min(3).max(220).optional(),
  description: z.string().trim().min(10).max(5000),
  descriptionHi: z.string().trim().max(5000).optional(),
  opportunityType: opportunityTypeSchema,
  governmentLevel: z.enum(['central', 'state', 'psu']),
  organization: z.string().trim().min(2).max(200),
  ministryOrDepartment: z.string().trim().max(200).optional(),
  category: z.string().trim().min(2).max(120),
  applicableStates: z.array(z.string().trim().max(80)).min(1),
  benefits: z.array(z.string().trim().max(500)).min(1),
  requiredDocuments: z.array(z.string().trim().max(300)).default([]),
  applicationMode: z.enum(['online', 'offline', 'both']).default('online'),
  applicationProcedure: z.array(z.string().trim().max(600)).default([]),
  eligibilitySummary: z.array(z.string().trim().max(400)).default([]),
  eligibilityRules: z.record(z.unknown()).default({}),
  officialUrl: z.string().url(),
  officialNotificationUrl: z.string().url().optional().or(z.literal('')),
  sourceUrl: z.string().url(),
  sourceOrganization: z.string().trim().min(2).max(200),
  applicationStartDate: z.string().optional(),
  applicationDeadline: z.string().optional(),
  isOngoing: z.boolean().optional(),
  tags: z.array(z.string().trim().max(60)).default([]),
});

export const applicationUpsertSchema = z.object({
  opportunityId: z.string().trim().min(1),
  opportunityTitle: z.string().trim().min(1).max(250),
  opportunityType: opportunityTypeSchema,
  organization: z.string().trim().min(1).max(200),
  officialUrl: z.string().url(),
  status: applicationStatusSchema,
  appliedDate: z.string().optional(),
  deadlineDate: z.string().optional(),
  referenceNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(2000).optional(),
  documentChecklist: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(200),
        completed: z.boolean(),
      }),
    )
    .optional(),
  reminderDaysBefore: z.array(z.number().int().min(1).max(60)).optional(),
});

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1200),
  sessionId: z.string().trim().max(100).optional(),
  language: z.string().trim().min(2).max(16).default('auto'),
  consentToSave: z.boolean().default(false),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      }),
    )
    .max(10)
    .optional(),
  inlineProfile: eligibilityCheckInputSchema.optional(),
});

export const feedbackSubmissionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email(),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(3000),
  category: z.enum(['bug', 'data_correction', 'feature_request', 'general']).default('general'),
  relatedOpportunityId: z.string().trim().max(120).optional(),
});

export const importRecordsRequestSchema = z.object({
  sourceName: z.string().trim().min(2).max(160),
  sourceUrl: z.string().url(),
  targetType: opportunityTypeSchema,
  method: z.enum(['csv_import', 'json_import', 'pdf_import', 'official_api', 'open_dataset', 'rss_feed', 'manual']),
  records: z.array(z.record(z.unknown())).min(1).max(500),
});
