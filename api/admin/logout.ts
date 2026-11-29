import { buildClearSessionCookie } from '../_lib/auth.js';
import {
  sendError,
  sendJson,
  sendMethodNotAllowed,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      sendMethodNotAllowed(res, 'POST');
      return;
    }

    res.setHeader('Set-Cookie', buildClearSessionCookie());
    sendJson(res, 200, { ok: true });
  } catch {
    sendError(res, 500, 'Failed to clear session.');
  }
}
