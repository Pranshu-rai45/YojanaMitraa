const AUTHORITATIVE_DOMAIN_SUFFIXES = [
  '.gov.in',
  '.nic.in',
  '.ac.in',
  '.edu.in',
  '.res.in',
];

const AUTHORITATIVE_EXACT_OR_PSU_HOSTS = [
  'myscheme.gov.in',
  'india.gov.in',
  'data.gov.in',
  'scholarships.gov.in',
  'scholarship.up.gov.in',
  'ssc.gov.in',
  'upsc.gov.in',
  'uppsc.up.nic.in',
  'ncs.gov.in',
  'aicte-india.org',
  'ugc.ac.in',
  'rbi.org.in',
  'ibps.in',
  'sbi.co.in',
  'bhel.in',
  'ongcindia.com',
  'ntpc.co.in',
  'bel-india.in',
  'gailonline.com',
  'iocl.com',
  'powergrid.in',
  'coalindia.in',
  'sail.co.in',
  'npcil.co.in',
  'hal-india.co.in',
];

const UNTRUSTED_BLOG_PATTERNS = [
  'sarkariresult',
  'freejobalert',
  'testbook',
  'adda247',
  'jagranjosh',
  'shiksha.com',
  'collegedunia',
  'careers360',
  'freshersnow',
  'blogspot.',
  'wordpress.',
  'medium.com',
  'youtube.com',
  'facebook.com',
  'instagram.com',
  'quora.com',
  'telegram',
];

export function extractHostname(urlString?: string): string | null {
  if (!urlString) return null;
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function isUntrustedThirdPartyBlog(urlString?: string): boolean {
  const host = extractHostname(urlString);
  if (!host) return true;
  return UNTRUSTED_BLOG_PATTERNS.some((pattern) => host.includes(pattern));
}

export function isOfficialIndianDomain(urlString?: string): boolean {
  const host = extractHostname(urlString);
  if (!host) return false;
  if (isUntrustedThirdPartyBlog(urlString)) return false;

  if (AUTHORITATIVE_DOMAIN_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    return true;
  }

  return AUTHORITATIVE_EXACT_OR_PSU_HOSTS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`),
  );
}

/**
 * Verifies that an extracted URL is an official Indian government/PSU domain
 * and prefers URLs corroborated by Google Search Grounding chunks.
 */
export function selectVerifiedOfficialUrl(
  candidateUrls: Array<string | undefined>,
  groundingUris: string[],
): string | null {
  const validCandidates = candidateUrls
    .map((u) => (u ?? '').trim())
    .filter((u) => isOfficialIndianDomain(u));

  // Prefer candidates directly seen in Google Search Grounding metadata
  const groundedMatch = validCandidates.find((c) =>
    groundingUris.some((g) => {
      const cHost = extractHostname(c);
      const gHost = extractHostname(g);
      return cHost && gHost && (c === g || cHost === gHost);
    }),
  );
  if (groundedMatch) return groundedMatch;

  if (validCandidates.length > 0) return validCandidates[0];

  // Fallback to official domain inside grounding metadata
  const groundedOfficial = groundingUris.find((g) => isOfficialIndianDomain(g));
  return groundedOfficial ?? null;
}
