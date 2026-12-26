import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createAppServer } from '../server/index.mjs';

const dataFile = path.join(os.tmpdir(), `baithak-smoke-${Date.now()}.json`);
let app = null;

function logPass(step, detail = '') {
  console.log(`PASS [${step}]${detail ? `: ${detail}` : ''}`);
}

async function fetchJson(baseUrl, route, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  let body = opts.body;
  if (body !== undefined && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${route}`, {
    ...opts,
    headers,
    body,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, ok: res.ok, json, text, headers: res.headers };
}

async function run() {
  try {
    app = await createAppServer({
      port: 0,
      host: '127.0.0.1',
      dataFile,
    });
    if (!app.server?.listening && typeof app.start === 'function') {
      await app.start();
    }

    const addr = app.server?.address?.();
    const port = app.port || (typeof addr === 'object' && addr ? addr.port : null);
    assert.ok(port, 'Server must bind to an ephemeral port');
    const baseUrl = app.url || `http://127.0.0.1:${port}`;

    // 1. GET / injects bridge & sdk while disk index.html remains untouched
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('baithak-bridge.js'), 'GET / must include baithak-bridge.js');
    assert.ok(homeHtml.includes('baithak-sdk.js'), 'GET / must include baithak-sdk.js');
    const diskHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    assert.equal(diskHtml.includes('baithak-bridge.js'), false, 'Disk index.html must NOT contain baithak-bridge.js');
    logPass('1', 'GET / injects bridge + SDK; disk index.html untouched');

    // 2. GET /api/health -> ok: true
    const health = await fetchJson(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json?.ok, true);
    logPass('2', 'GET /api/health -> ok: true');

    // 3. PUT / GET / DELETE /api/db/topics/t1
    const topicDoc = {
      id: 't1',
      t: 'Smoke Test Topic',
      d: 'Hands-on smoke test topic for Karachi builders.',
      why: 'Verifies DB CRUD persistence.',
      l: 2,
      r: [4, 5, 3, 4],
      must: ['Req A', 'Req B', 'Req C'],
      good: ['Bonus A'],
      ask: ['Question A'],
    };
    const putTopic = await fetchJson(baseUrl, '/api/db/topics/t1', { method: 'PUT', body: topicDoc });
    assert.equal(putTopic.status, 200);

    const getTopics = await fetchJson(baseUrl, '/api/db/topics');
    assert.equal(getTopics.status, 200);
    const topicFound = getTopics.json?.docs?.t1 ?? getTopics.json?.t1;
    assert.equal(topicFound?.t, 'Smoke Test Topic');

    const delTopic = await fetchJson(baseUrl, '/api/db/topics/t1', { method: 'DELETE' });
    assert.equal(delTopic.status, 200);

    const getTopicsAfter = await fetchJson(baseUrl, '/api/db/topics');
    assert.equal(getTopicsAfter.status, 200);
    assert.equal(getTopicsAfter.json?.docs?.t1 ?? getTopicsAfter.json?.t1, undefined);
    logPass('3', 'PUT/GET/DELETE /api/db/topics/t1');

    // 4. POST /api/votes/whatsapp deduplication
    const vote1 = await fetchJson(baseUrl, '/api/votes/whatsapp', {
      method: 'POST',
      body: { delta: 1, voterId: 'v1' },
    });
    assert.equal(vote1.status, 200);
    assert.equal(vote1.json?.votes, 1);
    assert.equal(vote1.json?.applied, true);

    const vote2 = await fetchJson(baseUrl, '/api/votes/whatsapp', {
      method: 'POST',
      body: { delta: 1, voterId: 'v1' },
    });
    assert.equal(vote2.status, 200);
    assert.equal(vote2.json?.votes, 1);
    assert.equal(vote2.json?.applied, false);
    assert.equal(vote2.json?.duplicate, true);
    logPass('4', 'POST /api/votes/whatsapp increments once and deduplicates');

    // 5. Live SSE GET /api/events receives initial snapshot and live doc push
    const sseController = new AbortController();
    const sseTimeout = setTimeout(() => sseController.abort(), 8000);
    try {
      const sseRes = await fetch(`${baseUrl}/api/events`, { signal: sseController.signal });
      assert.equal(sseRes.status, 200);
      assert.ok((sseRes.headers.get('content-type') || '').includes('text/event-stream'));

      const reader = sseRes.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let gotSnapshot = false;
      let gotDoc = false;
      let triggeredPut = false;

      while (!gotDoc) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sepIndex;
        while ((sepIndex = buffer.indexOf('\n\n')) !== -1) {
          const rawEvent = buffer.slice(0, sepIndex);
          buffer = buffer.slice(sepIndex + 2);
          if (!rawEvent.trim() || rawEvent.startsWith(':')) continue;

          let eventName = 'message';
          const dataLines = [];
          for (const line of rawEvent.split(/\r?\n/)) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          const payload = dataLines.length ? JSON.parse(dataLines.join('\n')) : null;

          if (eventName === 'snapshot') {
            assert.ok(payload && typeof payload === 'object');
            gotSnapshot = true;
            if (!triggeredPut) {
              triggeredPut = true;
              const putPlan = await fetchJson(baseUrl, '/api/db/plan/current', {
                method: 'PUT',
                body: { date: '2027-04-11', time: '14:00', len: 150, seats: 40, topic: 'whatsapp' },
              });
              assert.equal(putPlan.status, 200);
            }
          } else if (eventName === 'doc') {
            const col = payload?.col || payload?.collection;
            if (col === 'plan' && payload?.id === 'current') {
              assert.equal(payload?.data?.topic, 'whatsapp');
              gotDoc = true;
              break;
            }
          }
        }
      }

      assert.ok(gotSnapshot, 'SSE must emit initial snapshot event');
      assert.ok(gotDoc, 'SSE must emit live doc event on PUT /api/db/plan/current');
    } finally {
      clearTimeout(sseTimeout);
      sseController.abort();
    }
    logPass('5', 'SSE /api/events receives initial snapshot and live doc push');

    // 6. POST /api/claude/sample for topics and Karachi venues
    const sampleTopics = await fetchJson(baseUrl, '/api/claude/sample', {
      method: 'POST',
      body: { prompt: 'Suggest 3 new session topics' },
    });
    assert.equal(sampleTopics.status, 200);
    assert.ok(Array.isArray(sampleTopics.json), 'Topics sample must return an array');
    assert.equal(sampleTopics.json.length, 3, 'Topics sample must return 3 topics');

    const sampleVenues = await fetchJson(baseUrl, '/api/claude/sample', {
      method: 'POST',
      body: { prompt: 'Search venues in Karachi', webSearch: true },
    });
    assert.equal(sampleVenues.status, 200);
    assert.ok(Array.isArray(sampleVenues.json) && sampleVenues.json.length > 0, 'Venue sample must return venues');
    assert.ok(sampleVenues.json.every((v) => v.cap === 0), 'Every returned venue must have cap === 0');
    logPass('6', 'POST /api/claude/sample returns 3 topics and cap===0 Karachi venues');

    // 7. Readiness, analytics, and Ramadan date check
    const readiness = await fetchJson(baseUrl, '/api/readiness');
    assert.equal(readiness.status, 200);
    assert.equal(typeof readiness.json?.score, 'number');
    assert.ok(Array.isArray(readiness.json?.blockers));

    const analytics = await fetchJson(baseUrl, '/api/analytics');
    assert.equal(analytics.status, 200);
    assert.ok(analytics.json?.totalSessions >= 10);

    const dateCheck = await fetchJson(baseUrl, '/api/date-check?date=2027-02-14&time=14:00');
    assert.equal(dateCheck.status, 200);
    assert.ok(
      Array.isArray(dateCheck.json?.warnings) &&
        dateCheck.json.warnings.some((w) => w.code === 'ramadan_eid_fitr' || /ramadan/i.test(w.message)),
      '2027-02-14 must trigger a Ramadan warning'
    );
    logPass('7', 'Readiness, analytics, and Ramadan date-check');

    // 8. Complementary speakers co-host matching
    const baseBasics = { u_0: 2, u_1: 2, u_2: 2, u_3: 2, u_4: 2 };
    const putSp1 = await fetchJson(baseUrl, '/api/db/speakers/sp1', {
      method: 'PUT',
      body: {
        id: 'sp1',
        name: 'Ayesha Builder',
        s: { whatsapp_0: 2, whatsapp_1: 0, whatsapp_2: 2, ...baseBasics },
      },
    });
    assert.equal(putSp1.status, 200);

    const putSp2 = await fetchJson(baseUrl, '/api/db/speakers/sp2', {
      method: 'PUT',
      body: {
        id: 'sp2',
        name: 'Bilal Operator',
        s: { whatsapp_0: 0, whatsapp_1: 2, whatsapp_2: 2, ...baseBasics },
      },
    });
    assert.equal(putSp2.status, 200);

    const cohostRes = await fetchJson(baseUrl, '/api/speakers/cohost-match?topicId=whatsapp');
    assert.equal(cohostRes.status, 200);
    const matches = Array.isArray(cohostRes.json) ? cohostRes.json : cohostRes.json?.matches || [];
    assert.ok(matches.some((m) => m.combinedReady === true), 'Expected a combinedReady: true co-host match');
    logPass('8', 'Co-host matching finds combinedReady: true pair');

    // 9. SSRF protection on speaker link verification
    const ssrfRes = await fetchJson(baseUrl, '/api/speakers/verify-link', {
      method: 'POST',
      body: { url: 'http://127.0.0.1:8765' },
    });
    assert.equal(ssrfRes.status, 400, 'Localhost URL must be blocked with HTTP 400');
    logPass('9', 'SSRF blocked on http://127.0.0.1:8765 (HTTP 400)');

    // 10. RSVP waitlist + auto-promote
    const setSeats1 = await fetchJson(baseUrl, '/api/db/plan/current', {
      method: 'PUT',
      body: { date: '2027-04-11', time: '14:00', len: 150, seats: 1, venue: '', topic: 'whatsapp' },
    });
    assert.equal(setSeats1.status, 200);

    const rsvp1 = await fetchJson(baseUrl, '/api/rsvps', {
      method: 'POST',
      body: { name: 'First Attendee', skillLevel: 1, hasLaptop: true, contact: 'first@example.com' },
    });
    assert.equal(rsvp1.status === 200 || rsvp1.status === 201, true);
    assert.equal(rsvp1.json?.rsvp?.status, 'confirmed');

    const rsvp2 = await fetchJson(baseUrl, '/api/rsvps', {
      method: 'POST',
      body: { name: 'Second Attendee', skillLevel: 2, hasLaptop: false, contact: 'second@example.com' },
    });
    assert.equal(rsvp2.status === 200 || rsvp2.status === 201, true);
    assert.equal(rsvp2.json?.rsvp?.status, 'waitlist');

    const cancel1 = await fetchJson(baseUrl, `/api/rsvps/${encodeURIComponent(rsvp1.json.rsvp.id)}`, {
      method: 'DELETE',
    });
    assert.equal(cancel1.status, 200);
    assert.equal(cancel1.json?.promotedRsvp?.id, rsvp2.json.rsvp.id);
    assert.equal(cancel1.json?.promotedRsvp?.status, 'confirmed');

    const rsvpsAfter = await fetchJson(baseUrl, '/api/db/rsvps');
    assert.equal(rsvpsAfter.status, 200);
    const promotedDoc = rsvpsAfter.json?.docs?.[rsvp2.json.rsvp.id] ?? rsvpsAfter.json?.[rsvp2.json.rsvp.id];
    assert.equal(promotedDoc?.status, 'confirmed');
    logPass('10', 'RSVP waitlist and auto-promotion verified');

    // 11. GET /api/outreach returns all 9 keys and wa.me links
    const outreach = await fetchJson(baseUrl, '/api/outreach');
    assert.equal(outreach.status, 200);
    const expectedKeys = [
      'venueRequest',
      'venueFollowUp',
      'speakerInvite',
      'cohostInvite',
      'whatsappAnnouncement',
      'romanUrduAnnouncement',
      'linkedinPost',
      'xThread',
      'postSessionThankYou',
    ];
    for (const key of expectedKeys) {
      const entry = outreach.json?.[key];
      assert.ok(entry && typeof entry.text === 'string', `Missing outreach key: ${key}`);
      assert.ok(
        typeof entry.whatsappUrl === 'string' && entry.whatsappUrl.startsWith('https://wa.me/'),
        `Outreach key ${key} must include a wa.me link`
      );
    }
    logPass('11', 'GET /api/outreach returns all 9 templates with wa.me links');

    // 12. All 6 export endpoints return 200 and snapshot.json strips speakers
    const exportRoutes = [
      '/api/export/ics',
      '/api/export/brief.md',
      '/api/export/runsheet.html',
      '/api/export/venues.csv',
      '/api/export/rsvps.csv',
      '/api/export/snapshot.json',
    ];
    for (const route of exportRoutes) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200, `Export ${route} must return HTTP 200`);
      if (route === '/api/export/snapshot.json') {
        const snap = await res.json();
        assert.equal(snap.publicSafe, true);
        assert.equal(Object.keys(snap.data?.speakers || {}).length, 0, 'snapshot.json must strip speakers');
      } else {
        await res.text();
      }
    }
    logPass('12', 'All 6 exports return 200 and snapshot.json strips speakers');

    // 13. POST /api/sessions/archive
    const archiveRes = await fetchJson(baseUrl, '/api/sessions/archive', {
      method: 'POST',
      body: { actualAttendance: 24, notes: 'Smoke archive entry', resetForNext: false },
    });
    assert.equal(archiveRes.status, 200);
    assert.ok(archiveRes.json?.archived?.id, 'Archive response must include archived.id');
    assert.equal(archiveRes.json?.archived?.actualAttendance, 24);
    logPass('13', 'POST /api/sessions/archive archived session cleanly');

    // 14. No public view may reveal contacts, speakers or team notes
    const secrets = ['private@example.com', 'Private Speaker', 'Private note'];
    const put = (route, body, method = 'PUT') => fetchJson(baseUrl, route, { method, body });
    const feedAbort = new AbortController();
    const feed = await fetch(`${baseUrl}/api/events?mode=public`, { signal: feedAbort.signal });
    let feedText = '';
    const feedDone = (async () => {
      const decoder = new TextDecoder();
      for await (const chunk of feed.body) {
        feedText += decoder.decode(chunk, { stream: true });
        if (feedText.includes('FEED_END')) return;
      }
    })();
    await put('/api/rsvps', { name: 'Public Name', contact: secrets[0] }, 'POST');
    await put('/api/db/speakers/private1', { name: secrets[1], about: 'x' });
    await put('/api/db/plan/current', { topic: 'whatsapp', speaker: 'private1', venue: 'colabs', seats: 5 });
    await put('/api/sessions/archive', { notes: secrets[2] }, 'POST');
    await put('/api/db/plan/feedend', { marker: 'FEED_END' });
    let feedTimer;
    await Promise.race([
      feedDone,
      new Promise((_, reject) => {
        feedTimer = setTimeout(() => reject(new Error('Public feed did not deliver in time')), 5000);
      }),
    ]).finally(() => clearTimeout(feedTimer));
    feedAbort.abort();

    const privateText = await (await fetch(`${baseUrl}/api/db`)).text();
    for (const secret of secrets) assert.ok(privateText.includes(secret), `Test data missing: ${secret}`);

    const publicRoutes = [
      '/api/export/snapshot.json',
      '/api/export/rsvps.csv',
      '/api/rsvps?mode=public',
      '/api/db?mode=public',
      ...['speakers', 'rsvps', 'archive', 'venues', 'activity'].map((c) => `/api/db/${c}?mode=public`),
    ];
    const publicViews = [['/api/events?mode=public', feedText]];
    for (const route of publicRoutes) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200, `${route} must return HTTP 200`);
      publicViews.push([route, await res.text()]);
    }
    for (const [route, text] of publicViews) {
      for (const secret of secrets) assert.equal(text.includes(secret), false, `${route} leaks "${secret}"`);
    }
    assert.ok(publicViews[1][1].includes('Public Name'), 'Snapshot must still list attendees by name');
    logPass('14', 'Public views hide contacts, speakers and team notes');

    // 15. Every SDK method must call an address the server has, and get the expected shape back
    const sdkWindow = {};
    vm.runInNewContext(fs.readFileSync(new URL('../public/baithak-sdk.js', import.meta.url), 'utf8'), {
      window: sdkWindow,
      fetch: (url, init) => fetch(`${baseUrl}${url}`, init),
      encodeURIComponent,
    });
    const sdk = sdkWindow.BaithakAPI;
    const sdkRsvp = await sdk.registerRsvp({ name: 'SDK Attendee' });
    const sdkCalls = {
      health: [[], 'ok'],
      getState: [[], 'collections'],
      getReadiness: [[], 'score'],
      getAnalytics: [[], 'rsvp'],
      getActivity: [[5], 'items'],
      checkDate: [['2027-02-14', '14:00'], 'warnings'],
      suggestTopics: [[1], null],
      checkTopicOverlap: [['Build an agent'], null],
      voteTopic: [['quiz', 1, 'sdk-voter'], 'votes'],
      verifySpeakerLink: [['http://127.0.0.1/', 'quiz'], 'blocked'],
      getCoHostMatches: [['quiz'], 'matches'],
      searchVenues: [[{ area: 'Saddar', seats: 40 }], null],
      getOutreachReminders: [[], 'flagged'],
      getOutreachPack: [[], 'venueRequest'],
      getRsvps: [[], 'items'],
      registerRsvp: [[{ name: 'SDK Attendee 2' }], 'rsvp'],
      checkInRsvp: [[sdkRsvp.rsvp.id, true], 'rsvp'],
      cancelRsvp: [[sdkRsvp.rsvp.id], 'summary'],
      archiveSession: [[{ notes: 'SDK' }], 'archived'],
      checkOfficialSiteSync: [[], 'upToDate'],
      importBackup: [[{ topics: {} }, true], 'collections'],
    };
    const untested = Object.keys(sdk).filter(
      (k) => typeof sdk[k] === 'function' && k !== 'subscribe' && !sdkCalls[k]
    );
    assert.deepEqual(untested, [], 'Add new SDK methods to this check');
    for (const [name, [args, expected]] of Object.entries(sdkCalls)) {
      if (expected === 'blocked') {
        await assert.rejects(sdk[name](...args), (err) => !/route not found/i.test(err.message), `${name}: wrong address`);
        continue;
      }
      const reply = await sdk[name](...args).catch((err) => assert.fail(`${name}: ${err.message}`));
      if (expected) assert.ok(expected in reply, `${name} reply must include "${expected}"`);
    }
    assert.equal((await sdk.checkDate('2027-02-14', '14:00')).date, '2027-02-14');
    logPass('15', 'Every SDK method reaches a real endpoint');

    console.log('ALL SMOKE CHECKS PASSED (15/15)');
  } finally {
    if (app && typeof app.stop === 'function') {
      await app.stop();
    }
    fs.rmSync(dataFile, { force: true });
    fs.rmSync(`${dataFile}.tmp`, { force: true });
  }
}

run().then(
  () => process.exit(0),
  (err) => {
    console.error('SMOKE TEST FAILED:', err);
    process.exit(1);
  }
);
