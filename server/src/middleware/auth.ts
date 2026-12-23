import type { NextFunction, Request, Response } from 'express';
import admin from 'firebase-admin';
import type { UserRole } from '../../../shared/types';
import { ensureFirebaseAdmin, getFirebaseAuth } from '../utils/firebaseAdmin';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified: boolean;
    role: UserRole;
    signInSecondFactor?: string;
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization Bearer token.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  try {
    const auth = getFirebaseAuth();
    const decoded = await auth.verifyIdToken(idToken, true);
    const roleClaim = decoded.role;
    const role: UserRole =
      roleClaim === 'super_admin' || roleClaim === 'admin' ? roleClaim : 'user';

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
      role,
      signInSecondFactor: decoded.firebase?.sign_in_second_factor,
    };
    next();
  } catch (err) {
    res.status(401).json({
      error: 'Authentication failed or token expired.',
      details: err instanceof Error ? err.message : undefined,
    });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const auth = getFirebaseAuth();
      const decoded = await auth.verifyIdToken(authHeader.slice('Bearer '.length).trim());
      const roleClaim = decoded.role;
      req.user = {
        uid: decoded.uid,
        email: decoded.email,
        emailVerified: Boolean(decoded.email_verified),
        role: roleClaim === 'super_admin' || roleClaim === 'admin' ? roleClaim : 'user',
        signInSecondFactor: decoded.firebase?.sign_in_second_factor,
      };
    } catch {
      // Proceed unauthenticated if optional token is invalid
    }
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this resource.' });
      return;
    }

    // In production (non-emulator), require MFA second factor for privileged admin routes if enforced
    if (
      process.env.REQUIRE_ADMIN_MFA === 'true' &&
      !process.env.FIREBASE_AUTH_EMULATOR_HOST &&
      !req.user.signInSecondFactor
    ) {
      res.status(403).json({
        error: 'Multi-factor authentication (MFA) is required for privileged admin operations.',
      });
      return;
    }
    next();
  };
}

/**
 * Optional Firebase App Check verification middleware.
 * Enable in production via ENABLE_APP_CHECK=true.
 */
export async function verifyAppCheck(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (process.env.ENABLE_APP_CHECK !== 'true') {
    next();
    return;
  }

  const appCheckToken = req.header('X-Firebase-AppCheck');
  if (!appCheckToken) {
    res.status(401).json({ error: 'Missing X-Firebase-AppCheck token.' });
    return;
  }

  try {
    ensureFirebaseAdmin();
    await admin.appCheck().verifyToken(appCheckToken);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid Firebase App Check token.' });
  }
}
