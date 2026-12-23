import { GoogleGenAI } from '@google/genai';
import {
  discoveredOpportunitySchema,
  type DiscoveredOpportunity,
  type DiscoveryCategory,
} from '../../../shared/schemas/discovery';
import { getTodayIST } from '../../../shared/utils/dates';
import { isOfficialIndianDomain, selectVerifiedOfficialUrl } from './sourcePolicy';

export type DiscoveryErrorCode =
  | 'MISSING_API_KEY'
  | 'INVALID_API_KEY'
  | 'UNSUPPORTED_MODEL'
  | 'SEARCH_GROUNDING_UNAVAILABLE'
  | 'QUOTA_EXCEEDED'
  | 'INVALID_JSON'
  | 'NETWORK_ERROR';

export class GeminiDiscoveryError extends Error {
  code: DiscoveryErrorCode;
  actionableHint: string;

  constructor(code: DiscoveryErrorCode, message: string, actionableHint: string) {
    super(message);
    this.code = code;
    this.actionableHint = actionableHint;
  }
}

export interface GroundingCitation {
  title: string;
  uri: string;
  isOfficial: boolean;
}

export interface DiscoverySearchResult {
  category: string;
  state: string;
  model: string;
  cached: boolean;
  discoveredAt: string;
  records: DiscoveredOpportunity[];
  rejectedNonOfficialCount: number;
  groundingCitations: GroundingCitation[];
  webSearchQueries: string[];
  searchEntryPointHtml?: string;
  usage: {
    dailyCallsUsed: number;
    dailyBudget: number;
    callsRemaining: number;
  };
}

// In-memory cache + daily budget tracker (avoids unnecessary Gemini API calls)
const CACHE_TTL_MS = Number(process.env.GEMINI_DISCOVERY_CACHE_TTL_MS || 30 * 60 * 1000);
const discoveryCache = new Map<string, { expiresAt: number; result: DiscoverySearchResult }>();

let budgetDateIST = getTodayIST();
let dailyCallsUsed = 0;

function getDailyBudget(): number {
  return Math.max(5, Number(process.env.GEMINI_DISCOVERY_DAILY_BUDGET || 40));
}

function checkAndConsumeBudget(callsNeeded = 2): {
  dailyCallsUsed: number;
  dailyBudget: number;
  callsRemaining: number;
} {
  const today = getTodayIST();
  if (today !== budgetDateIST) {
    budgetDateIST = today;
    dailyCallsUsed = 0;
  }
  const limit = getDailyBudget();
  if (dailyCallsUsed + callsNeeded > limit) {
    throw new GeminiDiscoveryError(
      'QUOTA_EXCEEDED',
      `Daily Gemini discovery budget reached (${dailyCallsUsed}/${limit} calls today IST).`,
      'Wait until tomorrow IST, use cached results, or raise GEMINI_DISCOVERY_DAILY_BUDGET in .env.',
    );
  }
  dailyCallsUsed += callsNeeded;
  return {
    dailyCallsUsed,
    dailyBudget: limit,
    callsRemaining: Math.max(0, limit - dailyCallsUsed),
  };
}

export function getGeminiUsageSnapshot() {
  const today = getTodayIST();
  if (today !== budgetDateIST) {
    budgetDateIST = today;
    dailyCallsUsed = 0;
  }
  const limit = getDailyBudget();
  return {
    dailyCallsUsed,
    dailyBudget: limit,
    callsRemaining: Math.max(0, limit - dailyCallsUsed),
    cacheEntries: discoveryCache.size,
  };
}

function createGenAiClient(): { ai: GoogleGenAI; model: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_google_gemini_api_key') {
    throw new GeminiDiscoveryError(
      'MISSING_API_KEY',
      'GEMINI_API_KEY is not configured on the backend server.',
      'Set GEMINI_API_KEY in your root .env or server/.env file and restart the backend.',
    );
  }
  const rawModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const model =
    rawModel === 'gemini-2.0-flash' || rawModel === 'gemini-2.5-flash'
      ? 'gemini-3.5-flash-lite'
      : rawModel;
  return { ai: new GoogleGenAI({ apiKey }), model };
}

