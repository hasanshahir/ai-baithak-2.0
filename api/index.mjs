/* Vercel Serverless adapter for AI Baithak 2.0 (zero npm deps). */
import path from 'node:path';
import { createAppServer } from '../server/index.mjs';

let instance = null;

function getApp() {
  if (!instance) {
    instance = createAppServer({
      rootDir: process.cwd(),
      dataFile: process.env.BAITHAK_DATA_FILE || path.join('/tmp', 'baithak-db.json'),
    });
  }
  return instance;
}

export default async function handler(req, res) {
  const app = getApp();
  const rawUrl = req.url || '/';
  // Normalize Vercel rewrite from "/" -> "/api/index.mjs"
  const qIdx = rawUrl.indexOf('?');
  const pathname = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
  const search = qIdx === -1 ? '' : rawUrl.slice(qIdx);
  if (pathname === '/api/index.mjs' || pathname === '/api/index') {
    req.url = '/' + search;
  }
  return app.handler(req, res);
}
