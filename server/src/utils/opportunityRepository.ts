import { DEMO_OPPORTUNITIES } from '../../../shared/fixtures/opportunities';
import type { Opportunity, OpportunityType } from '../../../shared/types';
import { getFirestoreDb } from './firebaseAdmin';

const COLLECTION_MAP: Record<OpportunityType, string> = {
  scheme: 'schemes',
  scholarship: 'scholarships',
  job: 'jobs',
  internship: 'internships',
};

export function collectionForType(type: OpportunityType): string {
  return COLLECTION_MAP[type] || 'schemes';
}

export interface ListOpportunitiesResult {
  items: Opportunity[];
  dataSource: 'firestore' | 'demo_fixtures';
}

export class FirestoreUnavailableError extends Error {
  hint: string;
  constructor(message: string, hint: string) {
    super(message);
    this.hint = hint;
  }
}

function decodeFirestoreValue(val: Record<string, unknown>): unknown {
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return val.booleanValue;
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    const arr = (val.arrayValue as { values?: Array<Record<string, unknown>> }).values ?? [];
    return arr.map(decodeFirestoreValue);
  }
  if ('mapValue' in val) {
    const fields = (val.mapValue as { fields?: Record<string, Record<string, unknown>> }).fields ?? {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

async function fetchPublicViaFirestoreRest(
  collections: string[],
  limitCount: number,
): Promise<{ items: Opportunity[]; error?: FirestoreUnavailableError }> {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (!projectId || projectId === 'your-project-id' || !apiKey || apiKey === 'your_firebase_web_api_key') {
    return {
      items: [],
      error: new FirestoreUnavailableError(
        'Firebase project ID or API key is not configured.',
        'Set VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY in .env (or GOOGLE_APPLICATION_CREDENTIALS for Admin SDK).',
      ),
    };
  }

  try {
    const items: Opportunity[] = [];
    for (const colName of collections) {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${encodeURIComponent(colName)}?pageSize=${limitCount}&key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => ({}))) as {
          error?: { message?: string; status?: string };
        };
        const statusText = errPayload?.error?.status || `HTTP_${res.status}`;
        const msg = errPayload?.error?.message || res.statusText;
        return {
          items: [],
          error: new FirestoreUnavailableError(
            `Firestore ${statusText}: ${msg}`,
            'In Firebase Console, create/enable Cloud Firestore Database, deploy firestore.rules, and ensure your API key allows Cloud Firestore API (or set ENABLE_DEMO_FIXTURES=true in .env for local testing).',
          ),
        };
      }
      const data = (await res.json()) as {
        documents?: Array<{ name: string; fields?: Record<string, Record<string, unknown>> }>;
      };
      for (const doc of data.documents ?? []) {
        const parsed: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(doc.fields ?? {})) {
          parsed[k] = decodeFirestoreValue(v);
        }
        const id = doc.name.split('/').pop() || '';
        if (
          parsed.publicationStatus === 'published' &&
          parsed.verificationStatus === 'verified'
        ) {
          items.push({ id, ...parsed } as Opportunity);
        }
      }
    }
    return { items };
  } catch (err) {
    return {
      items: [],
      error: new FirestoreUnavailableError(
        `Firestore network error: ${err instanceof Error ? err.message : String(err)}`,
        'Check internet connectivity or start Firebase Emulators.',
      ),
    };
  }
}

export async function fetchVerifiedOpportunities(options?: {
  type?: OpportunityType;
  limit?: number;
  includeUnpublishedForAdmin?: boolean;
}): Promise<ListOpportunitiesResult> {
  const limit = Math.min(options?.limit ?? 100, 300);
  const typesToQuery: OpportunityType[] = options?.type
    ? [options.type]
    : ['scheme', 'scholarship', 'job', 'internship'];
  const uniqueCollections = Array.from(new Set(typesToQuery.map(collectionForType)));

  let adminError: FirestoreUnavailableError | undefined;

  // 1. Try Firebase Admin SDK
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIRESTORE_EMULATOR_HOST || process.env.K_SERVICE) {
    try {
      const db = getFirestoreDb();
      const results: Opportunity[] = [];

      for (const colName of uniqueCollections) {
        let query: FirebaseFirestore.Query = db.collection(colName);
        if (!options?.includeUnpublishedForAdmin) {
          query = query
            .where('publicationStatus', '==', 'published')
            .where('verificationStatus', '==', 'verified');
        }
        const snap = await query.limit(limit).get();
        snap.forEach((doc) => {
          results.push({ id: doc.id, ...doc.data() } as Opportunity);
        });
      }

      const filtered = options?.type
        ? results.filter((r) => r.opportunityType === options.type)
        : results;

      return { items: filtered.slice(0, limit), dataSource: 'firestore' };
    } catch (err) {
      adminError = new FirestoreUnavailableError(
        `Firestore Admin SDK error: ${err instanceof Error ? err.message : String(err)}`,
        'Verify GOOGLE_APPLICATION_CREDENTIALS points to a valid Service Account JSON file.',
      );
    }
  }

  // 2. Public Firestore REST read
  if (!options?.includeUnpublishedForAdmin) {
    const restResult = await fetchPublicViaFirestoreRest(uniqueCollections, limit);
    if (!restResult.error) {
      const filtered = options?.type
        ? restResult.items.filter((r) => r.opportunityType === options.type)
        : restResult.items;
      return { items: filtered.slice(0, limit), dataSource: 'firestore' };
    }
    adminError = restResult.error;
  }

  if (process.env.ENABLE_DEMO_FIXTURES === 'true') {
    const fallback = options?.type
      ? DEMO_OPPORTUNITIES.filter((o) => o.opportunityType === options.type)
      : DEMO_OPPORTUNITIES;
    return {
      items: fallback.slice(0, limit),
      dataSource: 'demo_fixtures',
    };
  }

  if (adminError) {
    throw adminError;
  }

  return { items: [], dataSource: 'firestore' };
}

export async function findOpportunityBySlugOrId(slugOrId: string): Promise<Opportunity | null> {
  const collections = ['schemes', 'scholarships', 'jobs', 'internships'];
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIRESTORE_EMULATOR_HOST || process.env.K_SERVICE) {
    try {
      const db = getFirestoreDb();
      for (const col of collections) {
        const byId = await db.collection(col).doc(slugOrId).get();
        if (byId.exists) {
          return { id: byId.id, ...byId.data() } as Opportunity;
        }
        const bySlug = await db.collection(col).where('slug', '==', slugOrId).limit(1).get();
        if (!bySlug.empty) {
          const doc = bySlug.docs[0];
          return { id: doc.id, ...doc.data() } as Opportunity;
        }
      }
    } catch {
      // Fallback below
    }
  }

  const restResult = await fetchPublicViaFirestoreRest(collections, 200);
  if (!restResult.error) {
    const match = restResult.items.find((o) => o.id === slugOrId || o.slug === slugOrId);
    if (match) return match;
  }

  if (process.env.ENABLE_DEMO_FIXTURES === 'true') {
    return DEMO_OPPORTUNITIES.find((o) => o.id === slugOrId || o.slug === slugOrId) ?? null;
  }
  return null;
}
