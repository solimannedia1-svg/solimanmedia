import crypto from 'node:crypto';
import { getDb } from './_lib/db.js';
import {
  getClientIp,
  HttpError,
  readJsonBody,
  sendError,
  sendJson,
  sendMethodNotAllowed,
  type ApiRequest,
  type ApiResponse,
} from './_lib/http.js';
import { enforceRateLimit } from './_lib/rateLimit.js';

const MAX_BODY_BYTES = 64 * 1024; // 64KB
const CONTACT_RATE_LIMIT_MAX = 5;
const CONTACT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      sendMethodNotAllowed(res, 'POST');
      return;
    }

    const body = await readJsonBody(req, MAX_BODY_BYTES);

    // Honeypot check: if "website" is filled, silently return 200 and store nothing
    if (body.website !== undefined && body.website !== null) {
      if (typeof body.website !== 'string' || body.website.trim().length > 0) {
        sendJson(res, 200, { ok: true, message: 'Message received.' });
        return;
      }
    }

    // Pick only known fields and ignore any unknown fields
    const rawName = body.name;
    const rawEmail = body.email;
    const rawProjectType = body.projectType;
    const rawBudget = body.budget;
    const rawMessage = body.message;

    if (typeof rawName !== 'string') {
      sendError(res, 400, 'Field "name" must be a string.');
      return;
    }
    const name = rawName.trim();
    if (name.length === 0 || name.length > 100) {
      sendError(res, 400, 'Field "name" must be between 1 and 100 characters.');
      return;
    }

    if (typeof rawEmail !== 'string') {
      sendError(res, 400, 'Field "email" must be a string.');
      return;
    }
    const email = rawEmail.trim();
    if (
      email.length === 0 ||
      email.length > 200 ||
      /[\r\n]/.test(email) ||
      !EMAIL_REGEX.test(email)
    ) {
      sendError(res, 400, 'Field "email" must be a valid email address up to 200 characters.');
      return;
    }

    if (rawProjectType !== undefined && typeof rawProjectType !== 'string') {
      sendError(res, 400, 'Field "projectType" must be a string.');
      return;
    }
    const projectType = typeof rawProjectType === 'string' ? rawProjectType.trim() : '';
    if (projectType.length > 150) {
      sendError(res, 400, 'Field "projectType" must not exceed 150 characters.');
      return;
    }

    if (rawBudget !== undefined && typeof rawBudget !== 'string') {
      sendError(res, 400, 'Field "budget" must be a string.');
      return;
    }
    const budget = typeof rawBudget === 'string' ? rawBudget.trim() : '';
    if (budget.length > 100) {
      sendError(res, 400, 'Field "budget" must not exceed 100 characters.');
      return;
    }

    if (typeof rawMessage !== 'string') {
      sendError(res, 400, 'Field "message" must be a string.');
      return;
    }
    const message = rawMessage.trim();
    if (message.length === 0 || message.length > 3000) {
      sendError(res, 400, 'Field "message" must be between 1 and 3000 characters.');
      return;
    }

    const ip = getClientIp(req);
    const rateResult = await enforceRateLimit({
      scope: 'contact',
      ip,
      maxRequests: CONTACT_RATE_LIMIT_MAX,
      windowMs: CONTACT_RATE_LIMIT_WINDOW_MS,
    });

    if (!rateResult.allowed) {
      res.setHeader('Retry-After', String(rateResult.retryAfterSeconds));
      sendError(res, 429, 'Too many contact requests. Please try again later.');
      return;
    }

    const db = getDb();
    const messagesRef = db.collection('portfolio').doc('messages');

    const newMessage = {
      id: `msg_${crypto.randomUUID()}`,
      name,
      email,
      projectType,
      budget,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(messagesRef);
      const existingItems = snap.exists && Array.isArray(snap.data()?.items)
        ? snap.data()!.items
        : [];
      tx.set(messagesRef, { items: [...existingItems, newMessage] }, { merge: true });
    });

    sendJson(res, 200, {
      ok: true,
      id: newMessage.id,
      createdAt: newMessage.createdAt,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      sendError(res, err.statusCode, err.message);
      return;
    }
    sendError(res, 500, 'Failed to submit contact message.');
  }
}
