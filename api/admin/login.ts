import {
  buildSessionCookie,
  signAdminToken,
  verifyAdminPassword,
} from '../_lib/auth.js';
import {
  getClientIp,
  HttpError,
  readJsonBody,
  sendError,
  sendJson,
  sendMethodNotAllowed,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js';
import { enforceRateLimit } from '../_lib/rateLimit.js';

const MAX_BODY_BYTES = 8 * 1024; // 8KB
const LOGIN_RATE_LIMIT_MAX = 10;
const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const WRONG_PASSWORD_DELAY_MS = 1000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      sendMethodNotAllowed(res, 'POST');
      return;
    }

    const ip = getClientIp(req);
    const rateResult = await enforceRateLimit({
      scope: 'admin_login',
      ip,
      maxRequests: LOGIN_RATE_LIMIT_MAX,
      windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
    });

    if (!rateResult.allowed) {
      res.setHeader('Retry-After', String(rateResult.retryAfterSeconds));
      sendError(res, 429, 'Too many login attempts. Please try again later.');
      return;
    }

    const body = await readJsonBody(req, MAX_BODY_BYTES);
    const candidatePassword = body.password;

    if (typeof candidatePassword !== 'string' || candidatePassword.length === 0) {
      await delay(WRONG_PASSWORD_DELAY_MS);
      sendError(res, 401, 'Invalid credentials.');
      return;
    }

    const isValid = verifyAdminPassword(candidatePassword);
    if (!isValid) {
      await delay(WRONG_PASSWORD_DELAY_MS);
      sendError(res, 401, 'Invalid credentials.');
      return;
    }

    const { token, expiresAt } = signAdminToken();
    res.setHeader('Set-Cookie', buildSessionCookie(token));

    sendJson(res, 200, {
      ok: true,
      token,
      expiresAt,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      sendError(res, err.statusCode, err.message);
      return;
    }
    sendError(res, 500, 'Authentication request failed.');
  }
}
