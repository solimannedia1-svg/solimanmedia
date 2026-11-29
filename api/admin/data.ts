import { isAdminAuthenticated } from '../_lib/auth.js';
import { getDb } from '../_lib/db.js';
import {
  HttpError,
  sendError,
  sendJson,
  sendMethodNotAllowed,
  stripAdminPassword,
  unwrapSettings,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== 'GET') {
      sendMethodNotAllowed(res, 'GET');
      return;
    }

    if (!isAdminAuthenticated(req)) {
      sendError(res, 401, 'Unauthorized.');
      return;
    }

    const db = getDb();
    const [settingsSnap, projectsSnap, messagesSnap] = await Promise.all([
      db.collection('portfolio').doc('settings').get(),
      db.collection('portfolio').doc('projects').get(),
      db.collection('portfolio').doc('messages').get(),
    ]);

    const rawSettings = settingsSnap.exists ? unwrapSettings(settingsSnap.data()) : {};
    const settings = stripAdminPassword(rawSettings);

    const projectsData = projectsSnap.exists ? projectsSnap.data() : undefined;
    const projects = Array.isArray(projectsData?.items)
      ? projectsData.items
      : Array.isArray(projectsData?.projects)
      ? projectsData.projects
      : [];

    const messagesData = messagesSnap.exists ? messagesSnap.data() : undefined;
    const messages = Array.isArray(messagesData?.items) ? messagesData.items : [];

    sendJson(res, 200, { settings, projects, messages });
  } catch (err) {
    if (err instanceof HttpError) {
      sendError(res, err.statusCode, err.message);
      return;
    }
    sendError(res, 500, 'Failed to load admin data.');
  }
}
