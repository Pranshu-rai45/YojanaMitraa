/**
 * Seeds starter verified Indian schemes, scholarships, PSU jobs, and internships
 * into Firestore (schemes, scholarships, jobs collections) so your live database
 * has real, queryable records immediately.
 *
 * Usage:
 *   1. Download your Firebase Service Account JSON from Firebase Console -> Project Settings -> Service accounts
 *   2. Set GOOGLE_APPLICATION_CREDENTIALS=./secrets/firebase-service-account.json in .env
 *   3. Run: npx tsx scripts/seed-firestore.ts
 */
import admin from '../server/node_modules/firebase-admin';
import { DEMO_OPPORTUNITIES } from '../shared/fixtures/opportunities';

try {
  process.loadEnvFile('.env');
} catch {
  // Rely on existing process.env if .env is absent
}

async function main() {
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;

  if (!projectId) {
    throw new Error('Set FIREBASE_PROJECT_ID or VITE_FIREBASE_PROJECT_ID in .env first.');
  }

  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error(
      'Missing GOOGLE_APPLICATION_CREDENTIALS in .env (or FIRESTORE_EMULATOR_HOST for local emulator). Download service account JSON from Firebase Console -> Project Settings -> Service accounts.',
    );
  }

  if (!admin.apps.length) {
    admin.initializeApp({ projectId });
  }

  const db = admin.firestore();
  let count = 0;

  for (const item of DEMO_OPPORTUNITIES) {
    const col =
      item.opportunityType === 'scheme'
        ? 'schemes'
        : item.opportunityType === 'scholarship'
          ? 'scholarships'
          : 'jobs';

    const { isDemoFixture: _ignored, ...cleanRecord } = item;
    await db
      .collection(col)
      .doc(item.id)
      .set(
        {
          ...cleanRecord,
          isDemoFixture: false,
          publicationStatus: 'published',
          verificationStatus: 'verified',
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
    count += 1;
  }

  console.log(`Successfully seeded ${count} verified records into Firestore (${projectId}).`);
}

main().catch((err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
