import { initializeApp, getApps, getApp, cert, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { HttpError } from './http.js';

export const PROJECT_ID = 'gen-lang-client-0263075626';
export const DATABASE_ID = 'ai-studio-mohamedsolimandi-f84ef466-d042-4381-9ce3-9978137ed9c0';

let cachedDb: Firestore | null = null;

function parseServiceAccount(): ServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || typeof raw !== 'string' || !raw.trim()) {
    throw new HttpError(500, 'config');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new HttpError(500, 'config');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(500, 'config');
  }

  if (typeof parsed.private_key === 'string') {
    parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
  }

  const hasPrivateKey =
    (typeof parsed.private_key === 'string' && parsed.private_key.trim().length > 0) ||
    (typeof parsed.privateKey === 'string' && parsed.privateKey.trim().length > 0);
  const hasClientEmail =
    (typeof parsed.client_email === 'string' && parsed.client_email.trim().length > 0) ||
    (typeof parsed.clientEmail === 'string' && parsed.clientEmail.trim().length > 0);

  if (!hasPrivateKey || !hasClientEmail) {
    throw new HttpError(500, 'config');
  }

  return parsed as unknown as ServiceAccount;
}

export function getDb(): Firestore {
  if (cachedDb) {
    return cachedDb;
  }

  const serviceAccount = parseServiceAccount();

  try {
    const app = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert(serviceAccount),
          projectId: PROJECT_ID,
        });

    cachedDb = getFirestore(app, DATABASE_ID);
    return cachedDb;
  } catch {
    throw new HttpError(500, 'config');
  }
}
