import { Router } from 'express';
import {
  applicationUpsertSchema,
  feedbackSubmissionSchema,
  userProfileUpdateSchema,
} from '../../../shared/schemas';
import type { ApplicationRecord, UserProfile } from '../../../shared/types';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { getFirebaseAuth, getFirestoreDb } from '../utils/firebaseAdmin';
import { validateBody } from '../validators/validate';

export const usersRouter = Router();

export function computeProfileCompletion(profile: Partial<UserProfile>): number {
  const checks = [
    Boolean(profile.personal?.fullName),
    Boolean(profile.personal?.dateOfBirth || profile.personal?.age),
    Boolean(profile.personal?.state),
    Boolean(profile.personal?.residence),
    Boolean(profile.education?.highestQualification || profile.education?.currentCourse),
    profile.economicSocial?.annualFamilyIncome !== undefined,
    Boolean(profile.economicSocial?.socialCategory),
    (profile.interests?.length ?? 0) > 0,
    Boolean(profile.preferences?.preferredLanguage),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

usersRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getFirestoreDb();
    const doc = await db.collection('users').doc(req.user!.uid).get();
    if (!doc.exists) {
      res.status(404).json({ error: 'Profile not initialized.' });
      return;
    }
    res.json({ profile: doc.data() });
  } catch (err) {
    res.status(503).json({
      error: 'Firestore unavailable. Ensure Firebase Emulator or credentials are configured.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

usersRouter.put(
  '/me',
  requireAuth,
  validateBody(userProfileUpdateSchema),
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getFirestoreDb();
      const docRef = db.collection('users').doc(req.user!.uid);
      const existing = await docRef.get();
      const prev = existing.exists ? (existing.data() as Partial<UserProfile>) : {};
      const now = new Date().toISOString();

      const merged: Partial<UserProfile> = {
        ...prev,
        uid: req.user!.uid,
        email: req.user!.email ?? prev.email ?? '',
        emailVerified: req.user!.emailVerified,
        role: prev.role ?? req.user!.role ?? 'user',
        accountStatus: prev.accountStatus ?? 'active',
        onboardingCompleted: req.body.onboardingCompleted ?? prev.onboardingCompleted ?? false,
        personal: { ...(prev.personal ?? { fullName: '' }), ...(req.body.personal ?? {}) },
        education: { ...(prev.education ?? {}), ...(req.body.education ?? {}) },
        economicSocial: { ...(prev.economicSocial ?? {}), ...(req.body.economicSocial ?? {}) },
        interests: req.body.interests ?? prev.interests ?? [],
        preferences: {
          preferredStates: [],
          preferredJobLocations: [],
          preferredLanguage: 'en',
          emailNotifications: true,
          pushNotifications: false,
          deadlineReminders: true,
          reminderDaysBefore: [30, 15, 7, 3, 1],
          ...(prev.preferences ?? {}),
          ...(req.body.preferences ?? {}),
        },
        privacyConsent: {
          analyticsConsent: false,
          aiPersonalizationConsent: true,
          chatHistoryConsent: false,
          ...(prev.privacyConsent ?? {}),
          ...(req.body.privacyConsent ?? {}),
          updatedAt: now,
        },
        updatedAt: now,
        createdAt: prev.createdAt ?? now,
      };

      merged.profileCompletionPercentage = computeProfileCompletion(merged);
      await docRef.set(merged, { merge: true });

      res.json({ profile: merged });
    } catch (err) {
      res.status(503).json({
        error: 'Unable to persist profile update.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);

usersRouter.get('/me/applications', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getFirestoreDb();
    const snap = await db
      .collection('applications')
      .where('userId', '==', req.user!.uid)
      .orderBy('updatedAt', 'desc')
      .limit(100)
      .get();
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ items });
  } catch (err) {
    res.status(503).json({
      error: 'Unable to load applications.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

usersRouter.post(
  '/me/applications',
  requireAuth,
  validateBody(applicationUpsertSchema),
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getFirestoreDb();
      const docId = `${req.user!.uid}_${req.body.opportunityId}`;
      const docRef = db.collection('applications').doc(docId);
      const existing = await docRef.get();
      const now = new Date().toISOString();

      const prevTimeline = existing.exists
        ? ((existing.data() as ApplicationRecord).timeline ?? [])
        : [];
      const prevStatus = existing.exists ? (existing.data() as ApplicationRecord).status : null;

      const timeline =
        prevStatus === req.body.status
          ? prevTimeline
          : [...prevTimeline, { status: req.body.status, timestamp: now, note: req.body.notes }];

      const record: ApplicationRecord = {
        id: docId,
        userId: req.user!.uid,
        opportunityId: req.body.opportunityId,
        opportunityTitle: req.body.opportunityTitle,
        opportunityType: req.body.opportunityType,
        organization: req.body.organization,
        officialUrl: req.body.officialUrl,
        status: req.body.status,
        appliedDate: req.body.appliedDate,
        deadlineDate: req.body.deadlineDate,
        referenceNumber: req.body.referenceNumber,
        notes: req.body.notes,
        documentChecklist: req.body.documentChecklist ?? [],
        reminderDaysBefore: req.body.reminderDaysBefore ?? [15, 7, 3, 1],
        timeline,
        createdAt: existing.exists ? (existing.data() as ApplicationRecord).createdAt : now,
        updatedAt: now,
      };

      await docRef.set(record, { merge: true });
      res.json({ application: record });
    } catch (err) {
      res.status(503).json({
        error: 'Unable to save application record.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);

usersRouter.get('/me/export', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getFirestoreDb();
    const uid = req.user!.uid;
    const [userDoc, appsSnap, bookmarksSnap, notificationsSnap] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('applications').where('userId', '==', uid).get(),
      db.collection('bookmarks').where('userId', '==', uid).get(),
      db.collection('notifications').where('userId', '==', uid).get(),
    ]);

    res.json({
      exportedAt: new Date().toISOString(),
      profile: userDoc.exists ? userDoc.data() : null,
      applications: appsSnap.docs.map((d) => d.data()),
      bookmarks: bookmarksSnap.docs.map((d) => d.data()),
      notifications: notificationsSnap.docs.map((d) => d.data()),
    });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to export user data.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

usersRouter.delete('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getFirestoreDb();
    const auth = getFirebaseAuth();
    const uid = req.user!.uid;

    const batch = db.batch();
    for (const col of ['applications', 'bookmarks', 'notifications', 'reminders', 'chatSessions']) {
      const snap = await db.collection(col).where('userId', '==', uid).get();
      snap.forEach((doc) => batch.delete(doc.ref));
    }
    batch.delete(db.collection('users').doc(uid));
    batch.delete(db.collection('recommendations').doc(uid));
    await batch.commit();

    await auth.deleteUser(uid);
    res.json({ deleted: true });
  } catch (err) {
    res.status(503).json({
      error: 'Failed to delete user account.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});

usersRouter.post(
  '/feedback',
  optionalAuth,
  validateBody(feedbackSubmissionSchema),
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getFirestoreDb();
      const docRef = await db.collection('feedback').add({
        ...req.body,
        userId: req.user?.uid ?? null,
        status: 'open',
        createdAt: new Date().toISOString(),
      });
      res.status(201).json({ id: docRef.id, status: 'open' });
    } catch (err) {
      res.status(503).json({
        error: 'Failed to submit feedback.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);
