import { isAdminAuthenticated } from '../_lib/auth.js';
import { getDb } from '../_lib/db.js';
import {
  HttpError,
  readJsonBody,
  sendError,
  sendJson,
  sendMethodNotAllowed,
  stripAdminPassword,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js';

const MAX_BODY_BYTES = 1024 * 1024; // 1MB

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      sendMethodNotAllowed(res, 'POST');
      return;
    }

    if (!isAdminAuthenticated(req)) {
      sendError(res, 401, 'Unauthorized.');
      return;
    }

    const body = await readJsonBody(req, MAX_BODY_BYTES);

    const hasSettings = Object.prototype.hasOwnProperty.call(body, 'settings') && body.settings !== undefined;
    const hasProjects = Object.prototype.hasOwnProperty.call(body, 'projects') && body.projects !== undefined;
    const hasMessages = Object.prototype.hasOwnProperty.call(body, 'messages') && body.messages !== undefined;

    if (!hasSettings && !hasProjects && !hasMessages) {
      sendError(res, 400, 'At least one of settings, projects, or messages must be provided.');
      return;
    }

    const writes: Promise<unknown>[] = [];
    const updatedKeys: string[] = [];
    const db = getDb();

    if (hasSettings) {
      const settings = body.settings;
      if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
        sendError(res, 400, 'Field "settings" must be a JSON object.');
        return;
      }
      const cleanedSettings = stripAdminPassword(settings as Record<string, unknown>);
      writes.push(db.collection('portfolio').doc('settings').set(cleanedSettings));
      updatedKeys.push('settings');
    }

    if (hasProjects) {
      if (!Array.isArray(body.projects)) {
        sendError(res, 400, 'Field "projects" must be an array.');
        return;
      }
      writes.push(db.collection('portfolio').doc('projects').set({ items: body.projects }));
      updatedKeys.push('projects');
    }

    if (hasMessages) {
      if (!Array.isArray(body.messages)) {
        sendError(res, 400, 'Field "messages" must be an array.');
        return;
      }
      writes.push(db.collection('portfolio').doc('messages').set({ items: body.messages }));
      updatedKeys.push('messages');
    }

    await Promise.all(writes);

    sendJson(res, 200, {
      ok: true,
      updated: updatedKeys,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      sendError(res, err.statusCode, err.message);
      return;
    }
    sendError(res, 500, 'Failed to save admin data.');
  }
}
