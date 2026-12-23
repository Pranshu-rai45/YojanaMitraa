import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== 'your_firebase_web_api_key' &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'your-project-id',
);

const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY || '';

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let appCheckInstance: AppCheck | null = null;
let emulatorsConnected = false;

if (isFirebaseConfigured || useEmulators) {
  const effectiveConfig = isFirebaseConfigured
    ? firebaseConfig
    : {
        apiKey: 'demo-emulator-api-key',
        authDomain: 'localhost',
        projectId: 'yojana-mitra-dev',
        storageBucket: 'yojana-mitra-dev.appspot.com',
        messagingSenderId: '000000000000',
        appId: '1:000000000000:web:emulator',
      };

  app = initializeApp(effectiveConfig);
  authInstance = getAuth(app);
  dbInstance = getFirestore(app);
  storageInstance = getStorage(app);

  if (
    typeof window !== 'undefined' &&
    !useEmulators &&
    appCheckSiteKey &&
    appCheckSiteKey !== 'your_recaptcha_v3_site_key'
  ) {
    try {
      appCheckInstance = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(appCheckSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch {
      // Ignore duplicate App Check init during HMR
    }
  }

  if (useEmulators && !emulatorsConnected && typeof window !== 'undefined') {
    try {
      connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(dbInstance, '127.0.0.1', 8080);
      connectStorageEmulator(storageInstance, '127.0.0.1', 9199);
      emulatorsConnected = true;
    } catch {
      // Already connected during HMR
    }
  }
}

export const firebaseApp = app;
export const firebaseAuth = authInstance;
export const firestoreDb = dbInstance;
export const firebaseStorage = storageInstance;
export const firebaseAppCheck = appCheckInstance;

export async function initAnalyticsWithConsent(hasConsent: boolean): Promise<Analytics | null> {
  if (!hasConsent || !app || !isFirebaseConfigured || !firebaseConfig.measurementId) {
    return null;
  }
  const supported = await isAnalyticsSupported();
  if (!supported) return null;
  return getAnalytics(app);
}
