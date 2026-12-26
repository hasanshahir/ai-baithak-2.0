import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ALLOWED_COLLECTIONS = [
  'plan',
  'topics',
  'venues',
  'speakers',
  'rsvps',
  'archive',
  'activity',
];

const ALLOWED_SET = new Set(ALLOWED_COLLECTIONS);
const MAX_ACTIVITY = 100;
const PRIVATE_RSVP_FIELDS = ['email', 'phone', 'contact'];

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function emptyCollections() {
  const cols = {};
  for (const c of ALLOWED_COLLECTIONS) cols[c] = {};
  return cols;
}

function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  return JSON.parse(JSON.stringify(obj));
}

function stripPrivateRsvp(doc) {
  if (!doc || typeof doc !== 'object') return doc;
  const copy = deepClone(doc);
  for (const field of PRIVATE_RSVP_FIELDS) {
    delete copy[field];
  }
  return copy;
}

function sanitizeCollections(collections, includePrivate) {
  const cloned = deepClone(collections);
  if (includePrivate) return cloned;
  cloned.speakers = {};
  if (cloned.rsvps && typeof cloned.rsvps === 'object') {
    for (const [id, doc] of Object.entries(cloned.rsvps)) {
      cloned.rsvps[id] = stripPrivateRsvp(doc);
    }
  }
  return cloned;
}

