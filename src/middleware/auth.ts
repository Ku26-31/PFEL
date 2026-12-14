import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';

export const ALLOWED_TEST_ACCOUNT_UIDS = new Set([
  'demo-student-01',
  'demo-student-02',
  'faculty-claire-01',
  'admin-pfel-01',
]);

export interface ActorIdentity {
  uid: string;
  email: string;
  name?: string;
  picture?: string;
  isTestAccount: boolean;
  firebaseToken?: DecodedIdToken;
}

export interface AuthRequest extends Request {
  actor?: ActorIdentity;
}

/**
 * Verifies either a real Firebase ID Token (Authorization: Bearer <token>)
 * or an explicitly allowlisted sandbox test account header (X-Test-Account).
 * Real Firebase UIDs are NEVER accepted via X-Test-Account.
 */
export const requireActor = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const testHeader = req.header('x-test-account')?.trim();
  const authHeader = req.headers.authorization;

  // If a test persona header is explicitly requested, verify it is strictly in the 4-account allowlist.
  if (testHeader) {
    if (!ALLOWED_TEST_ACCOUNT_UIDS.has(testHeader)) {
      res.status(403).json({ error: 'Invalid test account identifier.' });
      return;
    }
    req.actor = {
      uid: testHeader,
      email: '',
      isTestAccount: true,
    };
    next();
    return;
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.actor = {
      uid: decoded.uid,
      email: decoded.email ?? '',
      name: decoded.name,
      picture: decoded.picture,
      isTestAccount: false,
      firebaseToken: decoded,
    };
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid authentication token.' });
  }
};

/**
 * Optional actor middleware for public read routes (e.g., initial catalog preview on auth gate).
 */
export const optionalActor = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const testHeader = req.header('x-test-account')?.trim();
  if (testHeader && ALLOWED_TEST_ACCOUNT_UIDS.has(testHeader)) {
    req.actor = { uid: testHeader, email: '', isTestAccount: true };
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        req.actor = {
          uid: decoded.uid,
          email: decoded.email ?? '',
          name: decoded.name,
          picture: decoded.picture,
          isTestAccount: false,
          firebaseToken: decoded,
        };
      } catch {
        // Ignore invalid optional token; caller treated as unauthenticated.
      }
    }
  }
  next();
};
