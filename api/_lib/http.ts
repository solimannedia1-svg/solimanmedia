import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[]>;
  cookies?: Record<string, string>;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => ApiResponse;
  send?: (body: unknown) => ApiResponse;
}

export class HttpError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function sendError(res: ApiResponse, statusCode: number, message: string): void {
  sendJson(res, statusCode, { error: message });
}

export function sendMethodNotAllowed(res: ApiResponse, allowedMethod: string): void {
  res.setHeader('Allow', allowedMethod);
  sendError(res, 405, 'Method not allowed.');
}

export function getClientIp(req: ApiRequest): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  } else if (Array.isArray(xff) && xff.length > 0) {
    const first = xff[0]?.split(',')[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }

  const vercelIp = req.headers['x-vercel-forwarded-for'];
  if (typeof vercelIp === 'string' && vercelIp.trim()) {
    const first = vercelIp.split(',')[0]?.trim();
    if (first) return first;
  }

  return req.socket?.remoteAddress || 'unknown';
}

export function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(ip).digest('hex');
}

export async function readJsonBody(
  req: ApiRequest,
  maxBytes: number
): Promise<Record<string, unknown>> {
  const contentLengthHeader = req.headers['content-length'];
  if (typeof contentLengthHeader === 'string') {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      throw new HttpError(413, 'Request body exceeds maximum allowed size.');
    }
  }

  let parsed: unknown;

  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
        throw new HttpError(413, 'Request body exceeds maximum allowed size.');
      }
      try {
        parsed = JSON.parse(req.body);
      } catch {
        throw new HttpError(400, 'Invalid JSON body.');
      }
    } else if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > maxBytes) {
        throw new HttpError(413, 'Request body exceeds maximum allowed size.');
      }
      try {
        parsed = JSON.parse(req.body.toString('utf8'));
      } catch {
        throw new HttpError(400, 'Invalid JSON body.');
      }
    } else if (typeof req.body === 'object' && req.body !== null) {
      const serializedSize = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (serializedSize > maxBytes) {
        throw new HttpError(413, 'Request body exceeds maximum allowed size.');
      }
      parsed = req.body;
    } else {
      throw new HttpError(400, 'Invalid JSON body.');
    }
  } else {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > maxBytes) {
        throw new HttpError(413, 'Request body exceeds maximum allowed size.');
      }
      chunks.push(buf);
    }

    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) {
      throw new HttpError(400, 'Request body is required.');
    }

    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new HttpError(400, 'Invalid JSON body.');
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }

  return parsed as Record<string, unknown>;
}

export function unwrapSettings(raw: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const nested = raw.settings;
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    return nested as Record<string, unknown>;
  }
  return raw;
}

export function stripAdminPassword(settings: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...settings };
  delete copy.adminPassword;
  return copy;
}

export function stripSensitiveFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveFields(item));
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(record)) {
      const lowerKey = key.toLowerCase();
      if (key === 'adminPassword' || lowerKey.includes('password') || lowerKey.includes('secret')) {
        continue;
      }
      cleaned[key] = stripSensitiveFields(val);
    }
    return cleaned;
  }
  return value;
}
