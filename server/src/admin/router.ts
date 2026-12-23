import { Router } from 'express';
import { OFFICIAL_DATA_SOURCES } from '../../../shared/fixtures/opportunities';
import { importRecordsRequestSchema, opportunityPayloadSchema } from '../../../shared/schemas';
import { DISCOVERY_CATEGORIES } from '../../../shared/schemas/discovery';
import type { OpportunityType, UserRole } from '../../../shared/types';
import { isExpiredIST } from '../../../shared/utils/dates';
import { GeminiDiscoveryError } from '../imports/geminiDiscoveryService';
import {
  runDraftIngestionJob,
  runExpiredOpportunityCheck,
  runGroundedDiscoverySync,
} from '../imports/ingestionService';
import { getSchedulerStatus, recordSyncRun } from '../imports/schedulerService';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth';
import { dispatchDeduplicatedNotification } from '../notifications/emailService';
import { slugify, writeAdminAuditLog } from '../utils/audit';
import { getFirebaseAuth, getFirestoreDb } from '../utils/firebaseAdmin';
import { collectionForType, fetchVerifiedOpportunities } from '../utils/opportunityRepository';
import { validateBody } from '../validators/validate';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin', 'super_admin'));

adminRouter.get('/metrics', async (_req, res) => {
  try {
    const db = getFirestoreDb();
    const [
      usersSnap,
      schemesSnap,
      scholarshipsSnap,
      jobsSnap,
      internshipsSnap,
      queueSnap,
      importsSnap,
      logsSnap,
    ] = await Promise.all([
      db.collection('users').get(),
      db.collection('schemes').get(),
      db.collection('scholarships').get(),
      db.collection('jobs').get(),
      db.collection('internships').get(),
      db.collection('verificationQueue').where('status', '==', 'pending').get(),
      db.collection('importJobs').orderBy('createdAt', 'desc').limit(10).get(),
      db.collection('adminLogs').orderBy('timestamp', 'desc').limit(15).get(),
    ]);

    const allOpps = [
      ...schemesSnap.docs.map((d) => d.data()),
      ...scholarshipsSnap.docs.map((d) => d.data()),
      ...jobsSnap.docs.map((d) => d.data()),
      ...internshipsSnap.docs.map((d) => d.data()),
    ];

    const expiredCount = allOpps.filter((o) => isExpiredIST(o.applicationDeadline)).length;

    res.json({
      totalUsers: usersSnap.size,
      totalSchemes: schemesSnap.size,
      totalScholarships: scholarshipsSnap.size,
      totalJobs: jobsSnap.size + internshipsSnap.size,
      pendingVerification: queueSnap.size,
      expiredOpportunities: expiredCount,
      recentImports: importsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      recentAdminLogs: logsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    });
  } catch (err) {
    res.status(503).json({
      error: 'Unable to query Firestore admin metrics.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.get('/ai-discovery/status', async (_req, res) => {
  const scheduler = getSchedulerStatus();
  let pendingVerification = 0;
  let recentLogs: Array<Record<string, unknown>> = [];

  try {
    const db = getFirestoreDb();
    const [queueSnap, logsSnap] = await Promise.all([
      db.collection('verificationQueue').where('status', '==', 'pending').get(),
      db.collection('importLogs').orderBy('createdAt', 'desc').limit(10).get(),
    ]);
    pendingVerification = queueSnap.size;
    recentLogs = logsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    // Firestore Admin credentials may not be configured locally
  }

  res.json({
    ...scheduler,
    pendingVerification,
    recentImportLogs: recentLogs,
  });
});

const SYNC_GROUP_CATEGORIES: Record<string, string[]> = {
  schemes: [
    'Central Government Schemes',
    'State Government Schemes',
    'Agriculture Schemes',
    'Women Empowerment Schemes',
    'Skill Development Programs',
    'Startup and Entrepreneurship Schemes',
    'Financial Assistance Schemes',
  ],
  scholarships: [
    'Government Scholarships',
    'Undergraduate Scholarships',
    'Postgraduate Scholarships',
    'Engineering Scholarships',
  ],
  jobs: ['Government Jobs', 'Employment Opportunities'],
  psu: ['PSU Jobs'],
  internships: ['Government Internships'],
  all: [...DISCOVERY_CATEGORIES],
};

adminRouter.post('/ai-discovery/sync', async (req: AuthenticatedRequest, res) => {
  const { scope = 'schemes', state, dryRun = false, bypassCache = false } = req.body as {
    scope?: string;
    state?: string;
    dryRun?: boolean;
    bypassCache?: boolean;
  };

  const categories = SYNC_GROUP_CATEGORIES[scope] ?? [scope];
  try {
    const summary = await runGroundedDiscoverySync({
      categories,
      state,
      dryRun,
      bypassCache,
      initiatedBy: req.user!.uid,
    });
    recordSyncRun(summary);

    if (!dryRun) {
      await writeAdminAuditLog({
        adminId: req.user!.uid,
        adminEmail: req.user!.email,
        action: `AI_DISCOVERY_SYNC_${scope.toUpperCase()}`,
        targetCollection: 'verificationQueue',
        recordId: scope,
        changedFields: ['newlyDiscovered', 'updatedRecords'],
        newSummary: {
          totalDiscovered: summary.totalDiscovered,
          newlyDiscovered: summary.newlyDiscovered,
          duplicatesSkipped: summary.duplicatesSkipped,
        },
      });
    }

    res.json({ summary });
  } catch (err) {
    if (err instanceof GeminiDiscoveryError) {
      res.status(err.code === 'QUOTA_EXCEEDED' ? 429 : 400).json({
        error: err.message,
        code: err.code,
        hint: err.actionableHint,
      });
      return;
    }
    res.status(500).json({
      error: 'AI discovery sync failed.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.post('/ai-discovery/check-expired', async (req: AuthenticatedRequest, res) => {
  try {
    const result = await runExpiredOpportunityCheck(req.user!.uid);
    await writeAdminAuditLog({
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: 'CHECK_EXPIRED_OPPORTUNITIES',
      targetCollection: 'opportunities',
      recordId: 'batch',
      changedFields: ['lifecycleStatus'],
      newSummary: result,
    });
    res.json(result);
  } catch (err) {
    res.status(503).json({
      error: 'Failed to check expired opportunities in Firestore.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.get('/users', async (req, res) => {
  try {
    const db = getFirestoreDb();
    const search = String(req.query.q ?? '').toLowerCase();
    const snap = await db.collection('users').limit(150).get();
    const users = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          email: data.email,
          fullName: data.personal?.fullName ?? '',
          state: data.personal?.state ?? '',
          role: data.role ?? 'user',
          accountStatus: data.accountStatus ?? 'active',
          createdAt: data.createdAt,
        };
      })
      .filter(
        (u) =>
          !search ||
          u.email.toLowerCase().includes(search) ||
          u.fullName.toLowerCase().includes(search),
      );
    res.json({ users });
  } catch (err) {
    res.status(503).json({
      error: 'Unable to list users.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.patch('/users/:uid/status', async (req: AuthenticatedRequest, res) => {
  const { accountStatus } = req.body as { accountStatus: 'active' | 'suspended' };
  if (accountStatus !== 'active' && accountStatus !== 'suspended') {
    res.status(400).json({ error: 'Invalid accountStatus' });
    return;
  }

  try {
    const db = getFirestoreDb();
    const auth = getFirebaseAuth();
    const targetUid = String(req.params.uid);
    await auth.updateUser(targetUid, { disabled: accountStatus === 'suspended' });
    await db.collection('users').doc(targetUid).update({
      accountStatus,
      updatedAt: new Date().toISOString(),
    });

    await writeAdminAuditLog({
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: `USER_${accountStatus.toUpperCase()}`,
      targetCollection: 'users',
      recordId: targetUid,
      changedFields: ['accountStatus'],
      newSummary: { accountStatus },
    });

    res.json({ uid: targetUid, accountStatus });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to update user status.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.patch(
  '/users/:uid/role',
  requireRole('super_admin'),
  async (req: AuthenticatedRequest, res) => {
    const { role } = req.body as { role: UserRole };
    if (role !== 'user' && role !== 'admin' && role !== 'super_admin') {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }

    try {
      const db = getFirestoreDb();
      const auth = getFirebaseAuth();
      const targetUid = String(req.params.uid);
      await auth.setCustomUserClaims(targetUid, {
        role,
        admin: role === 'admin' || role === 'super_admin',
        superAdmin: role === 'super_admin',
      });
      await db.collection('users').doc(targetUid).update({
        role,
        updatedAt: new Date().toISOString(),
      });

      await writeAdminAuditLog({
        adminId: req.user!.uid,
        adminEmail: req.user!.email,
        action: 'UPDATE_USER_ROLE',
        targetCollection: 'users',
        recordId: targetUid,
        changedFields: ['role'],
        newSummary: { role },
      });

      res.json({ uid: targetUid, role });
    } catch (err) {
      res.status(503).json({
        error: 'Failed to update role.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);

adminRouter.get('/opportunities', async (req, res) => {
  const type = req.query.type as OpportunityType | undefined;
  const result = await fetchVerifiedOpportunities({
    type,
    limit: 250,
    includeUnpublishedForAdmin: true,
  });
  res.json(result);
});

adminRouter.post(
  '/opportunities',
  validateBody(opportunityPayloadSchema),
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getFirestoreDb();
      const col = collectionForType(req.body.opportunityType);
      const now = new Date().toISOString();
      const docRef = db.collection(col).doc();
      const record = {
        ...req.body,
        id: docRef.id,
        slug: req.body.slug || slugify(req.body.title),
        verificationStatus: 'pending',
        publicationStatus: 'draft',
        lifecycleStatus: req.body.isOngoing ? 'ongoing' : 'active',
        lastVerifiedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      await docRef.set(record);

      await writeAdminAuditLog({
        adminId: req.user!.uid,
        adminEmail: req.user!.email,
        action: 'CREATE_OPPORTUNITY',
        targetCollection: col,
        recordId: docRef.id,
        changedFields: ['title', 'opportunityType'],
      });

      res.status(201).json({ item: record });
    } catch (err) {
      res.status(503).json({
        error: 'Failed to create opportunity.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);

adminRouter.patch('/opportunities/:type/:id/status', async (req: AuthenticatedRequest, res) => {
  const type = req.params.type as OpportunityType;
  const col = collectionForType(type);
  const { publicationStatus, verificationStatus, lifecycleStatus } = req.body as {
    publicationStatus?: string;
    verificationStatus?: string;
    lifecycleStatus?: string;
  };

  try {
    const db = getFirestoreDb();
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { updatedAt: now };
    const changedFields: string[] = [];

    if (publicationStatus) {
      patch.publicationStatus = publicationStatus;
      changedFields.push('publicationStatus');
    }
    if (verificationStatus) {
      patch.verificationStatus = verificationStatus;
      if (verificationStatus === 'verified') patch.lastVerifiedAt = now;
      changedFields.push('verificationStatus');
    }
    if (lifecycleStatus) {
      patch.lifecycleStatus = lifecycleStatus;
      changedFields.push('lifecycleStatus');
    }

    const recordId = String(req.params.id);
    await db.collection(col).doc(recordId).update(patch);

    await writeAdminAuditLog({
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: 'UPDATE_OPPORTUNITY_STATUS',
      targetCollection: col,
      recordId,
      changedFields,
      newSummary: patch,
    });

    res.json({ id: recordId, ...patch });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to update status.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.get('/data-sources', (_req, res) => {
  res.json({ sources: OFFICIAL_DATA_SOURCES });
});

adminRouter.post(
  '/imports',
  validateBody(importRecordsRequestSchema),
  async (req: AuthenticatedRequest, res) => {
    try {
      const job = await runDraftIngestionJob({
        ...req.body,
        initiatedBy: req.user!.uid,
      });

      await writeAdminAuditLog({
        adminId: req.user!.uid,
        adminEmail: req.user!.email,
        action: 'RUN_IMPORT_JOB',
        targetCollection: 'importJobs',
        recordId: job.id,
        changedFields: ['createdDrafts', 'duplicatesSkipped'],
        newSummary: {
          createdDrafts: job.createdDrafts,
          duplicatesSkipped: job.duplicatesSkipped,
        },
      });

      res.status(201).json({ job });
    } catch (err) {
      res.status(503).json({
        error: 'Failed to run import job.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);

adminRouter.get('/verification-queue', async (_req, res) => {
  try {
    const db = getFirestoreDb();
    const snap = await db
      .collection('verificationQueue')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get();
    res.json({ items: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to load verification queue.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.patch('/verification-queue/:id', async (req: AuthenticatedRequest, res) => {
  const queueId = String(req.params.id);
  const { proposedData } = req.body as { proposedData: Record<string, unknown> };
  if (!proposedData || typeof proposedData !== 'object') {
    res.status(400).json({ error: 'proposedData object is required.' });
    return;
  }

  try {
    const db = getFirestoreDb();
    const queueRef = db.collection('verificationQueue').doc(queueId);
    const snap = await queueRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'Queue item not found.' });
      return;
    }

    const existingProposed = snap.data()?.proposedData ?? {};
    const merged = { ...existingProposed, ...proposedData, updatedAt: new Date().toISOString() };
    await queueRef.update({ proposedData: merged });

    await writeAdminAuditLog({
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: 'EDIT_VERIFICATION_DRAFT',
      targetCollection: 'verificationQueue',
      recordId: queueId,
      changedFields: Object.keys(proposedData),
    });

    res.json({ id: queueId, proposedData: merged });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to edit verification item.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.post('/verification-queue/:id/decision', async (req: AuthenticatedRequest, res) => {
  const { decision, reviewerNotes } = req.body as {
    decision: 'approved' | 'rejected' | 'needs_correction';
    reviewerNotes?: string;
  };
  if (!['approved', 'rejected', 'needs_correction'].includes(decision)) {
    res.status(400).json({ error: 'Invalid decision.' });
    return;
  }

  try {
    const db = getFirestoreDb();
    const queueId = String(req.params.id);
    const queueRef = db.collection('verificationQueue').doc(queueId);
    const snap = await queueRef.get();
    if (!snap.exists) {
      res.status(404).json({ error: 'Queue item not found.' });
      return;
    }

    const item = snap.data()!;
    const now = new Date().toISOString();

    if (decision === 'approved') {
      const col = collectionForType(item.targetType);
      const targetRef = item.existingOpportunityId
        ? db.collection(col).doc(item.existingOpportunityId)
        : db.collection(col).doc();

      await targetRef.set(
        {
          ...item.proposedData,
          id: targetRef.id,
          verificationStatus: 'verified',
          publicationStatus: 'published',
          lastVerifiedAt: now,
          updatedAt: now,
        },
        { merge: true },
      );
    }

    await queueRef.update({
      status: decision,
      reviewerNotes: reviewerNotes ?? '',
      reviewedBy: req.user!.uid,
      reviewedAt: now,
    });

    await writeAdminAuditLog({
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: `VERIFICATION_${decision.toUpperCase()}`,
      targetCollection: 'verificationQueue',
      recordId: queueId,
      changedFields: ['status'],
      newSummary: { decision },
    });

    res.json({ id: queueId, decision });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to process verification decision.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.post('/notifications/broadcast', async (req: AuthenticatedRequest, res) => {
  const { title, body, targetState, opportunityId, opportunityType } = req.body as {
    title: string;
    body: string;
    targetState?: string;
    opportunityId?: string;
    opportunityType?: OpportunityType;
  };
  if (!title || !body) {
    res.status(400).json({ error: 'Title and body are required.' });
    return;
  }

  try {
    const db = getFirestoreDb();
    const usersSnap = await db.collection('users').where('accountStatus', '==', 'active').limit(500).get();
    let delivered = 0;

    for (const doc of usersSnap.docs) {
      const u = doc.data();
      if (targetState && u.personal?.state?.toLowerCase() !== targetState.toLowerCase()) {
        continue;
      }
      const resDispatch = await dispatchDeduplicatedNotification({
        userId: doc.id,
        userEmail: u.email,
        emailOptIn: Boolean(u.preferences?.emailNotifications),
        pushOptIn: Boolean(u.preferences?.pushNotifications),
        type: 'admin_broadcast',
        title,
        body,
        dedupeKey: `broadcast_${title}_${new Date().toISOString().slice(0, 10)}`,
        opportunityId,
        opportunityType,
      });
      if (resDispatch.created) delivered += 1;
    }

    await writeAdminAuditLog({
      adminId: req.user!.uid,
      adminEmail: req.user!.email,
      action: 'SEND_NOTIFICATION_BROADCAST',
      targetCollection: 'notifications',
      recordId: opportunityId || 'broadcast',
      changedFields: ['title', 'targetState'],
      newSummary: { delivered },
    });

    res.json({ delivered });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to dispatch notifications.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.get('/activity-logs', async (_req, res) => {
  try {
    const db = getFirestoreDb();
    const snap = await db.collection('adminLogs').orderBy('timestamp', 'desc').limit(100).get();
    res.json({ logs: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to fetch activity logs.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

adminRouter.get('/feedback', async (_req, res) => {
  try {
    const db = getFirestoreDb();
    const snap = await db.collection('feedback').orderBy('createdAt', 'desc').limit(100).get();
    res.json({ items: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to fetch feedback.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});
