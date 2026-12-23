import { Router } from 'express';
import { rankOpportunities } from '../../../shared/eligibility/engine';
import { eligibilityCheckInputSchema } from '../../../shared/schemas';
import type { OpportunityType, UserProfile } from '../../../shared/types';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { getFirestoreDb } from '../utils/firebaseAdmin';
import { fetchVerifiedOpportunities } from '../utils/opportunityRepository';
import { validateBody } from '../validators/validate';
import { generateEligibilityAiSummary } from '../chatbot/geminiService';

export const recommendationsRouter = Router();

/**
 * Public / Authenticated deterministic eligibility checker endpoint
 * Optionally attaches a short Gemini explanation when GEMINI_API_KEY is configured.
 */
recommendationsRouter.post(
  '/check',
  optionalAuth,
  validateBody(eligibilityCheckInputSchema),
  async (req: AuthenticatedRequest, res) => {
    try {
      const candidate = req.body;
      const requestedTypes: OpportunityType[] | undefined = candidate.opportunityTypes;
      const { items, dataSource } = await fetchVerifiedOpportunities({ limit: 200 });

      const filteredPool =
        requestedTypes && requestedTypes.length > 0
          ? items.filter((item) => requestedTypes.includes(item.opportunityType))
          : items;

      const ranked = rankOpportunities(filteredPool, candidate);
      const eligibleOrVerify = ranked.filter(
        (r) => r.evaluation.status !== 'Does Not Meet Listed Criteria',
      );
      const notEligible = ranked.filter(
        (r) => r.evaluation.status === 'Does Not Meet Listed Criteria',
      );

      const aiSummary = await generateEligibilityAiSummary({
        opportunities: eligibleOrVerify.slice(0, 5).map((r) => r.opportunity),
        profile: candidate,
        language: String(req.query.lang || candidate.language || 'en'),
      });

      res.json({
        totalEvaluated: filteredPool.length,
        eligibleCount: eligibleOrVerify.filter((r) => r.evaluation.status === 'Appears Eligible').length,
        needsVerificationCount: eligibleOrVerify.filter(
          (r) => r.evaluation.status === 'Needs Verification',
        ).length,
        recommendations: eligibleOrVerify,
        ineligibleSample: notEligible.slice(0, 10),
        aiSummary,
        dataSource,
      });
    } catch (err) {
      res.status(500).json({
        error: 'Eligibility evaluation failed.',
        details: err instanceof Error ? err.message : undefined,
      });
    }
  },
);

/**
 * Authenticated personalized recommendations computed from stored Firestore profile
 */
recommendationsRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getFirestoreDb();
    const userDoc = await db.collection('users').doc(req.user!.uid).get();
    if (!userDoc.exists) {
      res.status(404).json({ error: 'User profile not found. Complete onboarding first.' });
      return;
    }

    const profile = userDoc.data() as UserProfile;
    const { items, dataSource } = await fetchVerifiedOpportunities({ limit: 200 });
    const ranked = rankOpportunities(items, profile);

    await db
      .collection('recommendations')
      .doc(req.user!.uid)
      .set({
        userId: req.user!.uid,
        computedAt: new Date().toISOString(),
        topIds: ranked.slice(0, 20).map((r) => ({
          id: r.opportunity.id,
          status: r.evaluation.status,
          score: r.evaluation.score,
        })),
      });

    res.json({
      recommendations: ranked,
      dataSource,
    });
  } catch (err) {
    res.status(500).json({
      error: 'Failed to compute recommendations.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
});
