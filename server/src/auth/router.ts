import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

export const authRouter = Router();

authRouter.get('/session', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    uid: req.user!.uid,
    email: req.user!.email,
    emailVerified: req.user!.emailVerified,
    role: req.user!.role,
    mfaVerified: Boolean(req.user!.signInSecondFactor),
  });
});
