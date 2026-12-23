import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import type { Opportunity } from '@shared/types';
import { firestoreDb } from '@/config/firebase';
import { apiRequest } from './apiClient';

export async function fetchCatalogOpportunities(): Promise<{
  items: Opportunity[];
  dataSource: 'api' | 'firestore' | 'demo_fixtures';
}> {
  let firestoreError: string | null = null;

  // 1. Query live Firestore when Firebase is configured
  if (firestoreDb) {
    try {
      const results: Opportunity[] = [];
      for (const colName of ['schemes', 'scholarships', 'jobs', 'internships']) {
        const q = query(
          collection(firestoreDb, colName),
          where('publicationStatus', '==', 'published'),
          where('verificationStatus', '==', 'verified'),
          limit(100),
        );
        const snap = await getDocs(q);
        snap.forEach((doc) => {
          results.push({ id: doc.id, ...doc.data() } as Opportunity);
        });
      }
      if (results.length > 0) {
        return { items: results, dataSource: 'firestore' };
      }
    } catch (err) {
      firestoreError = err instanceof Error ? err.message : 'Firestore read failed';
    }
  }

  // 2. Query backend API (/api/opportunities)
  try {
    const res = await apiRequest<{ items: Opportunity[]; dataSource: string }>(
      '/opportunities?limit=200',
    );
    return {
      items: res.items ?? [],
      dataSource: res.dataSource === 'demo_fixtures' ? 'demo_fixtures' : 'api',
    };
  } catch (apiErr) {
    const apiMsg = apiErr instanceof Error ? apiErr.message : 'Backend API unreachable';
    if (firestoreError) {
      throw new Error(
        `Unable to load opportunities. Firestore error: ${firestoreError}. Backend API error: ${apiMsg}`,
      );
    }
    if (!firestoreDb) {
      throw new Error(
        `Backend API server is unreachable (${apiMsg}) and Firebase client is not configured.`,
      );
    }
    throw new Error(
      `Backend API unreachable (${apiMsg}) and Firestore currently returned 0 published records.`,
    );
  }
}
