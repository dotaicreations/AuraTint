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

const sessions = new Map<string, AdminSession>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function getAdminAuthConfig() {
  const username = (process.env.ADMIN_USERNAME || 'AuraTint').trim();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  return {
    username,
    passwordConfigured: password.length > 0,
    password,
  };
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
  username?: string;
} {
  const cfg = getAdminAuthConfig();
  if (!cfg.passwordConfigured) {
    return { ok: false, configured: false };
  }

  const userOk = timingSafeEqualString(inputUsername.trim(), cfg.username);
  const passOk = timingSafeEqualString(inputPassword, cfg.password);
  if (userOk && passOk) {
    return { ok: true, configured: true, username: cfg.username };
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
