import type { DiscoveredOpportunity } from '@shared/schemas/discovery';
import type {
  AdminLog,
  DataSourceConfig,
  FeedbackItem,
  ImportJob,
  Opportunity,
  OpportunityType,
  UserRole,
  VerificationQueueItem,
} from '@shared/types';
import { apiRequest } from './apiClient';

export interface AdminMetricsResponse {
  totalUsers: number;
  totalSchemes: number;
  totalScholarships: number;
  totalJobs: number;
  pendingVerification: number;
  expiredOpportunities: number;
  recentImports: ImportJob[];
  recentAdminLogs: AdminLog[];
}

export interface AiDiscoveryStatusResponse {
  localSchedulerEnabled: boolean;
  timezone: string;
  intervals: {
    jobsHours: number;
    scholarshipsHours: number;
    schemesHours: number;
    internshipsHours: number;
    expiredCheckHours: number;
  };
  lastSyncAt: string | null;
  nextScheduledSyncAt: string | null;
  lastSummary: {
    totalDiscovered: number;
    newlyDiscovered: number;
    updatedRecords: number;
    duplicatesSkipped: number;
    rejectedNonOfficialCount: number;
    failedCategories: Array<{ category: string; error: string }>;
    syncedAt: string;
  } | null;
  geminiUsage: {
    dailyCallsUsed: number;
    dailyBudget: number;
    callsRemaining: number;
    cacheEntries: number;
  };
  pendingVerification: number;
  recentImportLogs: Array<Record<string, unknown>>;
}

export interface AiSyncSummary {
  dryRun: boolean;
  categoriesSynced: string[];
  totalDiscovered: number;
  newlyDiscovered: number;
  updatedRecords: number;
  duplicatesSkipped: number;
  rejectedNonOfficialCount: number;
  failedCategories: Array<{ category: string; error: string }>;
  previewRecords: DiscoveredOpportunity[];
  groundingCitationsCount: number;
  syncedAt: string;
}

export const adminService = {
  getMetrics: () => apiRequest<AdminMetricsResponse>('/admin/metrics'),
  getAiDiscoveryStatus: () => apiRequest<AiDiscoveryStatusResponse>('/admin/ai-discovery/status'),
  runAiDiscoverySync: (payload: {
    scope: 'schemes' | 'scholarships' | 'jobs' | 'psu' | 'internships' | 'all';
    state?: string;
    dryRun?: boolean;
    bypassCache?: boolean;
  }) =>
    apiRequest<{ summary: AiSyncSummary }>('/admin/ai-discovery/sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  checkExpiredOpportunities: () =>
    apiRequest<{ checked: number; markedExpired: number; skippedOngoing: number; checkedAt: string }>(
      '/admin/ai-discovery/check-expired',
      { method: 'POST' },
    ),
  getUsers: (q = '') =>
    apiRequest<{
      users: Array<{
        uid: string;
        email: string;
        fullName: string;
        state: string;
        role: UserRole;
        accountStatus: string;
        createdAt?: string;
      }>;
    }>(`/admin/users?q=${encodeURIComponent(q)}`),
  updateUserStatus: (uid: string, accountStatus: 'active' | 'suspended') =>
    apiRequest(`/admin/users/${uid}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ accountStatus }),
    }),
  updateUserRole: (uid: string, role: UserRole) =>
    apiRequest(`/admin/users/${uid}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  getOpportunities: (type?: OpportunityType) =>
    apiRequest<{ items: Opportunity[]; dataSource: string }>(
      `/admin/opportunities${type ? `?type=${type}` : ''}`,
    ),
  createOpportunity: (payload: Record<string, unknown>) =>
    apiRequest<{ item: Opportunity }>('/admin/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOpportunityStatus: (
    type: OpportunityType,
    id: string,
    patch: { publicationStatus?: string; verificationStatus?: string; lifecycleStatus?: string },
  ) =>
    apiRequest(`/admin/opportunities/${type}/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  getDataSources: () => apiRequest<{ sources: DataSourceConfig[] }>('/admin/data-sources'),
  runImportJob: (payload: {
    sourceName: string;
    sourceUrl: string;
    targetType: OpportunityType;
    method: DataSourceConfig['ingestionMethod'];
    records: Array<Record<string, unknown>>;
  }) =>
    apiRequest<{ job: ImportJob }>('/admin/imports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getVerificationQueue: () =>
    apiRequest<{ items: VerificationQueueItem[] }>('/admin/verification-queue'),
  editVerificationDraft: (id: string, proposedData: Record<string, unknown>) =>
    apiRequest(`/admin/verification-queue/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ proposedData }),
    }),
  decideVerification: (
    id: string,
    decision: 'approved' | 'rejected' | 'needs_correction',
    reviewerNotes?: string,
  ) =>
    apiRequest(`/admin/verification-queue/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, reviewerNotes }),
    }),
  broadcastNotification: (payload: {
    title: string;
    body: string;
    targetState?: string;
    opportunityId?: string;
    opportunityType?: OpportunityType;
  }) =>
    apiRequest<{ delivered: number }>('/admin/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getActivityLogs: () => apiRequest<{ logs: AdminLog[] }>('/admin/activity-logs'),
  getFeedback: () => apiRequest<{ items: FeedbackItem[] }>('/admin/feedback'),
};
