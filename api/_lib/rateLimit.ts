import { getDb } from './db.js';
import { hashIp } from './http.js';

interface RateLimitOptions {
  scope: string;
  ip: string;
  maxRequests: number;
  windowMs: number;
}

interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export async function enforceRateLimit({
  scope,
  ip,
  maxRequests,
  windowMs,
}: RateLimitOptions): Promise<RateLimitResult> {
  const db = getDb();
  const docId = `${scope}_${hashIp(ip)}`;
  const docRef = db.collection('rateLimits').doc(docId);
  const now = Date.now();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const data = snap.exists ? snap.data() : undefined;
    const resetAt = typeof data?.resetAt === 'number' ? data.resetAt : 0;
    const count = typeof data?.count === 'number' ? data.count : 0;

    if (!snap.exists || resetAt <= now) {
      tx.set(docRef, {
        scope,
        count: 1,
        resetAt: now + windowMs,
        updatedAt: now,
      });
      return {
        allowed: true,
        retryAfterSeconds: 0,
      };
    }

    if (count >= maxRequests) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
      };
    }

    tx.update(docRef, {
      count: count + 1,
      updatedAt: now,
    });

    return {
      allowed: true,
      retryAfterSeconds: 0,
    };
  });
}
