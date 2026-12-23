import {
  EmailAuthProvider,
  GoogleAuthProvider,
  PhoneAuthProvider,
  RecaptchaVerifier,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  ApplicationRecord,
  BookmarkRecord,
  NotificationItem,
  OpportunityType,
  UserProfile,
} from '@shared/types';
import { firebaseAuth, firestoreDb } from '@/config/firebase';
import { apiRequest } from './apiClient';

function requireFirebaseClient() {
  if (!firebaseAuth || !firestoreDb) {
    throw new Error(
      'Firebase is not configured. Add VITE_FIREBASE_* values in .env or enable VITE_USE_FIREBASE_EMULATORS=true.',
    );
  }
  return { auth: firebaseAuth, db: firestoreDb };
}

export function buildEmptyUserProfile(uid: string, email: string, fullName: string): UserProfile {
  const now = new Date().toISOString();
  return {
    uid,
    email,
    role: 'user', // Public registration always creates a normal user
    accountStatus: 'active',
    emailVerified: false,
    onboardingCompleted: false,
    privacyConsent: {
      analyticsConsent: false,
      aiPersonalizationConsent: true,
      chatHistoryConsent: false,
      updatedAt: now,
    },
    personal: {
      fullName,
    },
    education: {},
    economicSocial: {},
    interests: [],
    preferences: {
      preferredStates: [],
      preferredJobLocations: [],
      preferredLanguage: 'en',
      emailNotifications: true,
      pushNotifications: false,
      deadlineReminders: true,
      reminderDaysBefore: [30, 15, 7, 3, 1],
    },
    profileCompletionPercentage: 15,
    createdAt: now,
    updatedAt: now,
  };
}

export async function registerWithEmail(email: string, password: string, fullName: string) {
  const { auth, db } = requireFirebaseClient();
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: fullName });
  await sendEmailVerification(cred.user).catch(() => undefined);

  const profile = buildEmptyUserProfile(cred.user.uid, email, fullName);
  await setDoc(doc(db, 'users', cred.user.uid), profile, { merge: true });
  return { user: cred.user, profile };
}

export async function loginWithEmail(email: string, password: string) {
  const { auth } = requireFirebaseClient();
  return signInWithEmailAndPassword(auth, email, password);
}

export async function loginWithGoogle() {
  const { auth, db } = requireFirebaseClient();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  const userRef = doc(db, 'users', cred.user.uid);
  const existing = await getDoc(userRef);
  if (!existing.exists()) {
    const profile = buildEmptyUserProfile(
      cred.user.uid,
      cred.user.email || '',
      cred.user.displayName || 'Citizen User',
    );
    profile.emailVerified = cred.user.emailVerified;
    await setDoc(userRef, profile, { merge: true });
  }
  return cred;
}

export function normalizeIndianPhone(input: string): string {
  const cleaned = input.replace(/[\s-()]/g, '');
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
  if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^91\d{10}$/.test(cleaned)) return `+${cleaned}`;
  throw new Error('Enter a valid 10-digit Indian mobile number or E.164 format (e.g. +919876543210).');
}

export function createPhoneRecaptchaVerifier(containerId: string): RecaptchaVerifier {
  const { auth } = requireFirebaseClient();
  return new RecaptchaVerifier(auth, containerId, {
    size: 'normal',
  });
}

export async function sendPhoneOtp(
  phoneInput: string,
  verifier: RecaptchaVerifier,
): Promise<ConfirmationResult> {
  const { auth } = requireFirebaseClient();
  const formatted = normalizeIndianPhone(phoneInput);
  return signInWithPhoneNumber(auth, formatted, verifier);
}

export async function verifyPhoneOtp(confirmation: ConfirmationResult, otpCode: string) {
  const { db } = requireFirebaseClient();
  const cred = await confirmation.confirm(otpCode.trim());
  const userRef = doc(db, 'users', cred.user.uid);
  const existing = await getDoc(userRef);
  if (!existing.exists()) {
    const profile = buildEmptyUserProfile(
      cred.user.uid,
      cred.user.email || '',
      cred.user.displayName || cred.user.phoneNumber || 'Citizen User',
    );
    await setDoc(userRef, { ...profile, phoneNumber: cred.user.phoneNumber ?? '' }, { merge: true });
  }
  return cred;
}

export async function logoutUser() {
  if (!firebaseAuth) return;
  await signOut(firebaseAuth);
}

export async function sendForgotPasswordEmail(email: string) {
  const { auth } = requireFirebaseClient();
  await sendPasswordResetEmail(auth, email);
}

