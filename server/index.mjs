import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { STATUS } from '../lib/data.mjs';
import {
  getPlan,
  getAllPast,
  getAllTopics,
  getSelectedTopic,
  matchCoHosts,
  getAllVenues,
  checkVenue,
  buildRunSheet,
  checkKarachiDate,
  checkTopicOverlap,
  computeReadiness,
  computeSessionAnalytics,
} from '../lib/engine.mjs';
import { buildOutreachPack } from '../lib/outreach.mjs';
import {
  generateICS,
  generateMarkdownBrief,
  generatePrintableRunSheetHTML,
  generateVenuesCSV,
  generateRsvpsCSV,
  createSafePublicSnapshot,
} from '../lib/export.mjs';
import { createStore } from './store.mjs';
import {
  getRsvpSummary,
  registerRsvp,
  updateRsvpCheckIn,
  cancelRsvp,
  archiveCurrentSession,
  getOutreachReminders,
} from './lifecycle.mjs';
import {
  getAIProviderStatus,
  suggestTopics,
  searchKarachiVenues,
  verifySpeakerLink,
  checkOfficialSiteSync,
  handleClaudeSample,
} from './intelligence.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
};

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function loadDotEnv(rootDir = DEFAULT_ROOT_DIR) {
  const envPath = path.join(rootDir, '.env');
  let raw = '';
  try {
    raw = fs.readFileSync(envPath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return;
    return;
  }

  for (const rawLine of raw.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const line = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;

    const key = line.slice(0, eqIdx).trim();
    if (!key || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    if (process.env[key] !== undefined) continue;

    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    } else {
      const commentIdx = value.indexOf(' #');
      if (commentIdx !== -1) value = value.slice(0, commentIdx).trim();
    }
    process.env[key] = value;
  }
}

export function readJsonBody(req, maxBytes = 1_048_576) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        settled = true;
        reject(httpError(413, `Request body exceeds ${maxBytes} bytes`));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(httpError(400, 'Invalid JSON body'));
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-Actor');
}

function sendJson(res, statusCode, data) {
  const payload = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function sendText(res, statusCode, contentType, body, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    ...extraHeaders,
  });
  res.end(body);
}

function buildSessionContext(mem) {
  const plan = getPlan(mem);
  const { topic } = getSelectedTopic(mem);
  const venues = getAllVenues(mem);
  const rawVenue = plan.venue ? venues.find((v) => v.id === plan.venue) || null : null;
  const venue = rawVenue
    ? {
        ...rawVenue,
        name: rawVenue.name || rawVenue.n,
        area: rawVenue.area || rawVenue.a,
        status:
          rawVenue.status ||
          (rawVenue.st === 2
            ? 'confirmed'
            : rawVenue.st === 1
              ? 'asked'
              : rawVenue.st === 3
                ? 'declined'
                : rawVenue.last
                  ? 'used'
                  : 'not_asked'),
      }
    : null;
  const speaker = plan.speaker ? mem?.speakers?.[plan.speaker] || null : null;
  const cohost = plan.cohost ? mem?.speakers?.[plan.cohost] || { name: plan.cohost } : null;
  const runSheet = buildRunSheet(topic, plan).map((item) => ({
    ...item,
    start: item.startClock,
    mins: item.minutes,
    title: item.label,
  }));
  const venueChecks = rawVenue
    ? checkVenue(rawVenue, plan).map(([state, label]) => ({ state, label }))
    : [];
  const rsvpSummary = getRsvpSummary(mem);
  const readiness = computeReadiness(mem);

  return {
    plan,
    topic,
    venue,
    speaker,
    cohost,
    runSheet,
    venueChecks,
    rsvpSummary,
    readiness,
  };
}

function mapVenuesForCsv(mem) {
  return getAllVenues(mem).map((v) => ({
    ...v,
    name: v.name || v.n || '',
    area: v.area || v.a || '',
    kind: v.kind || v.k || '',
    status: v.status || STATUS[v.st || 0] || '',
    capacity: v.capacity ?? v.cap ?? '',
    lastUsed: v.lastUsed || v.last || '',
    note: v.note || v.x || '',
    sourceUrl: v.sourceUrl || v.u || '',
  }));
}

function resolveTopicForRequest(mem, topicId) {
  if (topicId) {
    const found = getAllTopics(mem).find((t) => t.id === topicId);
    if (found) return found;
  }
  return getSelectedTopic(mem).topic;
}

