import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getDaysUntilDeadlineIST } from '../../shared/utils/dates';
import { createApiApp } from './app';
import {
  runExpiredOpportunityCheck,
  runGroundedDiscoverySync,
} from './imports/ingestionService';
import { dispatchDeduplicatedNotification } from './notifications/emailService';
import { getFirestoreDb } from './utils/firebaseAdmin';

const app = createApiApp();

/**
 * Primary HTTPS API Cloud Function (Asia South 1 - Mumbai)
 */
export const api = onRequest(
  {
    region: 'asia-south1',
    memory: '512MiB',
    timeoutSeconds: 60,
  },
  app,
);

/**
 * Daily deadline expiry check & closing-soon reminder dispatcher (Asia/Kolkata)
 */
export const dailyDeadlineCheck = onSchedule(
  {
    schedule: '0 6 * * *',
    timeZone: 'Asia/Kolkata',
    region: 'asia-south1',
  },
  async () => {
    await runExpiredOpportunityCheck('CLOUD_SCHEDULER');

    const db = getFirestoreDb();
    const appsSnap = await db.collection('applications').limit(500).get();
    for (const appDoc of appsSnap.docs) {
      const appData = appDoc.data();
      if (!appData.deadlineDate) continue;
      const daysLeft = getDaysUntilDeadlineIST(appData.deadlineDate);
      if (daysLeft === null || daysLeft < 0) continue;

      const windows: number[] = appData.reminderDaysBefore ?? [30, 15, 7, 3, 1];
      if (!windows.includes(daysLeft)) continue;

      const userSnap = await db.collection('users').doc(appData.userId).get();
      if (!userSnap.exists) continue;
      const userData = userSnap.data()!;
      if (!userData.preferences?.deadlineReminders) continue;

      await dispatchDeduplicatedNotification({
        userId: appData.userId,
        userEmail: userData.email,
        emailOptIn: Boolean(userData.preferences?.emailNotifications),
        pushOptIn: Boolean(userData.preferences?.pushNotifications),
        type: 'closing_reminder',
        title: `Deadline in ${daysLeft} day(s): ${appData.opportunityTitle}`,
        body: `Your tracked opportunity "${appData.opportunityTitle}" closes on ${appData.deadlineDate} (IST). Verify your documents and submit on the official portal.`,
        dedupeKey: `reminder_${appData.opportunityId}_${daysLeft}d`,
        opportunityId: appData.opportunityId,
        opportunityType: appData.opportunityType,
      });
    }
  },
);

/**
 * Government & PSU Jobs Discovery: Every 12 hours (Asia/Kolkata)
 */
export const every12HoursJobsSync = onSchedule(
  {
    schedule: '0 */12 * * *',
    timeZone: 'Asia/Kolkata',
    region: 'asia-south1',
  },
  async () => {
    await runGroundedDiscoverySync({
      categories: ['Government Jobs', 'PSU Jobs', 'Employment Opportunities'],
      initiatedBy: 'CLOUD_SCHEDULER_12H',
    });
  },
);

/**
 * Scholarships Discovery: Every 24 hours (Asia/Kolkata)
 */
export const dailyScholarshipsSync = onSchedule(
  {
    schedule: '0 4 * * *',
    timeZone: 'Asia/Kolkata',
    region: 'asia-south1',
  },
  async () => {
    await runGroundedDiscoverySync({
      categories: [
        'Government Scholarships',
        'Undergraduate Scholarships',
        'Postgraduate Scholarships',
        'Engineering Scholarships',
      ],
      initiatedBy: 'CLOUD_SCHEDULER_24H',
    });
  },
);

/**
 * Government Schemes Discovery: Every 24 hours (Asia/Kolkata)
 */
export const dailySchemesSync = onSchedule(
  {
    schedule: '0 3 * * *',
    timeZone: 'Asia/Kolkata',
    region: 'asia-south1',
  },
  async () => {
    await runGroundedDiscoverySync({
      categories: [
        'Central Government Schemes',
        'State Government Schemes',
        'Skill Development Programs',
        'Education Loan Schemes',
        'Agriculture Schemes',
        'Women Empowerment Schemes',
        'Financial Assistance Schemes',
        'Startup and Entrepreneurship Schemes',
      ],
      initiatedBy: 'CLOUD_SCHEDULER_24H',
    });
  },
);

/**
 * Internships Discovery: Every 24 hours (Asia/Kolkata)
 */
export const dailyInternshipsSync = onSchedule(
  {
    schedule: '30 4 * * *',
    timeZone: 'Asia/Kolkata',
    region: 'asia-south1',
  },
  async () => {
    await runGroundedDiscoverySync({
      categories: ['Government Internships'],
      initiatedBy: 'CLOUD_SCHEDULER_24H',
    });
  },
);
