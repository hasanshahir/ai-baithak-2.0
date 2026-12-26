# AI Baithak Planner — Server & API Handoff

## 1. Run Locally

```bash
node server/index.mjs
```

- Default URL: `http://127.0.0.1:8765` (configurable via `PORT`, `HOST`, `DATA_FILE`).
- Run end-to-end smoke suite: `node tests/smoke.mjs`

## 2. Zero-Touch `window.claude` Auto-Injection

- `index.html` on disk is untouched (no bridge or SDK script tags on disk; `?raw=1` serves raw HTML).
- On `GET /`, the server injects `<script src="/public/baithak-bridge.js"></script>` and `<script src="/public/baithak-sdk.js"></script>` before `</head>`.
- `public/baithak-bridge.js` polyfills:
  - `window.claude.use('db')` → `/api/db` + live `/api/events` SSE (`collection().onSnapshot`, `doc().set()`, `doc().delete()`).
  - `window.claude.use('sample')` → `POST /api/claude/sample` (`limits()` + `json(prompt, opts)`).

## 3. `window.BaithakAPI` SDK (`public/baithak-sdk.js`)

- **Core & State:** `health()`, `getState({ public })`, `getReadiness()`, `getAnalytics()`, `getActivity(limit)`, `subscribe(onEvent, { public })`, `importBackup(data, merge)`
- **Topics & Dates:** `checkDate(date, time)`, `suggestTopics(count)`, `checkTopicOverlap(title)`, `voteTopic(topicId, delta, voterId)`
- **Speakers & Venues:** `verifySpeakerLink(url, topicId)`, `getCoHostMatches(topicId)`, `searchVenues({ area, seats })`, `getOutreachReminders()`, `getOutreachPack()`
- **RSVPs & Lifecycle:** `getRsvps()`, `registerRsvp(payload)`, `checkInRsvp(id, checkedIn)`, `cancelRsvp(id)`, `archiveSession(payload)`, `checkOfficialSiteSync()`
- **Exports:** `exportUrls.{ ics, brief, runsheet, venuesCsv, rsvpsCsv, snapshot }`

## 4. REST & SSE Endpoints

| Area | Endpoints |
| --- | --- |
| Health & Backup | `GET /api/health`, `POST /api/import`, `GET /api/activity?limit=30` |
| Document Store & SSE | `GET /api/db[?mode=public]`, `GET /api/db/:col[?mode=public]`, `PUT /api/db/:col/:id`, `DELETE /api/db/:col/:id`, `GET /api/events[?mode=public]` |
| Intelligence & AI | `POST /api/claude/sample`, `GET /api/readiness`, `GET /api/analytics`, `GET /api/date-check?date=YYYY-MM-DD&time=HH:MM`, `POST /api/topics/suggest`, `POST /api/topics/overlap` |
| Votes | `POST /api/votes/:topicId` with `{ delta, voterId }` (deduplicates per `voterId`) |
| Speakers & Venues | `GET /api/speakers/cohost-match?topicId=...`, `POST /api/speakers/verify-link` (SSRF-protected), `POST /api/venues/search`, `GET /api/venues/reminders` |
| RSVPs | `GET /api/rsvps[?mode=public]`, `POST /api/rsvps` (waitlists when at capacity), `PATCH /api/rsvps/:id/checkin`, `DELETE /api/rsvps/:id` (auto-promotes oldest waitlist) |
| Outreach & Archive | `GET /api/outreach` (9 templates + `wa.me` / `mailto:`), `POST /api/sessions/archive`, `GET /api/baithak/sync` |
| Exports | `GET /api/export/ics`, `brief.md`, `runsheet.html`, `venues.csv`, `rsvps.csv`, `snapshot.json` |

## 5. Optional `.env` LLM Keys

All optional — without keys, the server runs in `smart-local` mode (curated Karachi topic bank + OpenStreetMap Nominatim + verified Karachi venue catalog).

- `ANTHROPIC_API_KEY` (optional `ANTHROPIC_MODEL`)
- `OPENAI_API_KEY` (optional `OPENAI_MODEL`)
- `GEMINI_API_KEY` or `GOOGLE_API_KEY` (optional `GEMINI_MODEL`)
- `OPENROUTER_API_KEY` (optional `OPENROUTER_MODEL`)
- `GITHUB_TOKEN` (optional; higher GitHub API rate limits for `verify-link`)

## 6. Privacy Rules

- `data/` and `.env*` are listed in `.gitignore` and blocked from static serving — never commit session data or API keys.
- `?mode=public` (on `/api/db`, `/api/db/:col`, `/api/events`, `/api/rsvps`) and `GET /api/export/snapshot.json` leave out speakers, the activity log, attendee `email` / `phone` / `contact`, archived `speakerName` / `notes`, and venue `note`. Attendee names stay. The rules are in `lib/privacy.mjs`; add any new private field there. `GET /api/export/rsvps.csv` leaves out contacts.
- `?mode=public` is not access control: the same routes without it return everything.