function isBlockedStaticPath(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  const segments = normalized.split('/').filter(Boolean);
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg === '..' || seg === '.git' || seg === '.env' || seg.startsWith('.env.')) {
      return true;
    }
    if (i === 0 && seg === 'data') {
      return true;
    }
  }
  return false;
}

function serveStatic(req, res, url, rootDir) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    throw httpError(405, 'Method not allowed');
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(url.pathname);
  } catch {
    throw httpError(400, 'Malformed URL path');
  }

  if (decodedPath.includes('\0') || decodedPath.includes('..')) {
    throw httpError(403, 'Forbidden');
  }

  const relPath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  if (isBlockedStaticPath(relPath)) {
    throw httpError(403, 'Forbidden');
  }

  const rootResolved = path.resolve(rootDir);
  const filePath = path.resolve(rootResolved, relPath);
  if (filePath !== rootResolved && !filePath.startsWith(rootResolved + path.sep)) {
    throw httpError(403, 'Forbidden');
  }

  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    throw httpError(404, 'Not found');
  }
  if (!stat.isFile()) {
    throw httpError(404, 'Not found');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  const isRootHtml = decodedPath === '/' || decodedPath === '/index.html';
  if (isRootHtml && url.searchParams.get('raw') !== '1') {
    const html = fs.readFileSync(filePath, 'utf8');
    const injection =
      '<script src="/public/baithak-bridge.js"></script><script src="/public/baithak-sdk.js"></script>';
    const body = /<\/head>/i.test(html)
      ? html.replace(/<\/head>/i, `${injection}</head>`)
      : `${injection}${html}`;
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  const content = fs.readFileSync(filePath);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': content.length,
  });
  res.end(req.method === 'HEAD' ? undefined : content);
}