export function createStore(dataFilePath) {
  const state = {
    version: 1,
    collections: emptyCollections(),
    voterVotes: {},
  };

  const sseClients = new Set();

  function load() {
    if (!dataFilePath) return;
    try {
      const raw = fs.readFileSync(dataFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (Number.isInteger(parsed.version) && parsed.version > 0) {
          state.version = parsed.version;
        }
        const cols = parsed.collections && typeof parsed.collections === 'object' ? parsed.collections : {};
        for (const c of ALLOWED_COLLECTIONS) {
          if (cols[c] && typeof cols[c] === 'object' && !Array.isArray(cols[c])) {
            state.collections[c] = cols[c];
          }
        }
        if (parsed.voterVotes && typeof parsed.voterVotes === 'object' && !Array.isArray(parsed.voterVotes)) {
          state.voterVotes = parsed.voterVotes;
        }
      }
    } catch (err) {
      if (err && err.code === 'ENOENT') return;
      throw err;
    }
  }

  function persist() {
    if (!dataFilePath) return;
    const dir = path.dirname(dataFilePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${dataFilePath}.tmp`;
    const serialized = JSON.stringify(state, null, 2);
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    try {
      fs.renameSync(tmpPath, dataFilePath);
    } catch (err) {
      // Windows rename can occasionally fail if target is locked; fallback to copy + unlink
      if (err && (err.code === 'EPERM' || err.code === 'EACCES' || err.code === 'EEXIST')) {
        fs.copyFileSync(tmpPath, dataFilePath);
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // ignore cleanup failure
        }
      } else {
        throw err;
      }
    }
  }

  function validateCollection(col) {
    if (typeof col !== 'string' || !ALLOWED_SET.has(col)) {
      throw httpError(400, `Invalid collection: ${String(col)}`);
    }
  }

  function validateId(id) {
    if (typeof id !== 'string' || !id.trim()) {
      throw httpError(400, 'Document id must be a non-empty string');
    }
  }

  function appendActivity(action, col, id, actor = 'organiser', detail = null) {
    if (col === 'activity') return;
    const actId = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const entry = {
      id: actId,
      ts: new Date().toISOString(),
      action,
      col,
      docId: id ?? null,
      actor: actor || 'organiser',
      version: state.version,
    };
    if (detail !== null && detail !== undefined) {
      entry.detail = detail;
    }
    state.collections.activity[actId] = entry;

    const keys = Object.keys(state.collections.activity);
    if (keys.length > MAX_ACTIVITY) {
      keys.sort((a, b) => {
        const ta = state.collections.activity[a]?.ts || '';
        const tb = state.collections.activity[b]?.ts || '';
        return ta < tb ? -1 : ta > tb ? 1 : 0;
      });
      const excess = keys.length - MAX_ACTIVITY;
      for (let i = 0; i < excess; i++) {
        delete state.collections.activity[keys[i]];
      }
    }
  }

  function writeSseEvent(res, eventName, payload) {
    try {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch {
      // Client disconnected; cleanup happens on close
    }
  }

  function broadcast(event) {
    for (const client of sseClients) {
      if (!client.includePrivate) {
        if (event.col === 'speakers') continue;
        if (event.type === 'doc' && event.col === 'rsvps') {
          writeSseEvent(client.res, event.type, {
            ...event,
            data: stripPrivateRsvp(event.data),
          });
          continue;
        }
        if (event.type === 'snapshot') {
          writeSseEvent(client.res, 'snapshot', getAll({ includePrivate: false }));
          continue;
        }
      } else if (event.type === 'snapshot') {
        writeSseEvent(client.res, 'snapshot', getAll({ includePrivate: true }));
        continue;
      }
      writeSseEvent(client.res, event.type, event);
    }
  }

  function getAll({ includePrivate = true } = {}) {
    return {
      version: state.version,
      collections: sanitizeCollections(state.collections, includePrivate),
    };
  }

  function getCollection(col) {
    validateCollection(col);
    return { ...state.collections[col] };
  }

  function getDoc(col, id) {
    validateCollection(col);
    if (typeof id !== 'string' || !id) return null;
    const doc = state.collections[col][id];
    return doc === undefined ? null : doc;
  }

  function setDoc(col, id, data, actor = 'organiser') {
    validateCollection(col);
    validateId(id);
    const cloned = deepClone(data);
    state.collections[col][id] = cloned;
    state.version += 1;
    appendActivity('set', col, id, actor);
    persist();
    broadcast({ type: 'doc', col, id, data: cloned, version: state.version });
    return cloned;
  }

  function deleteDoc(col, id, actor = 'organiser') {
    validateCollection(col);
    validateId(id);
    const existed = Object.prototype.hasOwnProperty.call(state.collections[col], id);
    if (existed) {
      delete state.collections[col][id];
    }
    state.version += 1;
    appendActivity('delete', col, id, actor);
    persist();
    broadcast({ type: 'delete', col, id, version: state.version });
    return existed;
  }

  function voteTopic(topicId, { delta = 1, voterId = null, actor = 'organiser' } = {}) {
    validateId(topicId);
    const step = Number(delta);
    if (!Number.isFinite(step) || step === 0) {
      throw httpError(400, 'Vote delta must be a non-zero number');
    }

    if (!state.collections.plan.current || typeof state.collections.plan.current !== 'object') {
      state.collections.plan.current = {};
    }
    if (!state.collections.plan.current.votes || typeof state.collections.plan.current.votes !== 'object') {
      state.collections.plan.current.votes = {};
    }

    const currentVotes = Math.max(0, Number(state.collections.plan.current.votes[topicId]) || 0);
    let applied = false;
    let duplicate = false;
    let nextVotes = currentVotes;

    if (voterId !== null && voterId !== undefined && String(voterId).trim() !== '') {
      const vid = String(voterId).trim();
      if (!state.voterVotes[topicId] || typeof state.voterVotes[topicId] !== 'object') {
        state.voterVotes[topicId] = {};
      }
      const hasVoted = Boolean(state.voterVotes[topicId][vid]);
      if (step > 0) {
        if (hasVoted) {
          duplicate = true;
        } else {
          state.voterVotes[topicId][vid] = true;
          nextVotes = Math.max(0, currentVotes + Math.round(step));
          applied = true;
        }
      } else {
        if (hasVoted) {
          delete state.voterVotes[topicId][vid];
          nextVotes = Math.max(0, currentVotes + Math.round(step));
          applied = true;
        }
      }
    } else {
      nextVotes = Math.max(0, currentVotes + Math.round(step));
      applied = nextVotes !== currentVotes || step > 0;
    }

    if (applied) {
      state.collections.plan.current.votes[topicId] = nextVotes;
      state.version += 1;
      appendActivity('vote', 'plan', 'current', actor, { topicId, delta: step, votes: nextVotes });
      persist();
      broadcast({
        type: 'doc',
        col: 'plan',
        id: 'current',
        data: deepClone(state.collections.plan.current),
        version: state.version,
      });
    }

    return { topicId, votes: nextVotes, applied, duplicate };
  }

  function importData(payload, { merge = true, actor = 'organiser' } = {}) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw httpError(400, 'Import payload must be an object');
    }

    let source = payload;
    if (payload.collections && typeof payload.collections === 'object' && !Array.isArray(payload.collections)) {
      source = payload.collections;
    } else if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
      source = payload.data;
    }

    const keys = Object.keys(source);
    const validKeys = keys.filter((k) => ALLOWED_SET.has(k));
    if (validKeys.length === 0) {
      throw httpError(400, 'Import payload contains no valid collections');
    }

    if (!merge) {
      for (const c of ALLOWED_COLLECTIONS) {
        state.collections[c] = {};
      }
    }

    for (const c of validKeys) {
      const colData = source[c];
      if (!colData || typeof colData !== 'object' || Array.isArray(colData)) {
        throw httpError(400, `Collection "${c}" must be an object map`);
      }
      if (merge) {
        state.collections[c] = { ...state.collections[c], ...deepClone(colData) };
      } else {
        state.collections[c] = deepClone(colData);
      }
    }

    state.version += 1;
    appendActivity('import', 'plan', null, actor, { merge, collections: validKeys });
    persist();
    broadcast({ type: 'snapshot', version: state.version });
    return getAll({ includePrivate: true });
  }

  function getActivity(limit = 30) {
    const cap = Math.max(1, Math.min(MAX_ACTIVITY, Number(limit) || 30));
    return Object.values(state.collections.activity)
      .sort((a, b) => {
        const ta = a?.ts || '';
        const tb = b?.ts || '';
        return ta > tb ? -1 : ta < tb ? 1 : 0;
      })
      .slice(0, cap);
  }

  function subscribeSSE(req, res, { includePrivate = true } = {}) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    const snapshot = getAll({ includePrivate });
    writeSseEvent(res, 'snapshot', snapshot);

    const interval = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        // ignore write errors; close handler cleans up
      }
    }, 20000);
    interval.unref?.();

    const client = { req, res, includePrivate, interval };
    sseClients.add(client);

    req.on('close', () => {
      clearInterval(interval);
      sseClients.delete(client);
    });
  }

  function getClientCount() {
    return sseClients.size;
  }

  function close() {
    for (const client of Array.from(sseClients)) {
      clearInterval(client.interval);
      try {
        client.res.end();
      } catch {
        // ignore
      }
      sseClients.delete(client);
    }
  }

  load();

  return {
    getAll,
    getCollection,
    getDoc,
    setDoc,
    deleteDoc,
    voteTopic,
    importData,
    getActivity,
    subscribeSSE,
    getClientCount,
    close,
  };
}
