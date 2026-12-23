import { DISCOVERY_CATEGORIES } from '../shared/schemas/discovery';
import {
  runExpiredOpportunityCheck,
  runGroundedDiscoverySync,
} from '../server/src/imports/ingestionService';

try {
  process.loadEnvFile('.env');
} catch {
  // Rely on existing process.env if .env is absent
}

const SCOPE_MAP: Record<string, string[]> = {
  schemes: [
    'Central Government Schemes',
    'State Government Schemes',
    'Agriculture Schemes',
    'Women Empowerment Schemes',
    'Skill Development Programs',
    'Education Loan Schemes',
    'Financial Assistance Schemes',
    'Startup and Entrepreneurship Schemes',
  ],
  scholarships: [
    'Government Scholarships',
    'Undergraduate Scholarships',
    'Postgraduate Scholarships',
    'Engineering Scholarships',
  ],
  jobs: ['Government Jobs', 'PSU Jobs', 'Employment Opportunities'],
  psu: ['PSU Jobs'],
  internships: ['Government Internships'],
  all: [...DISCOVERY_CATEGORIES],
};

function parseFlags() {
  const args = process.argv.slice(2);
  let scope = 'schemes';
  let state: string | undefined;
  let dryRun = false;

  for (const arg of args) {
    if (arg.startsWith('--scope=')) scope = arg.slice('--scope='.length).trim();
    else if (arg.startsWith('--state=')) state = arg.slice('--state='.length).trim();
    else if (arg === '--dry-run') dryRun = true;
  }

  return { scope, state, dryRun };
}

async function main() {
  const { scope, state, dryRun } = parseFlags();
  if (scope === 'expire') {
    const expired = await runExpiredOpportunityCheck('CLI_SYNC');
    console.log('Expired check summary:', expired);
    return;
  }

  const categories = SCOPE_MAP[scope] ?? [scope];
  const hasFirestoreWriteCreds = Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIRESTORE_EMULATOR_HOST,
  );

  const effectiveDryRun = dryRun || !hasFirestoreWriteCreds;
  if (!hasFirestoreWriteCreds && !dryRun) {
    console.warn(
      '[Notice] GOOGLE_APPLICATION_CREDENTIALS / FIRESTORE_EMULATOR_HOST not set — running in --dry-run preview mode so nothing fails on Firestore write.',
    );
  }

  console.log(
    `Running Gemini Search Grounding sync | scope=${scope} | state=${state || 'All India'} | dryRun=${effectiveDryRun}`,
  );

  const summary = await runGroundedDiscoverySync({
    categories,
    state,
    dryRun: effectiveDryRun,
    initiatedBy: 'CLI_SYNC',
    maxResultsPerCategory: 3,
  });

  console.log('\n--- Sync Summary ---');
  console.log('Categories Synced:', summary.categoriesSynced.join(', '));
  console.log('Total Discovered:', summary.totalDiscovered);
  console.log('Newly Discovered:', summary.newlyDiscovered);
  console.log('Updated Records:', summary.updatedRecords);
  console.log('Duplicates Skipped:', summary.duplicatesSkipped);
  console.log('Non-Official Blogs Filtered:', summary.rejectedNonOfficialCount);
  console.log('Grounding Citations:', summary.groundingCitationsCount);
  if (summary.failedCategories.length > 0) {
    console.log('Failed Categories:', summary.failedCategories);
  }
  if (effectiveDryRun && summary.previewRecords.length > 0) {
    console.log('\n--- Preview Discovered Titles ---');
    summary.previewRecords.forEach((r, idx) => {
      console.log(`${idx + 1}. [${r.type}] ${r.title} (${r.organization}) -> ${r.officialWebsite || r.sourceUrl}`);
    });
  }
}

main().catch((err) => {
  console.error('Sync failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
