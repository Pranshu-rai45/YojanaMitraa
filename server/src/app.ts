import express from 'express';
import { adminRouter } from './admin/router';
import { authRouter } from './auth/router';
import { chatbotRouter } from './chatbot/router';
import { verifyAppCheck } from './middleware/auth';
import {
  buildCorsMiddleware,
  buildHelmetMiddleware,
  generalRateLimiter,
} from './middleware/security';
import { recommendationsRouter } from './recommendations/router';
import {
  allOpportunitiesRouter,
  categoriesRouter,
  internshipsRouter,
  jobsRouter,
  scholarshipsRouter,
  schemesRouter,
} from './schemes/router';
import { usersRouter } from './users/router';

export function createApiApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(buildHelmetMiddleware());
  app.use(buildCorsMiddleware());
  app.use(express.json({ limit: '1mb' }));
  app.use(generalRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'yojana-mitra-api',
      timestamp: new Date().toISOString(),
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_google_gemini_api_key',
      ),
      resendConfigured: Boolean(
        process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 're_your_resend_api_key',
      ),
    });
  });

  app.use('/api', verifyAppCheck);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/opportunities', allOpportunitiesRouter);
  app.use('/api/schemes', schemesRouter);
  app.use('/api/scholarships', scholarshipsRouter);
  app.use('/api/jobs', jobsRouter);
  app.use('/api/internships', internshipsRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/recommendations', recommendationsRouter);
  app.use('/api/chatbot', chatbotRouter);
  app.use('/api/admin', adminRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return app;
}
