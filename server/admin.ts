import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 8;

interface AdminSession {
  token: string;
  username: string;
  createdAt: number;
  expiresAt: number;
}

interface ClaimedAdminCredential {
  username: string;
  salt: string;
  hash: string;
  claimedAt: number;
}

const sessions = new Map<string, AdminSession>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
let claimedAdmin: ClaimedAdminCredential | null = null;

function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordScrypt(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordScrypt(password: string, saltHex: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getAdminAuthConfig() {
  const envUsername = (process.env.ADMIN_USERNAME || 'AuraTint').trim();
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const envPasswordConfigured = envPassword.length > 0;
  const hasClaimed = claimedAdmin !== null;
  const source: 'env' | 'claimed' | 'none' = envPasswordConfigured
    ? 'env'
    : hasClaimed
    ? 'claimed'
    : 'none';

  return {
    username: envPasswordConfigured ? envUsername : claimedAdmin?.username || envUsername,
    envUsername,
    envPassword,
    envPasswordConfigured,
    passwordConfigured: envPasswordConfigured || hasClaimed,
    setupRequired: !envPasswordConfigured && !hasClaimed,
    source,
  };
}

export function claimInitialAdmin(
  inputUsername: string,
  inputPassword: string
): { ok: true; username: string } | { ok: false; reason: 'env_configured' | 'already_claimed' | 'invalid'; message: string } {
  const cfg = getAdminAuthConfig();
  if (cfg.envPasswordConfigured) {
    return {
      ok: false,
      reason: 'env_configured',
      message: 'Admin credentials are already configured in server secrets.',
    };
  }
  if (claimedAdmin !== null) {
    return {
      ok: false,
      reason: 'already_claimed',
      message: 'Admin account has already been set up. Please sign in instead.',
    };
  }

  const username = inputUsername.trim();
  if (username.length < 2 || username.length > 64) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Username must be between 2 and 64 characters.',
    };
  }
  if (inputPassword.length < 8 || inputPassword.length > 200) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Password must be at least 8 characters long.',
    };
  }

  const { salt, hash } = hashPasswordScrypt(inputPassword);
  claimedAdmin = {
    username,
    salt,
    hash,
    claimedAt: Date.now(),
  };

  return { ok: true, username };
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function recordFailedLogin(ip: string) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginAttempts(ip: string) {
  loginAttempts.delete(ip);
}

export function verifyAdminCredentials(inputUsername: string, inputPassword: string): {
  ok: boolean;
  configured: boolean;
  setupRequired?: boolean;
  username?: string;
} {
  const cfg = getAdminAuthConfig();
  if (!cfg.passwordConfigured) {
    return { ok: false, configured: false, setupRequired: true };
  }

  const normalizedInputUser = inputUsername.trim().toLowerCase();
  if (cfg.envPasswordConfigured) {
    // Configured environment secrets always override any claimed fallback hash.
    // envPassword is read trimmed from process.env, so normalize accidental outer whitespace on input too.
    const userOk = timingSafeEqualString(normalizedInputUser, cfg.envUsername.toLowerCase());
    const passOk = timingSafeEqualString(inputPassword.trim(), cfg.envPassword);
    if (userOk && passOk) {
      return { ok: true, configured: true, username: cfg.envUsername };
    }
    return { ok: false, configured: true };
  }

  if (claimedAdmin) {
    const userOk = timingSafeEqualString(normalizedInputUser, claimedAdmin.username.toLowerCase());
    const passOk = verifyPasswordScrypt(inputPassword, claimedAdmin.salt, claimedAdmin.hash);
    if (userOk && passOk) {
      return { ok: true, configured: true, username: claimedAdmin.username };
    }
  }

  return { ok: false, configured: true };
}

export function createAdminSession(username: string): AdminSession {
  // Prune expired sessions opportunistically
  const now = Date.now();
  for (const [key, sess] of sessions.entries()) {
    if (now > sess.expiresAt) {
      sessions.delete(key);
    }
  }
  const token = crypto.randomBytes(32).toString('hex');
  const session: AdminSession = {
    token,
    username,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  sessions.set(token, session);
  return session;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+([a-fA-F0-9]{32,128})$/);
  return match ? match[1] : null;
}

export function getActiveSession(req: Request): AdminSession | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return session;
}

export function destroyAdminSession(req: Request): boolean {
  const token = extractBearerToken(req);
  if (!token) return false;
  return sessions.delete(token);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = getActiveSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  next();
}
