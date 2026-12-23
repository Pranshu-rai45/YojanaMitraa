import { getToken as getAppCheckToken } from 'firebase/app-check';
import { API_BASE_URL } from '@/constants';
import { firebaseAppCheck, firebaseAuth } from '@/config/firebase';

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (firebaseAuth?.currentUser) {
    const token = await firebaseAuth.currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (firebaseAppCheck) {
    try {
      const appCheckRes = await getAppCheckToken(firebaseAppCheck, false);
      if (appCheckRes?.token) {
        headers.set('X-Firebase-AppCheck', appCheckRes.token);
      }
    } catch {
      // Non-fatal if App Check token cannot be fetched locally
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = payload?.hint ? `${payload.error} ${payload.hint}` : payload?.error;
    throw new Error(msg || `Request failed with status ${response.status}`);
  }

  return payload as T;
}
