import { Router } from 'express';
import { chatRequestSchema } from '../../../shared/schemas';
import type { UserProfile } from '../../../shared/types';
import { optionalAuth, type AuthenticatedRequest } from '../middleware/auth';
import { aiRateLimiter } from '../middleware/security';
import { getFirestoreDb } from '../utils/firebaseAdmin';
import { fetchVerifiedOpportunities } from '../utils/opportunityRepository';
import { validateBody } from '../validators/validate';
import { generateGroundedChatReply } from './geminiService';

export const chatbotRouter = Router();

chatbotRouter.post(
  '/message',
  aiRateLimiter,
  optionalAuth,
  validateBody(chatRequestSchema),
  async (req: AuthenticatedRequest, res) => {
    try {
      const { message, sessionId, language, consentToSave, history, inlineProfile } = req.body;
      let userProfile: Partial<UserProfile> | Record<string, unknown> = inlineProfile ?? {};

      if (req.user?.uid) {
        try {
          const snap = await getFirestoreDb().collection('users').doc(req.user.uid).get();
          if (snap.exists) {
            userProfile = { ...(snap.data() as UserProfile), ...inlineProfile };
          }
        } catch {
          // Proceed with inlineProfile if Firestore is not running
        }
      }

      const { items } = await fetchVerifiedOpportunities({ limit: 150 });
      const result = await generateGroundedChatReply({
        message,
        language,
        opportunities: items,
        userProfile,
        history,
      });

      // Persist session ONLY if user is authenticated AND explicitly gave chatHistoryConsent
      if (req.user?.uid && consentToSave) {
        try {
          const db = getFirestoreDb();
          const now = new Date().toISOString();
          const docId = sessionId || `${req.user.uid}_latest`;
          const docRef = db.collection('chatSessions').doc(docId);
          const existing = await docRef.get();
          const prevMessages = existing.exists ? (existing.data()?.messages ?? []) : [];

          await docRef.set(
            {
              id: docId,
              userId: req.user.uid,
              consentToSave: true,
              messages: [
                ...prevMessages.slice(-20),
                { id: `u_${Date.now()}`, role: 'user', content: message, createdAt: now },
                {
                  id: `a_${Date.now()}`,
                  role: 'assistant',
                  content: result.reply,
                  citations: result.citations,
                  createdAt: now,
                },
              ],
              updatedAt: now,
              createdAt: existing.exists ? existing.data()?.createdAt : now,
            },
            { merge: true },
          );
        } catch {
          // Non-blocking if emulator/db isn't connected
        }
      }

      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: 'Failed to process Yojana Mitra AI query.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);
