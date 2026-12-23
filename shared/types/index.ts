export type UserRole = 'user' | 'admin' | 'super_admin';

export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type ResidenceType = 'rural' | 'urban';
export type SocialCategory = 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
export type OpportunityType = 'scheme' | 'scholarship' | 'job' | 'internship';
export type GovernmentLevel = 'central' | 'state' | 'psu';

export type VerificationStatus = 'verified' | 'pending' | 'draft' | 'rejected' | 'needs_correction';
export type PublicationStatus = 'published' | 'unpublished' | 'archived' | 'draft';
export type LifecycleStatus = 'active' | 'upcoming' | 'expired' | 'ongoing';

export type FinalYearEligibility =
  | 'final_year_allowed'
  | 'completed_degree_required'
  | 'conditional'
  | 'eligibility_unclear';

export type EligibilityStatus =
  | 'Appears Eligible'
  | 'Needs Verification'
  | 'Does Not Meet Listed Criteria';

export type ApplicationStatus =
  | 'Saved'
  | 'Interested'
  | 'Preparing Documents'
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Examination Scheduled'
  | 'Interview Scheduled'
  | 'Document Verification'
  | 'Selected'
  | 'Rejected'
  | 'Completed';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  accountStatus: 'active' | 'suspended' | 'deletion_requested';
  emailVerified: boolean;
  onboardingCompleted: boolean;
  privacyConsent: {
    analyticsConsent: boolean;
    aiPersonalizationConsent: boolean;
    chatHistoryConsent: boolean;
    updatedAt: string;
  };
  personal: {
    fullName: string;
    dateOfBirth?: string; // YYYY-MM-DD
    age?: number;
    gender?: Gender;
    state?: string;
    district?: string;
    residence?: ResidenceType;
  };
  education: {
    highestQualification?: string;
    currentCourse?: string;
    branch?: string;
    currentAcademicYear?: number;
    semester?: number;
    graduationYear?: number;
    percentageOrCgpa?: number;
    gradingScale?: 'percentage' | 'cgpa10';
    isStudent?: boolean;
    isFinalYear?: boolean;
    hasGraduated?: boolean;
    gateQualified?: boolean;
  };
  economicSocial: {
    annualFamilyIncome?: number; // in INR
    employmentStatus?: 'student' | 'unemployed' | 'employed' | 'self_employed' | 'farmer' | 'retired';
    occupation?: string;
    socialCategory?: SocialCategory;
    isEws?: boolean;
    hasDisability?: boolean;
    disabilityPercentage?: number;
    isMinority?: boolean;
    isFarmer?: boolean;
  };
  interests: string[];
  preferences: {
    preferredStates: string[];
    preferredJobLocations: string[];
    preferredLanguage: string;
    emailNotifications: boolean;
    pushNotifications: boolean;
    deadlineReminders: boolean;
    reminderDaysBefore: number[]; // e.g., [30, 15, 7, 3, 1]
  };
  profileCompletionPercentage: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConditionCriterion {
  field:
    | 'age'
    | 'gender'
    | 'state'
    | 'district'
    | 'residence'
    | 'annualFamilyIncome'
    | 'socialCategory'
    | 'isEws'
    | 'hasDisability'
    | 'isMinority'
    | 'isFarmer'
    | 'highestQualification'
    | 'currentCourse'
    | 'branch'
    | 'currentAcademicYear'
    | 'graduationYear'
    | 'percentageOrCgpa'
    | 'isStudent'
    | 'isFinalYear'
    | 'hasGraduated'
    | 'gateQualified'
    | 'employmentStatus'
    | 'occupation';
  operator: 'eq' | 'neq' | 'in' | 'not_in' | 'lte' | 'gte' | 'between' | 'contains';
  value: string | number | boolean | Array<string | number>;
  label: string;
  requiredForEligibility?: boolean;
}

export interface ConditionGroup {
  logic: 'AND' | 'OR';
  conditions: Array<ConditionCriterion | ConditionGroup>;
}

