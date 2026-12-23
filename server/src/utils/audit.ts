import { getFirestoreDb } from './firebaseAdmin';
import type { AdminLog } from '../../../shared/types';

/**
 * Writes sanitized admin audit records. Never logs passwords, API keys, or sensitive personal fields.
 */
export async function writeAdminAuditLog(entry: Omit<AdminLog, 'id' | 'timestamp'>): Promise<void> {
  const sanitizedFields = entry.changedFields.filter(
    (f) => !/(password|secret|key|token|aadhaar|bank)/i.test(f),
  );
  const record: Omit<AdminLog, 'id'> = {
    ...entry,
    changedFields: sanitizedFields,
    timestamp: new Date().toISOString(),
  };

  try {
    const db = getFirestoreDb();
    await db.collection('adminLogs').add(record);
  } catch {
    // Allow local standalone Express mode without Firestore credentials to stay non-blocking
    console.info('[AuditLog fallback]', JSON.stringify(record));
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
}
