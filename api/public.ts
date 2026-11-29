import { getDb } from './_lib/db.js';
import {
  HttpError,
  sendError,
  sendJson,
  sendMethodNotAllowed,
  stripSensitiveFields,
  unwrapSettings,
  type ApiRequest,
  type ApiResponse,
} from './_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== 'GET') {
      sendMethodNotAllowed(res, 'GET');
      return;
    }

    const db = getDb();
    const [settingsSnap, projectsSnap] = await Promise.all([
      db.collection('portfolio').doc('settings').get(),
      db.collection('portfolio').doc('projects').get(),
    ]);

    const rawSettings = settingsSnap.exists ? unwrapSettings(settingsSnap.data()) : {};
    const settings = stripSensitiveFields(rawSettings) as Record<string, unknown>;

    const projectsData = projectsSnap.exists ? projectsSnap.data() : undefined;
    const projects = Array.isArray(projectsData?.items)
      ? projectsData.items
      : Array.isArray(projectsData?.projects)
      ? projectsData.projects
      : [];

    sendJson(res, 200, { settings, projects });
  } catch (err) {
    if (err instanceof HttpError) {
      sendError(res, err.statusCode, err.message);
      return;
    }
    sendError(res, 500, 'Failed to load public portfolio data.');
  }
}
