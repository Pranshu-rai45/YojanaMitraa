import admin from 'firebase-admin';

let initialized = false;

export function ensureFirebaseAdmin(): admin.app.App {
  if (!initialized && !admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || 'yojana-mitra-dev';
    admin.initializeApp({ projectId });
    initialized = true;
  }
  return admin.app();
}

export function getFirestoreDb(): admin.firestore.Firestore {
  ensureFirebaseAdmin();
  return admin.firestore();
}

export function getFirebaseAuth(): admin.auth.Auth {
  ensureFirebaseAdmin();
  return admin.auth();
}

export function getFirebaseMessaging(): admin.messaging.Messaging {
  ensureFirebaseAdmin();
  return admin.messaging();
}