export interface EligibilityRules {
  minAge?: number;
  maxAge?: number;
  ageCutoffDate?: string; // YYYY-MM-DD
  ageRelaxationSummary?: string;
  ageRelaxationYearsByCategory?: Partial<Record<SocialCategory | 'PwD', number>>;
  maxAnnualIncome?: number;
  minAnnualIncome?: number;
  allowedGenders?: Gender[];
  allowedStates?: string[]; // empty or ['All India'] for nationwide
  allowedDistricts?: string[];
  allowedResidences?: ResidenceType[];
  allowedSocialCategories?: SocialCategory[];
  ewsRequired?: boolean;
  disabilityRequired?: boolean;
  minorityRequired?: boolean;
  farmerRequired?: boolean;
  requiredQualifications?: string[];
  allowedCourses?: string[];
  eligibleBranches?: string[];
  minPercentage?: number;
  graduationYearsAllowed?: number[];
  finalYearEligibility?: FinalYearEligibility;
  degreeProofRequirement?: string;
  degreeCompletionCutoffDate?: string;
  gateRequired?: boolean;
  experienceYearsMin?: number;
  experienceYearsMax?: number;
  studentRequired?: boolean;
  customRuleGroup?: ConditionGroup;
  additionalConditionsText?: string[];
}

export interface BaseOpportunity {
  id: string;
  slug: string;
  title: string;
  titleHi?: string;
  description: string;
  descriptionHi?: string;
  opportunityType: OpportunityType;
  governmentLevel: GovernmentLevel;
  organization: string;
  ministryOrDepartment?: string;
  category: string;
  subCategories?: string[];
  applicableStates: string[]; // ['All India'] or list of states
  benefits: string[];
  requiredDocuments: string[];
  applicationMode: 'online' | 'offline' | 'both';
  applicationProcedure: string[];
  eligibilitySummary: string[];
  eligibilityRules: EligibilityRules;
  officialUrl: string;
  officialNotificationUrl?: string;
  sourceUrl: string;
  sourceOrganization: string;
  applicationStartDate?: string;
  applicationDeadline?: string; // ISO date or undefined for ongoing
  isOngoing?: boolean;
  lifecycleStatus: LifecycleStatus;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  lastVerifiedAt: string;
  retrievedAt?: string;
  originalNotificationRef?: string;
  viewCount?: number;
  bookmarkCount?: number;
  tags: string[];
  isDemoFixture?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SchemeOpportunity extends BaseOpportunity {
  opportunityType: 'scheme';
  schemeCode?: string;
  financialAssistanceSummary?: string;
}

export interface ScholarshipOpportunity extends BaseOpportunity {
  opportunityType: 'scholarship';
  provider: string;
  scholarshipAmount: string;
  educationLevels: string[];
  applicableCourses: string[];
  academicYear: string;
  applicationCycle: 'fresh' | 'renewal' | 'both';
  scholarshipTypes: string[]; // merit-based, income-based, SC/ST/OBC/EWS, minority, girl, engineering, etc.
}

export interface JobOpportunity extends BaseOpportunity {
  opportunityType: 'job' | 'internship';
  advertisementNumber?: string;
  vacancies?: number | string;
  recruitmentType: 'permanent' | 'contract' | 'apprenticeship' | 'internship' | 'fellowship';
  jobLocation: string[];
  salaryOrPayLevel: string;
  applicationFee?: string;
  selectionProcess: string[];
  examinationDate?: string;
  isPsu?: boolean;
  gateStatus?: 'required' | 'not_required' | 'preferred';
}

export type Opportunity = SchemeOpportunity | ScholarshipOpportunity | JobOpportunity;

export interface EligibilityCheckDetail {
  criterion: string;
  status: 'passed' | 'failed' | 'missing' | 'conditional';
  message: string;
}

export interface EligibilityEvaluation {
  opportunityId: string;
  status: EligibilityStatus;
  score: number; // 0-100 deterministic score
  scoreBreakdown: {
    eligibilityPoints: number;
    interestPoints: number;
    qualificationPoints: number;
    locationPoints: number;
    deadlinePoints: number;
    freshnessPoints: number;
  };
  matchedReasons: string[];
  verificationRequiredReasons: string[];
  failedReasons: string[];
  missingFields: string[];
  details: EligibilityCheckDetail[];
}

export interface RecommendationItem {
  opportunity: Opportunity;
  evaluation: EligibilityEvaluation;
}

export interface ApplicationTimelineEntry {
  status: ApplicationStatus;
  timestamp: string;
  note?: string;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  opportunityId: string;
  opportunityTitle: string;
  opportunityType: OpportunityType;
  organization: string;
  officialUrl: string;
  status: ApplicationStatus;
  appliedDate?: string;
  deadlineDate?: string;
  referenceNumber?: string;
  notes?: string;
  documentChecklist: Array<{
    name: string;
    completed: boolean;
  }>;
  reminderDaysBefore: number[];
  timeline: ApplicationTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface BookmarkRecord {
  id: string;
  userId: string;
  opportunityId: string;
  opportunityType: OpportunityType;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type:
    | 'new_scheme'
    | 'scholarship_announcement'
    | 'new_job'
    | 'psu_vacancy'
    | 'deadline_extension'
    | 'closing_reminder'
    | 'eligibility_change'
    | 'saved_update'
    | 'admin_broadcast';
  title: string;
  body: string;
  opportunityId?: string;
  opportunitySlug?: string;
  opportunityType?: OpportunityType;
  channel: 'in_app' | 'email' | 'push';
  read: boolean;
  dedupeKey?: string;
  createdAt: string;
}

export interface ChatCitation {
  id: string;
  title: string;
  opportunityType: OpportunityType;
  slug: string;
  officialUrl: string;
  sourceUrl: string;
  deadline?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language?: string;
  citations?: ChatCitation[];
  suggestedFollowUps?: string[];
  disclaimer?: string;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  userId?: string;
  messages: ChatMessage[];
  consentToSave: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DataSourceConfig {
  id: string;
  name: string;
  url: string;
  organization: string;
  ingestionMethod: 'official_api' | 'open_dataset' | 'rss_feed' | 'csv_import' | 'json_import' | 'pdf_import' | 'manual';
  targetType: OpportunityType;
  scheduleCron: string;
  apiAvailable: boolean;
  requiresAuthOrKey: boolean;
  usageNotes: string;
  enabled: boolean;
  lastRunAt?: string;
  lastStatus?: 'success' | 'partial' | 'failed';
}

export interface ImportJob {
  id: string;
  sourceId?: string;
  sourceName: string;
  method: DataSourceConfig['ingestionMethod'];
  targetType: OpportunityType;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  totalRecords: number;
  createdDrafts: number;
  duplicatesSkipped: number;
  errors: string[];
  initiatedBy: string;
  createdAt: string;
  completedAt?: string;
}

export interface VerificationQueueItem {
  id: string;
  importJobId?: string;
  targetType: OpportunityType;
  existingOpportunityId?: string;
  proposedData: Partial<Opportunity>;
  previousData?: Partial<Opportunity>;
  changedFields: string[];
  duplicateScore?: number;
  sourceUrl: string;
  sourceOrganization: string;
  status: 'pending' | 'approved' | 'rejected' | 'needs_correction';
  reviewerNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AdminLog {
  id: string;
  adminId: string;
  adminEmail?: string;
  action: string;
  targetCollection: string;
  recordId: string;
  changedFields: string[];
  previousSummary?: Record<string, unknown>;
  newSummary?: Record<string, unknown>;
  timestamp: string;
}

export interface FeedbackItem {
  id: string;
  userId?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  category: 'bug' | 'data_correction' | 'feature_request' | 'general';
  relatedOpportunityId?: string;
  status: 'open' | 'in_review' | 'resolved';
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  nameHi: string;
  slug: string;
  description: string;
  iconName: string;
  opportunityTypes: OpportunityType[];
  order: number;
}
