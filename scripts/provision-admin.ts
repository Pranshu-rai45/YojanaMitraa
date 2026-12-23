/**
 * Secure First-Admin / Super-Admin Provisioning Script
 *
 * Usage:
 *   1. Ensure the target user has already registered via Firebase Authentication
 *      and verified their email address (or is running in local Firebase Auth Emulator).
 *   2. Set GOOGLE_APPLICATION_CREDENTIALS (or FIREBASE_AUTH_EMULATOR_HOST + FIRESTORE_EMULATOR_HOST).
 *   3. Run:
 *      npx tsx scripts/provision-admin.ts --email admin@example.com --role super_admin
 *
 * Never hardcode passwords or default admin credentials in source files.
 */

import admin from 'firebase-admin';

function parseArgs(): { email?: string; uid?: string; role: 'admin' | 'super_admin' } {
  const args = process.argv.slice(2);
  let email: string | undefined;
  let uid: string | undefined;
  let role: 'admin' | 'super_admin' = 'admin';

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--email' && args[i + 1]) {
      email = args[i + 1].trim();
      i += 1;
    } else if (args[i] === '--uid' && args[i + 1]) {
      uid = args[i + 1].trim();
      i += 1;
    } else if (args[i] === '--role' && args[i + 1]) {
      const val = args[i + 1].trim();
      if (val === 'admin' || val === 'super_admin') {
        role = val;
      } else {
        throw new Error(`Invalid role "${val}". Allowed: admin | super_admin`);
      }
      i += 1;
    }
  }

  if (!email && !uid) {
    throw new Error('Provide --email <user@example.com> or --uid <firebaseUid>');
  }

  return { email, uid, role };
}

async function main() {
  const { email, uid, role } = parseArgs();

  if (!admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || 'yojana-mitra-dev';
    admin.initializeApp({ projectId });
  }

  const auth = admin.auth();
  const db = admin.firestore();

  const userRecord = uid ? await auth.getUser(uid) : await auth.getUserByEmail(email!);

  if (!userRecord.emailVerified && !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error(
      `Refusing to grant "${role}" to ${userRecord.email}: email is not verified. Verify email and enable MFA first.`,
    );
  }

  const existingClaims = userRecord.customClaims ?? {};
  await auth.setCustomUserClaims(userRecord.uid, {
    ...existingClaims,
    role,
    admin: true,
    superAdmin: role === 'super_admin',
  });

  const now = new Date().toISOString();
  await db
    .collection('users')
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        email: userRecord.email ?? '',
        role,
        accountStatus: 'active',
        updatedAt: now,
      },
      { merge: true },
    );

  await db.collection('adminLogs').add({
    adminId: 'SYSTEM_PROVISION_SCRIPT',
    action: 'PROVISION_PRIVILEGED_ROLE',
    targetCollection: 'users',
    recordId: userRecord.uid,
    changedFields: ['role', 'customClaims'],
    newSummary: { role },
    timestamp: now,
  });

  console.log(`Successfully granted role "${role}" to ${userRecord.email} (UID: ${userRecord.uid}).`);
  console.log('The user must sign out and sign back in (or refresh their ID token) for custom claims to take effect.');
  console.log('Reminder: Enforce TOTP/SMS MFA in Firebase Console for production admin accounts.');
}

main().catch((err) => {
  console.error('Admin provisioning failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
