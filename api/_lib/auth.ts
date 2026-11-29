import crypto from 'crypto';
import { HttpError, type ApiRequest } from './http';

export const SESSION_COOKIE_NAME = 'admin_session';
const TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours

interface SessionPayload {
  sub: 'admin';
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || typeof secret !== 'string' || !secret.trim()) {
    throw new HttpError(500, 'Authentication is not configured.');
  }
  return secret;
}

function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || typeof password !== 'string' || !password.length) {
    throw new HttpError(500, 'Authentication is not configured.');
  }
  return password;
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getAdminPassword();
  const candidateDigest = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
}

export function signAdminToken(): { token: string; expiresAt: string } {
  const secret = getSessionSecret();
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expSeconds = nowSeconds + TOKEN_TTL_SECONDS;

  const payload: SessionPayload = {
    sub: 'admin',
    iat: nowSeconds,
    exp: expSeconds,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: new Date(expSeconds * 1000).toISOString(),
  };
}

export function verifyAdminToken(token: string): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }

  let secret: string;
  try {
    secret = getSessionSecret();
  } catch {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return false;
  }

  const [encodedPayload, providedSig] = parts;

  const expectedSigBuf = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest();

  let providedSigBuf: Buffer;
  try {
    providedSigBuf = Buffer.from(providedSig, 'base64url');
  } catch {
    return false;
  }

  if (providedSigBuf.length !== expectedSigBuf.length) {
    return false;
  }

  if (!crypto.timingSafeEqual(providedSigBuf, expectedSigBuf)) {
    return false;
  }

  try {
    const rawPayload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const payload = JSON.parse(rawPayload) as Partial<SessionPayload>;
    const nowSeconds = Math.floor(Date.now() / 1000);

    return (
      payload.sub === 'admin' &&
      typeof payload.exp === 'number' &&
      Number.isFinite(payload.exp) &&
      nowSeconds < payload.exp
    );
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex).trim();
    const val = pair.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

export function extractAdminToken(req: ApiRequest): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  if (req.cookies && typeof req.cookies[SESSION_COOKIE_NAME] === 'string') {
    return req.cookies[SESSION_COOKIE_NAME];
  }

  const parsed = parseCookies(req.headers.cookie);
  return parsed[SESSION_COOKIE_NAME] || null;
}

export function isAdminAuthenticated(req: ApiRequest): boolean {
  const token = extractAdminToken(req);
  if (!token) return false;
  return verifyAdminToken(token);
}

export function buildSessionCookie(token: string): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${TOKEN_TTL_SECONDS}`;
}

export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}