function mapGeminiError(err: unknown): GeminiDiscoveryError {
  if (err instanceof GeminiDiscoveryError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('401')) {
    return new GeminiDiscoveryError(
      'INVALID_API_KEY',
      'Gemini API rejected GEMINI_API_KEY as invalid.',
      'Verify your GEMINI_API_KEY in Google AI Studio and update .env.',
    );
  }
  if (lower.includes('not found') || lower.includes('unsupported') || lower.includes('404')) {
    return new GeminiDiscoveryError(
      'UNSUPPORTED_MODEL',
      `Configured GEMINI_MODEL ("${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'}") is unavailable or does not support this operation.`,
      'Set GEMINI_MODEL=gemini-3.5-flash-lite (or gemini-3.5-flash) in .env.',
    );
  }
  if (lower.includes('google_search') || lower.includes('grounding') || lower.includes('search tool')) {
    return new GeminiDiscoveryError(
      'SEARCH_GROUNDING_UNAVAILABLE',
      `Google Search Grounding failed for the configured model: ${msg}`,
      'Ensure GEMINI_MODEL supports googleSearch (e.g. gemini-2.0-flash or gemini-2.5-flash) and your API key has Search Grounding enabled.',
    );
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return new GeminiDiscoveryError(
      'QUOTA_EXCEEDED',
      'Gemini API rate limit or quota exceeded.',
      'Wait 60 seconds and retry, or reduce sync frequency.',
    );
  }
  return new GeminiDiscoveryError(
    'NETWORK_ERROR',
    `Gemini request failed: ${msg}`,
    'Check internet connectivity, firewall/proxy settings, and Gemini API status.',
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient =
        msg.includes('429') || msg.includes('503') || msg.includes('timeout') || msg.includes('econnreset');
      if (!isTransient || attempt === maxAttempts) break;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1200));
    }
  }
  throw mapGeminiError(lastError);
}

function inferOpportunityType(category: string): 'scheme' | 'scholarship' | 'job' | 'internship' {
  const c = category.toLowerCase();
  if (c.includes('scholarship')) return 'scholarship';
  if (c.includes('internship')) return 'internship';
  if (c.includes('job') || c.includes('psu') || c.includes('recruitment')) return 'job';
  return 'scheme';
}

/**
 * Two-step Gemini Google Search Grounding + Structured JSON Extraction.
 * Step 1 uses googleSearch tool against official Indian govt domains.
 * Step 2 extracts strict Zod-validated JSON strictly from Step 1's grounded output.
 */
