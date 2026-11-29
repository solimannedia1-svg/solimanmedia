import { buildClearSessionCookie } from '../_lib/auth';
import {
  sendJson,
  sendMethodNotAllowed,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendMethodNotAllowed(res, 'POST');
    return;
  }

  res.setHeader('Set-Cookie', buildClearSessionCookie());
  sendJson(res, 200, { ok: true });
}