export function createAppServer({
  port,
  host,
  dataFile,
  rootDir = DEFAULT_ROOT_DIR,
} = {}) {
  loadDotEnv(rootDir);

  const resolvedPort = port ?? (Number(process.env.PORT) || 8765);
  const resolvedHost = host ?? (process.env.HOST || '127.0.0.1');
  const resolvedDataFile = dataFile ?? path.join(rootDir, 'data', 'db.json');

  const store = createStore(resolvedDataFile);

  async function handleRequest(req, res) {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();
    const actor = String(req.headers['x-actor'] || 'organiser').trim() || 'organiser';
    const isPublic = url.searchParams.get('mode') === 'public';

    if (!pathname.startsWith('/api/')) {
      serveStatic(req, res, url, rootDir);
      return;
    }

    if (method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        clients: store.getClientCount(),
        ai: getAIProviderStatus(),
        version: store.getAll().version,
        time: new Date().toISOString(),
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/events') {
      store.subscribeSSE(req, res, { includePrivate: !isPublic });
      return;
    }

    if (method === 'GET' && pathname === '/api/db') {
      sendJson(res, 200, store.getAll({ includePrivate: !isPublic }));
      return;
    }

    const dbColMatch = pathname.match(/^\/api\/db\/([^/]+)$/);
    if (method === 'GET' && dbColMatch) {
      const col = decodeURIComponent(dbColMatch[1]);
      const docs = store.getCollection(col);
      if (isPublic && col === 'speakers') {
        sendJson(res, 200, { col, docs: {} });
        return;
      }
      if (isPublic && col === 'rsvps') {
        const sanitized = store.getAll({ includePrivate: false }).collections.rsvps;
        sendJson(res, 200, { col, docs: sanitized });
        return;
      }
      sendJson(res, 200, { col, docs });
      return;
    }

    const dbDocMatch = pathname.match(/^\/api\/db\/([^/]+)\/([^/]+)$/);
    if (dbDocMatch) {
      const col = decodeURIComponent(dbDocMatch[1]);
      const id = decodeURIComponent(dbDocMatch[2]);
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        store.setDoc(col, id, body, actor);
        sendJson(res, 200, { ok: true, col, id, version: store.getAll().version });
        return;
      }
      if (method === 'DELETE') {
        store.deleteDoc(col, id, actor);
        sendJson(res, 200, { ok: true, col, id, version: store.getAll().version });
        return;
      }
    }

    const voteMatch = pathname.match(/^\/api\/votes\/([^/]+)$/);
    if (method === 'POST' && voteMatch) {
      const topicId = decodeURIComponent(voteMatch[1]);
      const body = await readJsonBody(req);
      const result = store.voteTopic(topicId, { actor, ...(body || {}) });
      sendJson(res, 200, result);
      return;
    }

    if (method === 'POST' && pathname === '/api/claude/sample') {
      const body = await readJsonBody(req);
      const result = await handleClaudeSample({
        prompt: body?.prompt,
        webSearch: Boolean(body?.webSearch),
        mem: store.getAll().collections,
      });
      sendJson(res, 200, result);
      return;
    }

    if (method === 'GET' && pathname === '/api/readiness') {
      sendJson(res, 200, computeReadiness(store.getAll().collections));
      return;
    }

    if (method === 'GET' && pathname === '/api/analytics') {
      const mem = store.getAll().collections;
      sendJson(res, 200, {
        ...computeSessionAnalytics(mem),
        rsvp: getRsvpSummary(mem),
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/date-check') {
      const mem = store.getAll().collections;
      const plan = getPlan(mem);
      const dateStr = url.searchParams.get('date') || plan.date;
      const timeStr = url.searchParams.get('time') || plan.time;
      sendJson(res, 200, checkKarachiDate(dateStr, timeStr, getAllPast(mem)));
      return;
    }

    if (method === 'POST' && pathname === '/api/topics/suggest') {
      const body = await readJsonBody(req);
      const mem = store.getAll().collections;
      const suggestions = await suggestTopics({ mem, count: body?.count || 3 });
      sendJson(res, 200, suggestions);
      return;
    }

    if (method === 'POST' && pathname === '/api/topics/overlap') {
      const body = await readJsonBody(req);
      const mem = store.getAll().collections;
      sendJson(res, 200, checkTopicOverlap(body?.title || '', getAllPast(mem)));
      return;
    }

    if (method === 'POST' && pathname === '/api/speakers/verify-link') {
      const body = await readJsonBody(req);
      const mem = store.getAll().collections;
      const topic = resolveTopicForRequest(mem, body?.topicId);
      const result = await verifySpeakerLink({ url: body?.url, topic });
      sendJson(res, 200, result);
      return;
    }

    if (method === 'GET' && pathname === '/api/speakers/cohost-match') {
      const mem = store.getAll().collections;
      const topic = resolveTopicForRequest(mem, url.searchParams.get('topicId'));
      sendJson(res, 200, {
        topicId: topic.id,
        matches: matchCoHosts(mem.speakers || {}, topic),
      });
      return;
    }

    if (method === 'POST' && pathname === '/api/venues/search') {
      const body = await readJsonBody(req);
      const mem = store.getAll().collections;
      const results = await searchKarachiVenues({
        area: body?.area || '',
        seats: body?.seats || getPlan(mem).seats,
        existingNames: getAllVenues(mem).map((v) => v.n),
      });
      sendJson(res, 200, results);
      return;
    }

    if (method === 'GET' && pathname === '/api/venues/reminders') {
      const mem = store.getAll().collections;
      sendJson(res, 200, getOutreachReminders(mem));
      return;
    }

    if (method === 'GET' && pathname === '/api/outreach') {
      const mem = store.getAll().collections;
      const ctx = buildSessionContext(mem);
      sendJson(res, 200, buildOutreachPack(ctx));
      return;
    }

    if (method === 'GET' && pathname === '/api/rsvps') {
      const mem = store.getAll().collections;
      const rsvpsMap = isPublic
        ? store.getAll({ includePrivate: false }).collections.rsvps
        : mem.rsvps || {};
      sendJson(res, 200, {
        summary: getRsvpSummary(mem),
        items: Object.values(rsvpsMap),
      });
      return;
    }

    if (method === 'POST' && pathname === '/api/rsvps') {
      const body = await readJsonBody(req);
      const result = registerRsvp(store, body || {});
      sendJson(res, 201, result);
      return;
    }

    const rsvpCheckinMatch = pathname.match(/^\/api\/rsvps\/([^/]+)\/checkin$/);
    if (method === 'PATCH' && rsvpCheckinMatch) {
      const id = decodeURIComponent(rsvpCheckinMatch[1]);
      const body = await readJsonBody(req);
      sendJson(res, 200, updateRsvpCheckIn(store, id, body?.checkedIn));
      return;
    }

    const rsvpDeleteMatch = pathname.match(/^\/api\/rsvps\/([^/]+)$/);
    if (method === 'DELETE' && rsvpDeleteMatch) {
      const id = decodeURIComponent(rsvpDeleteMatch[1]);
      sendJson(res, 200, cancelRsvp(store, id));
      return;
    }

    if (method === 'POST' && pathname === '/api/sessions/archive') {
      const body = await readJsonBody(req);
      sendJson(res, 200, archiveCurrentSession(store, { actor, ...(body || {}) }));
      return;
    }

    if (method === 'GET' && pathname === '/api/baithak/sync') {
      const mem = store.getAll().collections;
      const result = await checkOfficialSiteSync(getAllPast(mem));
      sendJson(res, 200, result);
      return;
    }

    if (method === 'GET' && pathname === '/api/export/ics') {
      const ctx = buildSessionContext(store.getAll().collections);
      sendText(res, 200, 'text/calendar; charset=utf-8', generateICS(ctx), {
        'Content-Disposition': 'attachment; filename="ai-baithak-session.ics"',
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/export/brief.md') {
      const ctx = buildSessionContext(store.getAll().collections);
      sendText(res, 200, 'text/markdown; charset=utf-8', generateMarkdownBrief(ctx));
      return;
    }

    if (method === 'GET' && pathname === '/api/export/runsheet.html') {
      const ctx = buildSessionContext(store.getAll().collections);
      sendText(res, 200, 'text/html; charset=utf-8', generatePrintableRunSheetHTML(ctx));
      return;
    }

    if (method === 'GET' && pathname === '/api/export/venues.csv') {
      const mem = store.getAll().collections;
      sendText(res, 200, 'text/csv; charset=utf-8', generateVenuesCSV(mapVenuesForCsv(mem)));
      return;
    }

    if (method === 'GET' && pathname === '/api/export/rsvps.csv') {
      const mem = store.getAll().collections;
      sendText(
        res,
        200,
        'text/csv; charset=utf-8',
        generateRsvpsCSV(Object.values(mem.rsvps || {}))
      );
      return;
    }

    if (method === 'GET' && pathname === '/api/export/snapshot.json') {
      const mem = store.getAll().collections;
      sendJson(res, 200, createSafePublicSnapshot(mem));
      return;
    }

    if (method === 'POST' && pathname === '/api/import') {
      const body = await readJsonBody(req);
      const result = store.importData(body?.data || body, {
        merge: body?.merge !== false,
        actor,
      });
      sendJson(res, 200, result);
      return;
    }

    if (method === 'GET' && pathname === '/api/activity') {
      sendJson(res, 200, {
        items: store.getActivity(Number(url.searchParams.get('limit')) || 30),
      });
      return;
    }

    throw httpError(404, `Route not found: ${method} ${pathname}`);
  }

  const wrappedHandler = (req, res) => {
    return handleRequest(req, res).catch((err) => {
      if (res.headersSent) {
        try {
          res.end();
        } catch {
          // ignore
        }
        return;
      }
      const statusCode = Number(err?.statusCode) || 500;
      sendJson(res, statusCode, { error: err?.message || 'Internal server error' });
    });
  };

  const server = http.createServer(wrappedHandler);

  function start() {
    return new Promise((resolve, reject) => {
      const onError = (err) => {
        server.off('listening', onListening);
        reject(err);
      };
      const onListening = () => {
        server.off('error', onError);
        const addr = server.address();
        const boundPort = typeof addr === 'object' && addr ? addr.port : resolvedPort;
        const boundHost = typeof addr === 'object' && addr ? addr.address : resolvedHost;
        const displayHost = boundHost === '::' || boundHost === '0.0.0.0' ? '127.0.0.1' : boundHost;
        resolve({
          port: boundPort,
          host: boundHost,
          url: `http://${displayHost}:${boundPort}`,
        });
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(resolvedPort, resolvedHost);
    });
  }

  function stop() {
    store.close();
    return new Promise((resolve) => {
      if (!server.listening) {
        resolve();
        return;
      }
      server.close(() => resolve());
    });
  }

  return { server, store, handler: wrappedHandler, start, stop };
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const app = createAppServer();
  app
    .start()
    .then(({ url }) => {
      const ai = getAIProviderStatus();
      console.log(`AI Baithak server listening at ${url} (AI provider: ${ai.mode})`);
    })
    .catch((err) => {
      console.error('Failed to start AI Baithak server:', err);
      process.exit(1);
    });
}