export async function completePasswordReset(oobCode: string, newPassword: string) {
  const { auth } = requireFirebaseClient();
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function resendVerificationEmail() {
  const { auth } = requireFirebaseClient();
  if (auth.currentUser) {
    await sendEmailVerification(auth.currentUser);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!firestoreDb) return null;
  const snap = await getDoc(doc(firestoreDb, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function saveUserProfile(profilePatch: Record<string, unknown>): Promise<UserProfile> {
  try {
    const res = await apiRequest<{ profile: UserProfile }>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(profilePatch),
    });
    return res.profile;
  } catch {
    // Fallback to direct Firestore write when API server isn't running alongside Firebase
    const { auth, db } = requireFirebaseClient();
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not signed in');
    const existing = await fetchUserProfile(uid);
    const now = new Date().toISOString();
    const merged = {
      ...(existing ?? buildEmptyUserProfile(uid, auth.currentUser?.email || '', '')),
      ...profilePatch,
      personal: { ...(existing?.personal ?? { fullName: '' }), ...((profilePatch.personal as object) ?? {}) },
      education: { ...(existing?.education ?? {}), ...((profilePatch.education as object) ?? {}) },
      economicSocial: { ...(existing?.economicSocial ?? {}), ...((profilePatch.economicSocial as object) ?? {}) },
      preferences: { ...(existing?.preferences ?? {}), ...((profilePatch.preferences as object) ?? {}) },
      updatedAt: now,
    } as UserProfile;

    const checks = [
      Boolean(merged.personal?.fullName),
      Boolean(merged.personal?.dateOfBirth || merged.personal?.age),
      Boolean(merged.personal?.state),
      Boolean(merged.personal?.residence),
      Boolean(merged.education?.highestQualification || merged.education?.currentCourse),
      merged.economicSocial?.annualFamilyIncome !== undefined,
      Boolean(merged.economicSocial?.socialCategory),
      (merged.interests?.length ?? 0) > 0,
      Boolean(merged.preferences?.preferredLanguage),
    ];
    merged.profileCompletionPercentage = Math.round((checks.filter(Boolean).length / checks.length) * 100);

    await setDoc(doc(db, 'users', uid), merged, { merge: true });
    return merged;
  }
}

export async function fetchUserBookmarks(uid: string): Promise<BookmarkRecord[]> {
  if (!firestoreDb) return [];
  const q = query(collection(firestoreDb, 'bookmarks'), where('userId', '==', uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BookmarkRecord);
}

export async function toggleUserBookmark(
  uid: string,
  opportunityId: string,
  opportunityType: OpportunityType,
  currentlyBookmarked: boolean,
): Promise<boolean> {
  const { db } = requireFirebaseClient();
  const docId = `${uid}_${opportunityId}`;
  const ref = doc(db, 'bookmarks', docId);
  if (currentlyBookmarked) {
    await deleteDoc(ref);
    return false;
  }
  await setDoc(ref, {
    id: docId,
    userId: uid,
    opportunityId,
    opportunityType,
    createdAt: new Date().toISOString(),
  });
  return true;
}

export async function fetchUserApplications(uid: string): Promise<ApplicationRecord[]> {
  if (!firestoreDb) return [];
  const q = query(
    collection(firestoreDb, 'applications'),
    where('userId', '==', uid),
    orderBy('updatedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ApplicationRecord);
}

export async function upsertUserApplication(
  uid: string,
  payload: Omit<ApplicationRecord, 'id' | 'userId' | 'timeline' | 'createdAt' | 'updatedAt'> & {
    prevTimeline?: ApplicationRecord['timeline'];
    prevStatus?: string;
    prevCreatedAt?: string;
  },
): Promise<ApplicationRecord> {
  const { db } = requireFirebaseClient();
  const docId = `${uid}_${payload.opportunityId}`;
  const now = new Date().toISOString();
  const prevTimeline = payload.prevTimeline ?? [];
  const timeline =
    payload.prevStatus === payload.status
      ? prevTimeline
      : [...prevTimeline, { status: payload.status, timestamp: now, note: payload.notes }];

  const record: ApplicationRecord = {
    id: docId,
    userId: uid,
    opportunityId: payload.opportunityId,
    opportunityTitle: payload.opportunityTitle,
    opportunityType: payload.opportunityType,
    organization: payload.organization,
    officialUrl: payload.officialUrl,
    status: payload.status,
    appliedDate: payload.appliedDate,
    deadlineDate: payload.deadlineDate,
    referenceNumber: payload.referenceNumber,
    notes: payload.notes,
    documentChecklist: payload.documentChecklist,
    reminderDaysBefore: payload.reminderDaysBefore,
    timeline,
    createdAt: payload.prevCreatedAt ?? now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'applications', docId), record, { merge: true });
  return record;
}

export async function fetchUserNotifications(uid: string): Promise<NotificationItem[]> {
  if (!firestoreDb) return [];
  const q = query(
    collection(firestoreDb, 'notifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as NotificationItem);
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  if (!firestoreDb) return;
  await updateDoc(doc(firestoreDb, 'notifications', notificationId), { read: true });
}

export async function reauthenticateAndDeleteAccount(password?: string): Promise<void> {
  const { auth } = requireFirebaseClient();
  const user = auth.currentUser;
  if (!user) throw new Error('No authenticated user');

  const isPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  const isPhoneOnly = user.providerData.every((p) => p.providerId === PhoneAuthProvider.PROVIDER_ID);

  if (isPasswordProvider) {
    if (!password) throw new Error('Password is required to reauthenticate before deleting account.');
    const cred = EmailAuthProvider.credential(user.email || '', password);
    await reauthenticateWithCredential(user, cred);
  } else if (!isPhoneOnly) {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  }

  try {
    await apiRequest('/users/me', { method: 'DELETE' });
  } catch {
    if (firestoreDb) {
      await deleteDoc(doc(firestoreDb, 'users', user.uid)).catch(() => undefined);
    }
    await deleteUser(user);
  }
}
