import {
  toCanonicalOpportunityDraft,
  type DiscoveredOpportunity,
  type DiscoveryCategory,
} from '../../../shared/schemas/discovery';
import type {
  ImportJob,
  Opportunity,
  OpportunityType,
  VerificationQueueItem,
} from '../../../shared/types';
import { isExpiredIST } from '../../../shared/utils/dates';
import { slugify } from '../utils/audit';
import { getFirestoreDb } from '../utils/firebaseAdmin';
import { collectionForType } from '../utils/opportunityRepository';
import {
  discoverOpportunitiesWithGrounding,
  type DiscoverySearchResult,
} from './geminiDiscoveryService';

/**
 * Pure normalization & duplicate-detection helper (testable without Firestore).
 */
export function normalizeImportedRecord(
  raw: Record<string, unknown>,
  defaults: { targetType: OpportunityType; sourceUrl: string; sourceOrganization: string },
): { valid: boolean; record?: Partial<Opportunity>; errors: string[] } {
  const errors: string[] = [];
  const title = String(raw.title ?? raw.schemeName ?? raw.name ?? '').trim();
  const organization = String(raw.organization ?? raw.ministry ?? defaults.sourceOrganization ?? '').trim();
  const officialUrl = String(raw.officialUrl ?? raw.applicationUrl ?? defaults.sourceUrl ?? '').trim();
  const description = String(raw.description ?? '').trim();

  if (title.length < 3) errors.push('Missing or too short title');
  if (!organization) errors.push('Missing organization');
  if (!/^https?:\/\//i.test(officialUrl)) errors.push('Invalid officialUrl (must start with http/https)');

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const now = new Date().toISOString();
  const rawStates = raw.applicableStates;
  const applicableStates = Array.isArray(rawStates)
    ? rawStates.map(String)
    : typeof rawStates === 'string' && rawStates.trim()
      ? rawStates.split(/[;,]/).map((s) => s.trim())
      : ['All India'];

  const rawTags = raw.tags;
  const tags = Array.isArray(rawTags)
    ? rawTags.map(String)
    : typeof rawTags === 'string' && rawTags.trim()
      ? rawTags.split(/[;,]/).map((s) => s.trim())
      : [];

  const eligibilityRules =
    typeof raw.eligibilityRules === 'object' && raw.eligibilityRules !== null
      ? (raw.eligibilityRules as Opportunity['eligibilityRules'])
      : {
          minAge: raw.minAge !== undefined && raw.minAge !== '' ? Number(raw.minAge) : undefined,
          maxAge: raw.maxAge !== undefined && raw.maxAge !== '' ? Number(raw.maxAge) : undefined,
          maxAnnualIncome:
            raw.maxAnnualIncome !== undefined && raw.maxAnnualIncome !== ''
              ? Number(raw.maxAnnualIncome)
              : undefined,
          allowedStates: applicableStates,
        };

  const normalized: Partial<Opportunity> = {
    title,
    slug: String(raw.slug ?? slugify(title)),
    description: description || `Imported ${defaults.targetType} record from ${defaults.sourceOrganization}.`,
    opportunityType: defaults.targetType,
    governmentLevel:
      raw.governmentLevel === 'state' || raw.governmentLevel === 'psu' ? raw.governmentLevel : 'central',
    organization,
    category: String(raw.category ?? 'General Welfare'),
    applicableStates,
    benefits: Array.isArray(raw.benefits)
      ? raw.benefits.map(String)
      : raw.benefits
        ? [String(raw.benefits)]
        : ['Refer to official portal for benefit details'],
    requiredDocuments: Array.isArray(raw.requiredDocuments) ? raw.requiredDocuments.map(String) : [],
    applicationMode:
      raw.applicationMode === 'offline' || raw.applicationMode === 'both' ? raw.applicationMode : 'online',
    applicationProcedure: Array.isArray(raw.applicationProcedure) ? raw.applicationProcedure.map(String) : [],
    eligibilitySummary: Array.isArray(raw.eligibilitySummary) ? raw.eligibilitySummary.map(String) : [],
    eligibilityRules,
    officialUrl,
    sourceUrl: String(raw.sourceUrl ?? defaults.sourceUrl),
    sourceOrganization: defaults.sourceOrganization,
    originalNotificationRef: raw.originalNotificationRef ? String(raw.originalNotificationRef) : undefined,
    applicationDeadline: raw.applicationDeadline ? String(raw.applicationDeadline) : undefined,
    isOngoing: !raw.applicationDeadline,
    lifecycleStatus: raw.applicationDeadline ? 'active' : 'ongoing',
    verificationStatus: 'pending',
    publicationStatus: 'draft',
    retrievedAt: now,
    lastVerifiedAt: now,
    tags,
    isDemoFixture: false,
    createdAt: now,
    updatedAt: now,
  };

  return { valid: true, record: normalized, errors: [] };
}

function normKey(value?: string): string {
  return (value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Prevents duplicates using notification IDs, normalized titles, organization, and source URLs.
 */
export function detectDuplicateOpportunity(
  candidate: Partial<Opportunity>,
  existingList: Array<Partial<Opportunity>>,
): { isDuplicate: boolean; matchedId?: string; score: number; changedFields: string[] } {
  const candSlug = (candidate.slug ?? '').toLowerCase();
  const candTitle = normKey(candidate.title);
  const candOrg = normKey(candidate.organization);
  const candNotif = normKey(candidate.originalNotificationRef);
  const candSource = (candidate.sourceUrl ?? '').trim().toLowerCase();

  for (const existing of existingList) {
    const exSlug = (existing.slug ?? '').toLowerCase();
    const exTitle = normKey(existing.title);
    const exOrg = normKey(existing.organization);
    const exNotif = normKey(existing.originalNotificationRef);
    const exSource = (existing.sourceUrl ?? '').trim().toLowerCase();

    const notifMatch = Boolean(candNotif && exNotif && candNotif === exNotif);
    const slugMatch = Boolean(candSlug && exSlug && candSlug === exSlug);
    const titleMatch = Boolean(candTitle && exTitle && candTitle === exTitle);
    const titleAndOrgMatch = Boolean(titleMatch && (!candOrg || !exOrg || candOrg === exOrg));
    const sourceAndTitleMatch = Boolean(candSource && exSource && candSource === exSource && titleMatch);

    if (notifMatch || slugMatch || titleAndOrgMatch || sourceAndTitleMatch) {
      const mergedCandidate = mergePreservingVerifiedFields(existing, candidate);
      const changedFields = computeChangedFields(existing, mergedCandidate);
      return {
        isDuplicate: changedFields.length === 0,
        matchedId: existing.id,
        score: notifMatch ? 1 : slugMatch ? 0.98 : 0.95,
        changedFields,
      };
    }
  }

  return { isDuplicate: false, score: 0, changedFields: Object.keys(candidate) };
}

/**
 * Preserves previous verified data whenever a newly fetched record contains incomplete or empty fields.
 */
export function mergePreservingVerifiedFields(
  previous: Partial<Opportunity>,
  incoming: Partial<Opportunity>,
): Partial<Opportunity> {
  return {
    ...previous,
    ...incoming,
    title: incoming.title || previous.title,
    description:
      incoming.description && incoming.description.length >= 20
        ? incoming.description
        : previous.description,
    benefits:
      incoming.benefits && incoming.benefits.length > 0 ? incoming.benefits : previous.benefits,
    requiredDocuments:
      incoming.requiredDocuments && incoming.requiredDocuments.length > 0
        ? incoming.requiredDocuments
        : previous.requiredDocuments,
    applicationProcedure:
      incoming.applicationProcedure && incoming.applicationProcedure.length > 0
        ? incoming.applicationProcedure
        : previous.applicationProcedure,
    eligibilitySummary:
      incoming.eligibilitySummary && incoming.eligibilitySummary.length > 0
        ? incoming.eligibilitySummary
        : previous.eligibilitySummary,
    officialNotificationUrl: incoming.officialNotificationUrl || previous.officialNotificationUrl,
    applicationDeadline: incoming.applicationDeadline ?? previous.applicationDeadline,
    eligibilityRules: {
      ...(previous.eligibilityRules ?? {}),
      ...(incoming.eligibilityRules ?? {}),
    },
  };
}

export function computeChangedFields(
  previous: Partial<Opportunity>,
  next: Partial<Opportunity>,
): string[] {
  const keysToCompare: Array<keyof Opportunity> = [
    'title',
    'description',
    'organization',
    'category',
    'officialUrl',
    'applicationDeadline',
    'applicableStates',
    'benefits',
    'eligibilityRules',
  ];

  const changed: string[] = [];
  for (const key of keysToCompare) {
    if (JSON.stringify(previous[key] ?? null) !== JSON.stringify(next[key] ?? null)) {
      changed.push(key);
    }
  }
  return changed;
}

export async function runDraftIngestionJob(params: {
  sourceName: string;
  sourceUrl: string;
  targetType: OpportunityType;
  method: ImportJob['method'];
  records: Array<Record<string, unknown>>;
  initiatedBy: string;
}): Promise<ImportJob> {
  const db = getFirestoreDb();
  const col = collectionForType(params.targetType);
  const existingSnap = await db.collection(col).limit(400).get();
  const existingDocs = existingSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Partial<Opportunity>);

  const now = new Date().toISOString();
  let createdDrafts = 0;
  let duplicatesSkipped = 0;
  const errors: string[] = [];

  const jobRef = db.collection('importJobs').doc();

  for (let i = 0; i < params.records.length; i += 1) {
    const norm = normalizeImportedRecord(params.records[i], {
      targetType: params.targetType,
      sourceUrl: params.sourceUrl,
      sourceOrganization: params.sourceName,
    });

    if (!norm.valid || !norm.record) {
      errors.push(`Row ${i + 1}: ${norm.errors.join(', ')}`);
      continue;
    }

    const dup = detectDuplicateOpportunity(norm.record, existingDocs);
    if (dup.isDuplicate) {
      duplicatesSkipped += 1;
      continue;
    }

    const existingMatch = dup.matchedId
      ? existingDocs.find((d) => d.id === dup.matchedId)
      : undefined;

    const proposed = existingMatch
      ? {
          ...mergePreservingVerifiedFields(existingMatch, norm.record),
          verificationStatus: 'pending' as const,
          publicationStatus: existingMatch.publicationStatus ?? ('draft' as const),
        }
      : norm.record;

    const queueItem: Omit<VerificationQueueItem, 'id'> = {
      importJobId: jobRef.id,
      targetType: params.targetType,
      existingOpportunityId: dup.matchedId,
      proposedData: proposed,
      previousData: existingMatch,
      changedFields: dup.changedFields,
      duplicateScore: dup.score,
      sourceUrl: norm.record.sourceUrl || params.sourceUrl,
      sourceOrganization: params.sourceName,
      status: 'pending',
      createdAt: now,
    };

    await db.collection('verificationQueue').add(queueItem);
    createdDrafts += 1;
  }

  const job: ImportJob = {
    id: jobRef.id,
    sourceName: params.sourceName,
    method: params.method,
    targetType: params.targetType,
    status: errors.length > 0 && createdDrafts === 0 ? 'failed' : 'completed',
    totalRecords: params.records.length,
    createdDrafts,
    duplicatesSkipped,
    errors,
    initiatedBy: params.initiatedBy,
    createdAt: now,
    completedAt: new Date().toISOString(),
  };

  await jobRef.set(job);
  return job;
}

export interface GroundedSyncSummary {
  dryRun: boolean;
  categoriesSynced: string[];
  totalDiscovered: number;
  newlyDiscovered: number;
  updatedRecords: number;
  duplicatesSkipped: number;
  rejectedNonOfficialCount: number;
  failedCategories: Array<{ category: string; error: string }>;
  previewRecords: DiscoveredOpportunity[];
  groundingCitationsCount: number;
  syncedAt: string;
}

/**
 * Discovers active Indian government opportunities via Gemini Google Search Grounding,
 * validates against Zod + official-source rules, deduplicates against Firestore,
 * and stages new/updated records into `verificationQueue` + logs into `importLogs`.
 */
export async function runGroundedDiscoverySync(params: {
  categories: Array<DiscoveryCategory | string>;
  state?: string;
  dryRun?: boolean;
  initiatedBy?: string;
  maxResultsPerCategory?: number;
  bypassCache?: boolean;
}): Promise<GroundedSyncSummary> {
  const dryRun = Boolean(params.dryRun);
  const now = new Date().toISOString();

  let totalDiscovered = 0;
  let newlyDiscovered = 0;
  let updatedRecords = 0;
  let duplicatesSkipped = 0;
  let rejectedNonOfficialCount = 0;
  let groundingCitationsCount = 0;
  const failedCategories: Array<{ category: string; error: string }> = [];
  const previewRecords: DiscoveredOpportunity[] = [];
  const categoriesSynced: string[] = [];

  const existingByCollection = new Map<string, Array<Partial<Opportunity>>>();
  let db: FirebaseFirestore.Firestore | null = null;
  if (
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.FIRESTORE_EMULATOR_HOST ||
    process.env.K_SERVICE
  ) {
    try {
      db = getFirestoreDb();
    } catch {
      db = null;
    }
  }

  for (const category of params.categories) {
    let searchResult: DiscoverySearchResult;
    try {
      searchResult = await discoverOpportunitiesWithGrounding({
        category,
        state: params.state,
        maxResults: params.maxResultsPerCategory ?? 4,
        bypassCache: params.bypassCache,
      });
    } catch (err) {
      failedCategories.push({
        category,
        error: err instanceof Error ? err.message : 'Discovery failed',
      });
      continue;
    }

    categoriesSynced.push(category);
    totalDiscovered += searchResult.records.length;
    rejectedNonOfficialCount += searchResult.rejectedNonOfficialCount;
    groundingCitationsCount += searchResult.groundingCitations.length;
    previewRecords.push(...searchResult.records);

    for (const discovered of searchResult.records) {
      const canonical = toCanonicalOpportunityDraft(discovered, searchResult.groundingCitations);
      const col = collectionForType(discovered.type);

      let existingDocs = existingByCollection.get(col);
      if (!existingDocs && db) {
        const snap = await db.collection(col).limit(400).get();
        existingDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Partial<Opportunity>);
        existingByCollection.set(col, existingDocs);
      }

      const dup = detectDuplicateOpportunity(canonical, existingDocs ?? []);
      if (dup.isDuplicate) {
        duplicatesSkipped += 1;
        continue;
      }

      const existingMatch = dup.matchedId
        ? existingDocs?.find((d) => d.id === dup.matchedId)
        : undefined;

      if (existingMatch) {
        updatedRecords += 1;
      } else {
        newlyDiscovered += 1;
      }

      if (!dryRun && db) {
        const proposed = existingMatch
          ? {
              ...mergePreservingVerifiedFields(existingMatch, canonical),
              verificationStatus: 'pending' as const,
            }
          : canonical;

        await db.collection('verificationQueue').add({
          targetType: discovered.type,
          existingOpportunityId: dup.matchedId ?? null,
          proposedData: proposed,
          previousData: existingMatch ?? null,
          changedFields: dup.changedFields,
          duplicateScore: dup.score,
          sourceUrl: discovered.sourceUrl,
          sourceOrganization: discovered.organization,
          groundingCitations: searchResult.groundingCitations.slice(0, 5),
          status: 'pending',
          createdAt: now,
        });
      }
    }
  }

  const summary: GroundedSyncSummary = {
    dryRun,
    categoriesSynced,
    totalDiscovered,
    newlyDiscovered,
    updatedRecords,
    duplicatesSkipped,
    rejectedNonOfficialCount,
    failedCategories,
    previewRecords,
    groundingCitationsCount,
    syncedAt: now,
  };

  if (!dryRun && db) {
    await db.collection('importLogs').add({
      ...summary,
      previewRecords: undefined,
      initiatedBy: params.initiatedBy ?? 'SYSTEM',
      createdAt: now,
    });
  }

  return summary;
}

/**
 * Marks published opportunities with passed IST deadlines as expired,
 * WITHOUT expiring ongoing schemes (isOngoing === true or no deadline).
 */
export async function runExpiredOpportunityCheck(initiatedBy = 'SYSTEM'): Promise<{
  checked: number;
  markedExpired: number;
  skippedOngoing: number;
  checkedAt: string;
}> {
  const db = getFirestoreDb();
  const collections = ['schemes', 'scholarships', 'jobs', 'internships'];
  const now = new Date().toISOString();
  let checked = 0;
  let markedExpired = 0;
  let skippedOngoing = 0;

  for (const col of collections) {
    const snap = await db.collection(col).where('publicationStatus', '==', 'published').get();
    for (const doc of snap.docs) {
      checked += 1;
      const data = doc.data();
      if (data.isOngoing || !data.applicationDeadline) {
        skippedOngoing += 1;
        continue;
      }
      if (data.lifecycleStatus !== 'expired' && isExpiredIST(data.applicationDeadline)) {
        await doc.ref.update({ lifecycleStatus: 'expired', updatedAt: now });
        markedExpired += 1;
      }
    }
  }

  await db.collection('importLogs').add({
    action: 'EXPIRED_CHECK',
    checked,
    markedExpired,
    skippedOngoing,
    initiatedBy,
    createdAt: now,
  });

  return { checked, markedExpired, skippedOngoing, checkedAt: now };
}
