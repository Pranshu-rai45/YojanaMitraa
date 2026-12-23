import { testGeminiAndGrounding } from '../server/src/imports/geminiDiscoveryService';
import { fetchVerifiedOpportunities } from '../server/src/utils/opportunityRepository';

try {
  process.loadEnvFile('.env');
} catch {
  // Rely on existing process.env if .env is absent
}

async function main() {
  console.log('--- 1. Testing Gemini SDK & Google Search Grounding ---');
  const geminiResult = await testGeminiAndGrounding();
  console.log('Model:', geminiResult.model);
  console.log('Basic Reply:', geminiResult.basicReply);
  console.log('Google Search Grounding Supported:', geminiResult.groundingSupported);
  if (geminiResult.groundingError) {
    console.log('Google Search Grounding Notice:', geminiResult.groundingError);
  }
  console.log('Grounding Citations Count:', geminiResult.groundingChunksCount);
  console.log('Sample Official Citations:', geminiResult.sampleOfficialCitations);

  console.log('\n--- 2. Testing Firestore Connectivity ---');
  try {
    const catalog = await fetchVerifiedOpportunities({ limit: 10 });
    console.log('Data Source:', catalog.dataSource);
    console.log('Verified Published Records Found:', catalog.items.length);
  } catch (fsErr) {
    console.log('Firestore Status: ERROR -', fsErr instanceof Error ? fsErr.message : fsErr);
    if (fsErr && typeof fsErr === 'object' && 'hint' in fsErr) {
      console.log('Firestore Hint:', (fsErr as { hint: string }).hint);
    }
  }
  console.log(
    'Admin SDK Configured:',
    Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIRESTORE_EMULATOR_HOST),
  );
}

main().catch((err) => {
  console.error('\n[Diagnostic Failed]', err instanceof Error ? err.message : err);
  if (err && typeof err === 'object' && 'actionableHint' in err) {
    console.error('Hint:', (err as { actionableHint: string }).actionableHint);
  }
  process.exit(1);
});
