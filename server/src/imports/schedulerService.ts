import { getGeminiUsageSnapshot } from './geminiDiscoveryService';
import {
  runExpiredOpportunityCheck,
  runGroundedDiscoverySync,
  type GroundedSyncSummary,
} from './ingestionService';

export interface SchedulerStatus {
  localSchedulerEnabled: boolean;
  timezone: 'Asia/Kolkata';
  intervals: {
    jobsHours: number;
    scholarshipsHours: number;
    schemesHours: number;
    internshipsHours: number;
    expiredCheckHours: number;
  };
  lastSyncAt: string | null;
  nextScheduledSyncAt: string | null;
  lastSummary: Omit<GroundedSyncSummary, 'previewRecords'> | null;
  geminiUsage: ReturnType<typeof getGeminiUsageSnapshot>;
}

const state: {
  lastSyncAt: string | null;
  nextScheduledSyncAt: string | null;
  lastSummary: Omit<GroundedSyncSummary, 'previewRecords'> | null;
  timers: NodeJS.Timeout[];
} = {
  lastSyncAt: null,
  nextScheduledSyncAt: null,
  lastSummary: null,
  timers: [],
};

export function recordSyncRun(summary: GroundedSyncSummary) {
  state.lastSyncAt = summary.syncedAt;
  const nextMs = Date.now() + 12 * 60 * 60 * 1000;
  state.nextScheduledSyncAt = new Date(nextMs).toISOString();
  const { previewRecords: _ignored, ...rest } = summary;
  state.lastSummary = rest;
}

export function getSchedulerStatus(): SchedulerStatus {
  return {
    localSchedulerEnabled: process.env.ENABLE_LOCAL_SCHEDULER === 'true',
    timezone: 'Asia/Kolkata',
    intervals: {
      jobsHours: 12,
      scholarshipsHours: 24,
      schemesHours: 24,
      internshipsHours: 24,
      expiredCheckHours: 24,
    },
    lastSyncAt: state.lastSyncAt,
    nextScheduledSyncAt: state.nextScheduledSyncAt,
    lastSummary: state.lastSummary,
    geminiUsage: getGeminiUsageSnapshot(),
  };
}

/**
 * Optional localhost background scheduler (enabled only when ENABLE_LOCAL_SCHEDULER=true).
 * Never requires paid Cloud Scheduler to run locally.
 */
export function startLocalSchedulerIfEnabled() {
  if (process.env.ENABLE_LOCAL_SCHEDULER !== 'true') return;
  if (state.timers.length > 0) return;

  const hours12 = 12 * 60 * 60 * 1000;
  const hours24 = 24 * 60 * 60 * 1000;
  state.nextScheduledSyncAt = new Date(Date.now() + hours12).toISOString();

  state.timers.push(
    setInterval(async () => {
      try {
        const res = await runGroundedDiscoverySync({
          categories: ['Government Jobs', 'PSU Jobs'],
          initiatedBy: 'LOCAL_SCHEDULER_12H',
        });
        recordSyncRun(res);
      } catch (err) {
        console.warn('[LocalScheduler Jobs]', err instanceof Error ? err.message : err);
      }
    }, hours12),
  );

  state.timers.push(
    setInterval(async () => {
      try {
        const res = await runGroundedDiscoverySync({
          categories: [
            'Central Government Schemes',
            'State Government Schemes',
            'Government Scholarships',
            'Government Internships',
          ],
          initiatedBy: 'LOCAL_SCHEDULER_24H',
        });
        recordSyncRun(res);
        await runExpiredOpportunityCheck('LOCAL_SCHEDULER_24H').catch(() => undefined);
      } catch (err) {
        console.warn('[LocalScheduler 24H]', err instanceof Error ? err.message : err);
      }
    }, hours24),
  );

  console.log('[Yojana Mitra Scheduler] Local background scheduler active (Asia/Kolkata intervals).');
}
