import path from 'node:path';
import dotenv from 'dotenv';
import { createApiApp } from './app';
import { startLocalSchedulerIfEnabled } from './imports/schedulerService';

// Load server/.env first, then fallback to workspace root .env if present
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const port = Number(process.env.PORT || 5001);
const app = createApiApp();

app.listen(port, () => {
  console.log(`[Yojana Mitra API] Standalone Express server running on http://localhost:${port}`);
  startLocalSchedulerIfEnabled();
});