export async function discoverOpportunitiesWithGrounding(params: {
  category: DiscoveryCategory | string;
  state?: string;
  maxResults?: number;
  bypassCache?: boolean;
}): Promise<DiscoverySearchResult> {
  const stateLabel = params.state?.trim() || 'All India';
  const maxResults = Math.min(8, Math.max(1, params.maxResults ?? 5));
  const cacheKey = `${params.category.toLowerCase()}::${stateLabel.toLowerCase()}::${maxResults}`;

  if (!params.bypassCache) {
    const cached = discoveryCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.result, cached: true, usage: getGeminiUsageSnapshot() };
    }
  }

  const { ai, model } = createGenAiClient();
  const usage = checkAndConsumeBudget(2);
  const todayIST = getTodayIST();
  const expectedType = inferOpportunityType(params.category);

  // STEP 1: Grounded Search using Google Search tool
  const searchPrompt = `Find up to ${maxResults} currently active or ongoing Indian "${params.category}" opportunities for ${stateLabel} as of ${todayIST}.
REQUIREMENTS:
1. Prioritize ONLY official Indian government, ministry, state portal, AICTE, NSP, SSC, UPSC, NCS, or PSU domains (e.g. myscheme.gov.in, india.gov.in, scholarships.gov.in, scholarship.up.gov.in, ssc.gov.in, upsc.gov.in, uppsc.up.nic.in, ncs.gov.in, aicte-india.org, .gov.in, .nic.in, official PSU career portals).
2. Ignore unofficial blogs such as sarkariresult, freejobalert, testbook, adda247, etc.
3. For each opportunity include: exact official title, issuing ministry/organization, official website/application URL, official notification URL if any, eligibility criteria (age, income, qualification, branch, final-year rules if job/internship), benefits/salary/scholarship amount, required documents, start date, and last date (or state clearly if ongoing with no fixed deadline).
4. Do NOT guess or invent dates, amounts, vacancies, or URLs.`;

  let searchResponse;
  try {
    searchResponse = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: searchPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.1,
        },
      }),
    );
  } catch (err) {
    throw mapGeminiError(err);
  }

  const groundedText = searchResponse.text?.trim() || '';
  const groundingMeta = searchResponse.candidates?.[0]?.groundingMetadata;
  const rawChunks = groundingMeta?.groundingChunks ?? [];
  const webSearchQueries = groundingMeta?.webSearchQueries ?? [];
  const searchEntryPointHtml = groundingMeta?.searchEntryPoint?.renderedContent;

  const groundingCitations: GroundingCitation[] = rawChunks
    .filter((c) => c.web?.uri)
    .map((c) => ({
      title: c.web?.title || c.web?.uri || 'Official Source',
      uri: c.web?.uri || '',
      isOfficial: isOfficialIndianDomain(c.web?.uri),
    }));

  const officialGroundingUris = groundingCitations
    .filter((c) => c.isOfficial)
    .map((c) => c.uri);

  if (!groundedText) {
    return {
      category: params.category,
      state: stateLabel,
      model,
      cached: false,
      discoveredAt: new Date().toISOString(),
      records: [],
      rejectedNonOfficialCount: 0,
      groundingCitations,
      webSearchQueries,
      searchEntryPointHtml,
      usage,
    };
  }

  // STEP 2: Structured JSON extraction WITHOUT search tool (works across all Gemini models)
  const extractionPrompt = `Extract verified government opportunities ONLY from the <GROUNDED_NOTES> and <GROUNDING_CITATIONS> below into a strict JSON object: { "opportunities": [...] }.

RULES:
1. Never invent missing information. Use null for missing numbers/dates and "unknown" for unknown enums.
2. Each item MUST have exact keys:
{
  "title": string,
  "description": string,
  "type": "${expectedType}",
  "category": "${params.category}",
  "organization": string,
  "governmentLevel": "central" | "state" | "psu" | "unknown",
  "state": string,
  "eligibility": string[],
  "minimumAge": number | null,
  "maximumAge": number | null,
  "incomeLimit": number | null,
  "qualification": string[],
  "eligibleBranches": string[],
  "finalYearEligibility": "allowed" | "not_allowed" | "conditional" | "unknown",
  "degreeProofRequirement": string,
  "benefits": string[],
  "scholarshipAmount": string | number | null,
  "salary": string,
  "vacancies": number | string | null,
  "requiredDocuments": string[],
  "applicationProcess": string[],
  "startDate": "YYYY-MM-DD" | null,
  "lastDate": "YYYY-MM-DD" | null,
  "officialWebsite": string,
  "applicationLink": string,
  "notificationLink": string,
  "sourceUrl": string,
  "notificationId": string,
  "verificationStatus": "pending",
  "lastUpdated": "${new Date().toISOString()}"
}
3. Use ONLY official URLs present in <GROUNDED_NOTES> or <GROUNDING_CITATIONS>. Never output third-party blog links.
4. For finalYearEligibility: ONLY set "allowed" or "conditional" if explicitly stated; otherwise use "unknown" or "not_allowed".

<GROUNDING_CITATIONS>
${JSON.stringify(groundingCitations, null, 2)}
</GROUNDING_CITATIONS>

<GROUNDED_NOTES>
${groundedText}
</GROUNDED_NOTES>`;

  let extractionResponse;
  try {
    extractionResponse = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: extractionPrompt,
        config: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    );
  } catch (err) {
    throw mapGeminiError(err);
  }

  let parsedRaw: { opportunities?: unknown[] };
  try {
    const rawJson = extractionResponse.text?.trim() || '{}';
    parsedRaw = JSON.parse(rawJson) as { opportunities?: unknown[] };
  } catch {
    throw new GeminiDiscoveryError(
      'INVALID_JSON',
      'Gemini returned malformed JSON during structured extraction.',
      'Retry the discovery request or set GEMINI_MODEL=gemini-2.5-flash.',
    );
  }

  const candidateArray = Array.isArray(parsedRaw.opportunities) ? parsedRaw.opportunities : [];
  const validRecords: DiscoveredOpportunity[] = [];
  let rejectedNonOfficialCount = 0;

  for (const rawItem of candidateArray) {
    const parsed = discoveredOpportunitySchema.safeParse(rawItem);
    if (!parsed.success) continue;

    const verifiedOfficialUrl = selectVerifiedOfficialUrl(
      [
        parsed.data.applicationLink,
        parsed.data.officialWebsite,
        parsed.data.notificationLink,
        parsed.data.sourceUrl,
      ],
      officialGroundingUris,
    );

    if (!verifiedOfficialUrl) {
      rejectedNonOfficialCount += 1;
      continue;
    }

    validRecords.push({
      ...parsed.data,
      officialWebsite: isOfficialIndianDomain(parsed.data.officialWebsite)
        ? parsed.data.officialWebsite
        : verifiedOfficialUrl,
      applicationLink: isOfficialIndianDomain(parsed.data.applicationLink)
        ? parsed.data.applicationLink
        : verifiedOfficialUrl,
      sourceUrl: isOfficialIndianDomain(parsed.data.sourceUrl)
        ? parsed.data.sourceUrl
        : verifiedOfficialUrl,
      verificationStatus: 'pending',
      lastUpdated: new Date().toISOString(),
    });
  }

  const finalResult: DiscoverySearchResult = {
    category: params.category,
    state: stateLabel,
    model,
    cached: false,
    discoveredAt: new Date().toISOString(),
    records: validRecords,
    rejectedNonOfficialCount,
    groundingCitations,
    webSearchQueries,
    searchEntryPointHtml,
    usage,
  };

  discoveryCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    result: finalResult,
  });

  return finalResult;
}

