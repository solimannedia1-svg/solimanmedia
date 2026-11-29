import { initializeApp, getApps, getApp, cert, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

export const PROJECT_ID = 'gen-lang-client-0263075626';
export const DATABASE_ID = 'ai-studio-mohamedsolimandi-f84ef466-d042-4381-9ce3-9978137ed9c0';

let cachedDb: Firestore | null = null;

function parseServiceAccount(): ServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || typeof raw !== 'string' || !raw.trim()) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT environment variable is not configured.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT must be a JSON object.');
  }

  if (typeof parsed.private_key === 'string') {
    parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
  }

  return parsed as unknown as ServiceAccount;
}

export function getDb(): Firestore {
  if (cachedDb) {
    return cachedDb;
  }

  const app = getApps().length
    ? getApp()
    : initializeApp({
        credential: cert(parseServiceAccount()),
        projectId: PROJECT_ID,
      });

  cachedDb = getFirestore(app, DATABASE_ID);
  return cachedDb;
}