/**
 * Connectivity & Google Search Grounding diagnostic used by `npm run test:gemini`.
 */
export async function testGeminiAndGrounding(): Promise<{
  ok: boolean;
  model: string;
  basicReply: string;
  groundingSupported: boolean;
  groundingError?: string;
  groundingChunksCount: number;
  sampleOfficialCitations: GroundingCitation[];
}> {
  const { ai, model } = createGenAiClient();

  const basicRes = await withRetry(() =>
    ai.models.generateContent({
      model,
      contents: 'Reply with exactly: YOJANA_MITRA_GEMINI_OK',
      config: { temperature: 0 },
    }),
  );

  try {
    const groundingRes = await withRetry(
      () =>
        ai.models.generateContent({
          model,
          contents:
            'Find the official Government of India portal URL for PM-KISAN Samman Nidhi and National Scholarship Portal.',
          config: {
            tools: [{ googleSearch: {} }],
            temperature: 0,
          },
        }),
      1,
    );

    const chunks = groundingRes.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const citations: GroundingCitation[] = chunks
      .filter((c) => c.web?.uri)
      .map((c) => ({
        title: c.web?.title || 'Source',
        uri: c.web?.uri || '',
        isOfficial: isOfficialIndianDomain(c.web?.uri),
      }));

    return {
      ok: true,
      model,
      basicReply: (basicRes.text ?? '').trim(),
      groundingSupported:
        citations.length > 0 || Boolean(groundingRes.candidates?.[0]?.groundingMetadata),
      groundingChunksCount: citations.length,
      sampleOfficialCitations: citations.filter((c) => c.isOfficial).slice(0, 5),
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return {
      ok: true,
      model,
      basicReply: (basicRes.text ?? '').trim(),
      groundingSupported: false,
      groundingError: `${mapped.code}: ${mapped.message} (${mapped.actionableHint})`,
      groundingChunksCount: 0,
      sampleOfficialCitations: [],
    };
  }
}
