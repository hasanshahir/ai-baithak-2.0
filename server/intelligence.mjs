import { PAST, TOPICS, VENUES, BASICS, LEVEL } from '../lib/data.mjs';
import {
  getAllTopics,
  getAllVenues,
  getAllPast,
  getPlan,
  checkTopicOverlap,
  getSpeakerQuals,
} from '../lib/engine.mjs';

const DEFAULT_TIMEOUT_MS = 6000;
const FAST_TIMEOUT_MS = 5000;
const MAX_HTML_BYTES = 65536;

// Curated bank of 12 fresh, Karachi-grounded AI Baithak topics (exact index.html schema)
const CURATED_TOPICS = [
  {
    t: 'Urdu Voice-to-Invoice Helper',
    d: 'Leave with a small tool that turns a spoken Urdu or Roman Urdu order note into a clean itemised bill for a shop or freelancer.',
    why: 'Builds on voice work from session 9 for real Karachi shopkeepers and home businesses.',
    l: 2,
    r: [5, 5, 3, 5],
    must: [
      'Has built a working speech-to-text workflow with Urdu or Roman Urdu audio',
      'Can show how to catch misheard numbers and prices before sending a bill',
      'Can run the demo live on a phone or free-tier account',
    ],
    good: [
      'Has worked with local retail, tailoring, or home-kitchen orders',
      'Knows free or low-cost transcription limits',
    ],
    ask: [
      'What happens when background traffic noise distorts a price?',
      'Which free tool handles Karachi accents best right now?',
    ],
  },
  {
    t: 'Karachi Civic Data Explorer',
    d: 'Take a public Karachi dataset (air quality, rainfall, or K-Electric outages) and build a quick Q&A and chart explorer anyone can verify.',
    why: 'Turns local civic numbers into something residents can inspect without trusting a black box.',
    l: 2,
    r: [4, 5, 4, 5],
    must: [
      'Has cleaned and analysed a real public dataset',
      'Can show how to verify AI-generated numbers against the raw table',
      'Can supply a clean, non-private Karachi sample file for the room',
    ],
    good: [
      'Has worked with Pakistani open data, journalism, or urban research',
      'Can explain misleading charts plainly',
    ],
    ask: [
      'Where does your dataset come from and what is missing in it?',
      'How do you stop the model from inventing a trend?',
    ],
  },
  {
    t: 'Prompt Injection Red-Team Lab',
    d: 'Try breaking a small AI assistant with tricky user inputs, then add simple guardrails and re-test to see what actually holds.',
    why: 'Directly follows building agents and apps: understanding how they fail before strangers use them.',
    l: 3,
    r: [5, 5, 4, 3],
    must: [
      'Has tested or defended an LLM app against prompt injection or data leaks',
      'Can run a safe sandboxed target app that the room can attack live',
      'Can explain practical defences without hype or fear-mongering',
    ],
    good: [
      'Works in application security or AI evaluation',
      'Can share a short checklist of must-have checks before launch',
    ],
    ask: [
      'Which attack still gets past your own guardrails?',
      'What should a solo builder fix first in an hour?',
    ],
  },
  {
    t: 'Offline Document OCR for Small Offices',
    d: 'Extract text and tables from photographed receipts, utility bills, or Urdu/English forms without uploading private files to the cloud.',
    why: 'Solves a daily paperwork headache for clinics, accountants, and small Karachi offices with patchy internet.',
    l: 2,
    r: [4, 5, 3, 5],
    must: [
      'Has run local or offline OCR on real scanned or phone-photographed documents',
      'Can show accuracy on crumpled receipts or low-light phone photos',
      'Can bring lightweight tools or installers on USB for weak Wi-Fi',
    ],
    good: [
      'Has tested Urdu Nastaliq or mixed-script forms',
      'Knows how to export cleanly to CSV or Excel',
    ],
    ask: [
      'What kinds of documents still fail completely?',
      'What is the lightest laptop setup that runs this smoothly?',
    ],
  },
  {
    t: 'AI Study Buddy for Board Exams',
    d: 'Build a focused revision coach from Matric, Inter, or O/A-Level past papers that grades your written answer against the marking scheme.',
    why: 'Immediately useful for Karachi students and tutors who want real exam feedback, not generic summaries.',
    l: 1,
    r: [4, 5, 5, 5],
    must: [
      'Has built a study or tutoring tool grounded in real marking schemes',
      'Can show how to stop the AI from giving away answers too early',
      'Can run the whole workflow on a phone or free browser account',
    ],
    good: [
      'Teaches, tutors, or recently sat board/university exams',
      'Has tested it with students who are new to AI',
    ],
    ask: [
      'Show an answer where the AI graded too harshly or too generously.',
      'How do students use this without becoming dependent on it?',
    ],
  },
  {
    t: 'Local Whisper Subtitler for Urdu Video',
    d: 'Generate and fix Urdu or bilingual subtitles for short community videos using open speech models on a regular laptop.',
    why: 'Makes local talks, tutorials, and baithak recordings accessible to more people in Karachi.',
    l: 2,
    r: [5, 5, 2, 5],
    must: [
      'Has subtitled real Urdu or code-switched English-Urdu video with Whisper or similar',
      'Can show a fast workflow for correcting timing and spelling errors',
      'Knows which model size actually fits on a standard laptop',
    ],
    good: [
      'Edits community videos, podcasts, or educational content',
      'Can bring model weights on USB drives',
    ],
    ask: [
      'How long does a 5-minute clip take on a CPU-only laptop?',
      'How do you handle mixed Urdu and English technical terms?',
    ],
  },
  {
    t: 'MCP Tool Builder',
    d: 'Connect an AI assistant to one real local tool or data source using the Model Context Protocol, and test every failure mode live.',
    why: 'A natural hands-on step after building your first agent and working with Claude.',
    l: 3,
    r: [5, 5, 3, 3],
    must: [
      'Has built and run a custom MCP server connected to a real client',
      'Can explain permissions, tool schemas, and safe read-only defaults',
      'Can debug a broken tool call live in front of the room',
    ],
    good: [
      'Has published an open-source MCP tool or connector',
      'Can provide a minimal starter template with zero paid APIs',
    ],
    ask: [
      'When is MCP overkill compared to a plain script?',
      'How do you prevent an agent from running a destructive tool call?',
    ],
  },
  {
    t: 'Micro-RAG for Hostel & Campus Docs',
    d: 'Index a handful of messy university handbooks, fee schedules, and notices so students can ask questions and see the exact page cited.',
    why: 'Practical, small-scale retrieval that anyone can finish in 90 minutes and actually use on campus.',
    l: 2,
    r: [5, 5, 4, 4],
    must: [
      'Has built a document Q&A system with page or section citations',
      'Can show why naive chunking fails on tables and PDF notices',
      'Can demonstrate an honest "not in the document" fallback',
    ],
    good: [
      'Is a student, graduate, or campus organiser',
      'Has worked with scanned PDFs common at Pakistani universities',
    ],
    ask: [
      'Show a question where the retrieved chunk was wrong.',
      'What free stack works reliably for 20-30 PDFs?',
    ],
  },
  {
    t: 'Small Clinic Appointment Assistant',
    d: 'Prototype a simple triage and booking helper for a neighbourhood clinic that collects symptoms, confirms slots, and never gives medical advice.',
    why: 'Tackles a real Karachi healthcare bottleneck while teaching strict safety boundaries.',
    l: 2,
    r: [4, 5, 3, 5],
    must: [
      'Has built a structured intake or booking assistant used by real people',
      'Can enforce strict non-diagnostic boundaries and human escalation',
      'Knows what patient data should never be sent to a third-party API',
    ],
    good: [
      'Has worked with a doctor, clinic, or health-tech team in Pakistan',
      'Can handle Roman Urdu patient messages',
    ],
    ask: [
      'How do you guarantee the bot refuses to prescribe or diagnose?',
      'What happens when a patient sends a voice note or photo?',
    ],
  },
  {
    t: 'AI Resume vs Reality Checker',
    d: 'Build a transparent CV-to-job-post gap checker that highlights real missing skills instead of stuffing fake buzzwords.',
    why: 'Extends the LinkedIn Optimization Workshop into honest, verifiable career prep.',
    l: 1,
    r: [4, 5, 5, 4],
    must: [
      'Has hired, screened candidates, or built honest career-prep tools',
      'Can show how AI resume rewrites often hallucinate experience',
      'Can run the exercise using free accounts and anonymised sample CVs',
    ],
    good: [
      'Hires in Karachi tech or non-tech roles',
      'Can share real job descriptions for the room to test against',
    ],
    ask: [
      'What AI-written resume red flags make you reject a candidate?',
      'How do you keep personal contact details private during the workshop?',
    ],
  },
  {
    t: 'Browser Extension in 60 Minutes',
    d: 'Build and load a tiny Chrome extension that automates one annoying web task you do every week—no backend server required.',
    why: 'Fast, visual, zero-hosting build that works even on weak Wi-Fi once docs are loaded.',
    l: 2,
    r: [4, 5, 4, 3],
    must: [
      'Has built and shipped a working browser extension',
      'Can explain Manifest V3 permissions so users stay safe',
      'Can help beginners load an unpacked extension and debug it live',
    ],
    good: [
      'Has built extensions that pair with local or free AI tools',
      'Can bring a 15-line starter folder on USB or GitHub',
    ],
    ask: [
      'What breaks most often when beginners load their first extension?',
      'How do you avoid leaking API keys inside a browser extension?',
    ],
  },
  {
    t: 'Image-to-Spreadsheet Bill Reader',
    d: 'Snap photos of grocery, fuel, or utility bills and turn them into a clean monthly budget sheet with manual spot-checks.',
    why: 'Directly applies session 9 multimodal skills to everyday Karachi household and office budgets.',
    l: 1,
    r: [5, 5, 4, 5],
    must: [
      'Has built a vision-to-table extractor tested on real Pakistani bills',
      'Can show how to flag low-confidence totals for human review',
      'Works on free accounts with sample bills containing no personal info',
    ],
    good: [
      'Has experience with bookkeeping, personal finance, or small-business ops',
      'Has tested K-Electric, SSGC, or supermarket thermal receipts',
    ],
    ask: [
      'How often does it misread faded thermal-printer digits?',
      'How do you structure the prompt so the CSV never shifts columns?',
    ],
  },
];

// Verified real-URL Karachi community/tech/university venue catalog (honest cap: 0, no invented facts)
const VERIFIED_KARACHI_VENUES = [
  {
    n: 'The Nest I/O',
    a: 'PECHS / Shahra-e-Faisal',
    x: 'Well-known Karachi tech incubator by P@SHA. Confirm community event availability, seating capacity, projector, power/Wi-Fi, and whether it is free for a community meetup.',
    cap: 0,
    u: 'https://thenestio.com/',
    sourceType: 'curated-karachi-catalog',
  },
  {
    n: 'Lincoln Corner Karachi (Liaquat Memorial Library)',
    a: 'Stadium Road',
    x: 'Public cultural and learning space inside Liaquat Memorial Library. Confirm booking rules for outside community groups, capacity, projector, Wi-Fi, and step-free access.',
    cap: 0,
    u: 'https://pk.usembassy.gov/education-culture/lincoln-corners/',
    sourceType: 'curated-karachi-catalog',
  },
  {
    n: 'Habib University',
    a: 'Gulistan-e-Jauhar',
    x: 'University campus with auditoriums and seminar rooms. Requires a student club or faculty host; confirm outside guest entry, capacity, AV, and fee waiver.',
    cap: 0,
    u: 'https://habib.edu.pk/',
    sourceType: 'curated-karachi-catalog',
  },
  {
    n: 'FAST-NUCES Karachi Campus',
    a: 'Shah Latif Town / National Highway',
    x: 'Computer science university campus. Typically hosted via a student society (ACM/GDSC); confirm weekend access, transport/distance, seating capacity, and AV.',
    cap: 0,
    u: 'https://khi.nu.edu.pk/',
    sourceType: 'curated-karachi-catalog',
  },
  {
    n: 'Kickstart Karachi',
    a: 'Shahra-e-Faisal / Clifton',
    x: 'Coworking spaces in Karachi with event areas. Confirm which branch has space, seating capacity, projector/Wi-Fi, lift access, and whether they sponsor community meetups.',
    cap: 0,
    u: 'https://kickstart.pk/',
    sourceType: 'curated-karachi-catalog',
  },
  {
    n: 'Daftarkhwan Karachi',
    a: 'Shahra-e-Faisal / DHA',
    x: 'Coworking network with community event spaces. Confirm Karachi location availability, capacity, AV, power/Wi-Fi, and community pricing or sponsorship.',
    cap: 0,
    u: 'https://daftarkhwan.com/',
    sourceType: 'curated-karachi-catalog',
  },
  {
    n: 'Work Hall',
    a: 'PECHS / Tipu Sultan / Clifton',
    x: 'Karachi coworking spaces across multiple branches. Confirm event room capacity, projector, Wi-Fi, lift access, and whether a free community slot is possible.',
    cap: 0,
    u: 'https://workhall.co/',
    sourceType: 'curated-karachi-catalog',
  },
  {
    n: 'British Council Karachi Library',
    a: 'Clifton',
    x: 'Library and cultural centre in Clifton. Confirm partner/community event policy, seating capacity, AV equipment, Wi-Fi, and guest registration requirements.',
    cap: 0,
    u: 'https://www.britishcouncil.pk/library',
    sourceType: 'curated-karachi-catalog',
  },
];

/**
 * Detect configured LLM provider from environment variables.
 * @returns {{ mode: 'llm' | 'smart-local', provider: string }}
 */
export function getAIProviderStatus() {
  if (process.env.ANTHROPIC_API_KEY) {
    return { mode: 'llm', provider: 'anthropic' };
  }
  if (process.env.OPENAI_API_KEY) {
    return { mode: 'llm', provider: 'openai' };
  }
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) {
    return { mode: 'llm', provider: 'gemini' };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return { mode: 'llm', provider: 'openrouter' };
  }
  return { mode: 'smart-local', provider: 'smart-local' };
}

function stripJsonFences(text) {
  if (typeof text !== 'string') return '';
  let s = text.trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const firstArr = s.indexOf('[');
  const firstObj = s.indexOf('{');
  let start = -1;
  if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) start = firstArr;
  else if (firstObj !== -1) start = firstObj;
  if (start > 0) s = s.slice(start);
  const lastArr = s.lastIndexOf(']');
  const lastObj = s.lastIndexOf('}');
  const end = Math.max(lastArr, lastObj);
  if (end !== -1 && end < s.length - 1) s = s.slice(0, end + 1);
  return s;
}

function safeParseJson(text) {
  const cleaned = stripJsonFences(text);
  if (!cleaned) return null;
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

/**
 * Call whichever LLM provider is configured and parse JSON safely.
 * Returns null on missing key or any error (never throws).
 */
export async function callLLMJson(prompt, { webSearch = false } = {}) {
  const status = getAIProviderStatus();
  if (status.mode !== 'llm' || !prompt) return null;

  try {
    const signal = AbortSignal.timeout(DEFAULT_TIMEOUT_MS);

    if (status.provider === 'anthropic') {
      const body = {
        model: process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest',
        max_tokens: 1400,
        messages: [{ role: 'user', content: String(prompt) }],
      };
      if (webSearch) {
        body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }];
      }
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
        signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = (data.content || [])
        .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('\n');
      return safeParseJson(text);
    }

    if (status.provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          temperature: 0.4,
          messages: [
            { role: 'system', content: 'Return strictly valid JSON only. No markdown fences or prose.' },
            { role: 'user', content: String(prompt) },
          ],
        }),
        signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content || '';
      return safeParseJson(text);
    }

    if (status.provider === 'gemini') {
      const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const body = {
        contents: [{ role: 'user', parts: [{ text: String(prompt) }] }],
        generationConfig: { temperature: 0.4 },
      };
      if (webSearch) {
        body.tools = [{ google_search: {} }];
      }
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.map((p) => p?.text || '').join('\n');
      return safeParseJson(text);
    }

    if (status.provider === 'openrouter') {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
          temperature: 0.4,
          messages: [
            { role: 'system', content: 'Return strictly valid JSON only. No markdown fences or prose.' },
            { role: 'user', content: String(prompt) },
          ],
        }),
        signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content || '';
      return safeParseJson(text);
    }
  } catch {
    return null;
  }

  return null;
}

function clampInt(n, min, max, fallback) {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, Math.round(v)));
}

function normalizeStringList(arr, count, fallbackPrefix) {
  const clean = Array.isArray(arr)
    ? arr.map((x) => String(x || '').trim()).filter(Boolean)
    : [];
  const out = clean.slice(0, count);
  while (out.length < count) {
    out.push(`${fallbackPrefix} ${out.length + 1} (confirm with organiser)`);
  }
  return out;
}

function validateTopicObject(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const t = String(raw.t || '').trim();
  const d = String(raw.d || '').trim();
  if (!t || !d) return null;
  const rRaw = Array.isArray(raw.r) ? raw.r : [];
  return {
    t,
    d,
    why: String(raw.why || 'Fresh hands-on session idea for AI Baithak Karachi.').trim(),
    l: clampInt(raw.l, 1, 3, 2),
    r: [
      clampInt(rRaw[0], 1, 5, 4),
      clampInt(rRaw[1], 1, 5, 4),
      clampInt(rRaw[2], 1, 5, 3),
      clampInt(rRaw[3], 1, 5, 4),
    ],
    must: normalizeStringList(raw.must, 3, 'Speaker requirement'),
    good: normalizeStringList(raw.good, 2, 'Nice-to-have background'),
    ask: normalizeStringList(raw.ask, 2, 'Screening question'),
    ai: 1,
  };
}

function isTopicOverlapping(title, existingTopics, pastSessions) {
  const norm = String(title || '').trim().toLowerCase();
  if (!norm) return true;
  for (const t of existingTopics) {
    const et = String(t?.t || '').trim().toLowerCase();
    if (et === norm || (et.length > 6 && (et.includes(norm) || norm.includes(et)))) {
      return true;
    }
  }
  try {
    const overlap = checkTopicOverlap(title, pastSessions);
    if (overlap && (overlap.overlaps || overlap.matched || overlap.isOverlap || overlap.exact)) {
      return true;
    }
  } catch {
    // Fallback token check below
  }
  for (const p of pastSessions) {
    const pt = String(Array.isArray(p) ? p[0] : p?.t || p?.title || '').trim().toLowerCase();
    if (pt && (pt === norm || (pt.length > 6 && (pt.includes(norm) || norm.includes(pt))))) {
      return true;
    }
  }
  return false;
}

function scoreTopicForPlan(topic, plan) {
  const aud = clampInt(plan?.aud, 0, 3, 0);
  const w = plan?.w || {};
  const wAud = Number.isFinite(Number(w.aud)) ? Number(w.aud) : 3;
  const wNext = Number.isFinite(Number(w.next)) ? Number(w.next) : 2;
  const wHands = Number.isFinite(Number(w.hands)) ? Number(w.hands) : 3;
  const wLight = Number.isFinite(Number(w.light)) ? Number(w.light) : 2;
  const wLocal = Number.isFinite(Number(w.local)) ? Number(w.local) : 2;

  const audFit = aud === 0 ? 4 : Math.max(1, 5 - Math.abs(topic.l - aud) * 2);
  const [next, hands, light, local] = topic.r;
  return audFit * wAud + next * wNext + hands * wHands + light * wLight + local * wLocal;
}

/**
 * Suggest fresh, non-overlapping AI Baithak Karachi session topics.
 */
export async function suggestTopics({ mem = {}, count = 3 } = {}) {
  const targetCount = clampInt(count, 1, 10, 3);
  const plan = typeof getPlan === 'function' ? getPlan(mem) : mem?.plan || {};
  const existingTopics = typeof getAllTopics === 'function' ? getAllTopics(mem) : TOPICS;
  const pastSessions = typeof getAllPast === 'function' ? getAllPast(mem) : PAST;

  const audLabel = LEVEL[plan?.aud] || 'A mixed room';
  const existingTitles = existingTopics.map((x) => x.t).filter(Boolean);
  const pastTitles = pastSessions.map((p) => (Array.isArray(p) ? p[0] : p?.t || '')).filter(Boolean);

  const prompt = [
    `Suggest ${targetCount} fresh, hands-on session topics for AI Baithak, a free AI community meetup in Karachi.`,
    `Target audience: ${audLabel}.`,
    `Do NOT repeat or closely overlap any past sessions: ${pastTitles.join('; ')}.`,
    `Do NOT repeat existing ideas: ${existingTitles.join('; ')}.`,
    `Return ONLY a JSON array of ${targetCount} objects with exact keys:`,
    `{ "t": string, "d": string, "why": string, "l": 1|2|3, "r": [1..5, 1..5, 1..5, 1..5], "must": [3 strings], "good": [2 strings], "ask": [2 strings] }`,
  ].join('\n');

  const llmResult = await callLLMJson(prompt, { webSearch: false });
  if (Array.isArray(llmResult)) {
    const validated = llmResult
      .map(validateTopicObject)
      .filter(Boolean)
      .filter((item) => !isTopicOverlapping(item.t, existingTopics, pastSessions));
    if (validated.length >= targetCount) {
      return validated.slice(0, targetCount);
    }
  }

  const candidates = CURATED_TOPICS
    .map(validateTopicObject)
    .filter(Boolean)
    .filter((item) => !isTopicOverlapping(item.t, existingTopics, pastSessions))
    .map((item) => ({ item, score: scoreTopicForPlan(item, plan) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  return candidates.slice(0, targetCount);
}

function normalizeVenueName(name) {
  return String(name || '').trim().toLowerCase();
}

function validateVenueCandidate(raw, sourceType = 'llm-web') {
  if (!raw || typeof raw !== 'object') return null;
  const n = String(raw.n || raw.name || '').trim();
  if (!n) return null;
  const u = String(raw.u || raw.url || '').trim();
  const safeUrl = /^https?:\/\//i.test(u) ? u : '';
  return {
    n,
    a: String(raw.a || raw.area || 'Karachi').trim() || 'Karachi',
    x: String(
      raw.x ||
        raw.note ||
        'Confirm seating capacity, projector, power/Wi-Fi, lift access, and whether it is free for a community meetup.'
    ).trim(),
    cap: 0, // Strict rule: never invent venue capacities
    u: safeUrl,
    sourceType: raw.sourceType || sourceType,
  };
}

/**
 * Search Karachi venues using LLM web search if keyed, otherwise OSM Nominatim + verified Karachi catalog.
 */
export async function searchKarachiVenues({ area = '', seats = 40, existingNames = [] } = {}) {
  const existingSet = new Set(
    [
      ...existingNames,
      ...VENUES.map((v) => v.n),
    ].map(normalizeVenueName)
  );
  const cleanArea = String(area || '').trim();
  const targetSeats = clampInt(seats, 5, 500, 40);

  const status = getAIProviderStatus();
  if (status.mode === 'llm') {
    const prompt = [
      `Find up to 5 real venues in Karachi${cleanArea ? ` near ${cleanArea}` : ''} suitable for a free community tech meetup of around ${targetSeats} people.`,
      `Exclude these already-listed venues: ${Array.from(existingSet).join(', ')}.`,
      `Strict rule: NEVER invent capacities or facilities. Always set "cap": 0 and note what must be confirmed in "x".`,
      `Return ONLY a JSON array of objects: { "n": string, "a": string, "x": string, "cap": 0, "u": "https://..." }`,
    ].join('\n');

    const llmVenues = await callLLMJson(prompt, { webSearch: true });
    if (Array.isArray(llmVenues)) {
      const cleaned = llmVenues
        .map((v) => validateVenueCandidate(v, 'llm-web'))
        .filter((v) => v && !existingSet.has(normalizeVenueName(v.n)));
      if (cleaned.length > 0) {
        return cleaned.slice(0, 5);
      }
    }
  }

  const results = [];
  const seen = new Set(existingSet);

  // 1. Live OpenStreetMap Nominatim query (fail-safe, 5s timeout)
  try {
    const q = cleanArea
      ? `${cleanArea} coworking OR library OR auditorium Karachi, Pakistan`
      : 'coworking space OR library OR auditorium Karachi, Pakistan';
    const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(q)}`;
    const res = await fetch(osmUrl, {
      headers: {
        'User-Agent': 'AI-Baithak-Planner/2.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(FAST_TIMEOUT_MS),
    });
    if (res.ok) {
      const items = await res.json();
      if (Array.isArray(items)) {
        for (const item of items) {
          const rawName = String(item.name || (item.display_name || '').split(',')[0] || '').trim();
          const key = normalizeVenueName(rawName);
          if (!rawName || seen.has(key)) continue;
          seen.add(key);
          const parts = String(item.display_name || '')
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean);
          const areaText = cleanArea || parts[1] || 'Karachi';
          const osmLink =
            item.osm_type && item.osm_id
              ? `https://www.openstreetmap.org/${item.osm_type}/${item.osm_id}`
              : 'https://www.openstreetmap.org/';
          results.push({
            n: rawName,
            a: areaText,
            x: `Found via OpenStreetMap (${item.type || 'place'}). Confirm seating for ${targetSeats}, projector, power/Wi-Fi, lift access, and community pricing.`,
            cap: 0,
            u: osmLink,
            sourceType: 'osm-nominatim',
          });
          if (results.length >= 2) break;
        }
      }
    }
  } catch {
    // Fail-safe: fall through to verified catalog
  }

  // 2. Verified real-URL Karachi community/tech/university venue catalog
  const areaLower = cleanArea.toLowerCase();
  const sortedCatalog = [...VERIFIED_KARACHI_VENUES].sort((a, b) => {
    if (!areaLower) return 0;
    const aMatch = a.a.toLowerCase().includes(areaLower) || a.n.toLowerCase().includes(areaLower) ? 1 : 0;
    const bMatch = b.a.toLowerCase().includes(areaLower) || b.n.toLowerCase().includes(areaLower) ? 1 : 0;
    return bMatch - aMatch;
  });

  for (const v of sortedCatalog) {
    const key = normalizeVenueName(v.n);
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ ...v, cap: 0 });
    if (results.length >= 5) break;
  }

  return results.slice(0, 5);
}

function makeBadRequestError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function validateSafeHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw makeBadRequestError('Invalid URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw makeBadRequestError('Only http:// and https:// URLs are allowed.');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw makeBadRequestError('Private or local network URLs are not allowed.');
  }

  return parsed;
}

async function readLimitedText(res, maxBytes = MAX_HTML_BYTES) {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const text = await res.text();
    return text.slice(0, maxBytes);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        const remaining = maxBytes - total;
        chunks.push(value.length > remaining ? value.subarray(0, remaining) : value);
        total += Math.min(value.length, remaining);
      }
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // ignore
    }
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    combined.set(c, offset);
    offset += c.length;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(combined);
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHtmlMeta(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["'][^>]*>/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["'][^>]*>/i);
  return {
    title: titleMatch ? decodeHtmlEntities(titleMatch[1]) : '',
    description: descMatch ? decodeHtmlEntities(descMatch[1]) : '',
  };
}

function tokenizeKeywords(text) {
  const stop = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'has', 'can', 'will',
    'their', 'about', 'into', 'over', 'when', 'what', 'without', 'using', 'used',
    'show', 'explain', 'build', 'built', 'something', 'people', 'real', 'live',
  ]);
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stop.has(w));
}

function buildEvidenceSuggestions({ topic, corpus, hasPublicWork, hasGithubRepos }) {
  const suggestions = [];
  const lowerCorpus = String(corpus || '').toLowerCase();

  // Always check BASICS[0]: "Can show something they made, live"
  const basic0 = BASICS[0] || 'Can show something they made, live';
  if (hasGithubRepos) {
    suggestions.push({
      key: 'basic:0',
      label: basic0,
      suggestedScore: 1,
      reason: 'Public GitHub repositories found; still confirm they can demo one live.',
    });
  } else if (hasPublicWork) {
    suggestions.push({
      key: 'basic:0',
      label: basic0,
      suggestedScore: -1,
      reason: 'Public page is reachable, but live demo ability is not confirmed from a link alone.',
    });
  } else {
    suggestions.push({
      key: 'basic:0',
      label: basic0,
      suggestedScore: -1,
      reason: 'Not checked — no public repositories or live project evidence detected.',
    });
  }

  const quals =
    topic && typeof getSpeakerQuals === 'function'
      ? getSpeakerQuals(topic)
      : { must: Array.isArray(topic?.must) ? topic.must : [] };
  const mustList = Array.isArray(quals?.must)
    ? quals.must
    : Array.isArray(topic?.must)
      ? topic.must
      : [];

  mustList.forEach((label, idx) => {
    const keywords = tokenizeKeywords(label);
    const matched = keywords.filter((kw) => lowerCorpus.includes(kw));
    if (matched.length >= 2) {
      suggestions.push({
        key: `must:${idx}`,
        label,
        suggestedScore: 1,
        reason: `Public profile mentions related terms (${matched.slice(0, 3).join(', ')}); verify depth in conversation.`,
      });
    } else {
      suggestions.push({
        key: `must:${idx}`,
        label,
        suggestedScore: -1,
        reason: 'Not checked — no clear public signal matched this requirement.',
      });
    }
  });

  return suggestions;
}

/**
 * Verify a speaker's public link (GitHub or general webpage) with SSRF protection.
 */
export async function verifySpeakerLink({ url, topic = null } = {}) {
  const parsed = validateSafeHttpUrl(url);
  const normalizedUrl = parsed.toString();
  const host = parsed.hostname.toLowerCase();

  // GitHub profile or repo path
  if (host === 'github.com' || host === 'www.github.com') {
    const segments = parsed.pathname.split('/').filter(Boolean);
    const username = segments[0];
    if (username && !['topics', 'explore', 'orgs', 'features', 'marketplace'].includes(username.toLowerCase())) {
      const headers = {
        'User-Agent': 'AI-Baithak-Planner/2.0',
        Accept: 'application/vnd.github+json',
      };
      if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      }

      try {
        const [userRes, reposRes] = await Promise.all([
          fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
            headers,
            signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
          }),
          fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`, {
            headers,
            signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
          }),
        ]);

        if (!userRes.ok) {
          return {
            reachable: false,
            kind: 'github',
            url: normalizedUrl,
            fetchedFacts: { httpStatus: userRes.status, username },
            suggestedEvidence: buildEvidenceSuggestions({
              topic,
              corpus: '',
              hasPublicWork: false,
              hasGithubRepos: false,
            }),
            note: `GitHub API returned HTTP ${userRes.status}. Credentials remain unverified.`,
          };
        }

        const user = await userRes.json();
        const repos = reposRes.ok ? await reposRes.json() : [];
        const repoList = Array.isArray(repos) ? repos : [];

        const langCounts = {};
        for (const r of repoList) {
          if (r?.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
        }
        const topLanguages = Object.entries(langCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([lang]) => lang);

        const recentRepos = repoList.slice(0, 5).map((r) => ({
          name: r.name,
          description: r.description || '',
          language: r.language || '',
          stars: Number(r.stargazers_count || 0),
          url: r.html_url || '',
        }));

        const fetchedFacts = {
          name: user.name || user.login || username,
          bio: user.bio || '',
          publicRepos: Number(user.public_repos || 0),
          followers: Number(user.followers || 0),
          topLanguages,
          recentRepos,
        };

        const corpus = [
          fetchedFacts.name,
          fetchedFacts.bio,
          topLanguages.join(' '),
          ...recentRepos.map((r) => `${r.name} ${r.description} ${r.language}`),
        ].join(' ');

        return {
          reachable: true,
          kind: 'github',
          url: normalizedUrl,
          fetchedFacts,
          suggestedEvidence: buildEvidenceSuggestions({
            topic,
            corpus,
            hasPublicWork: true,
            hasGithubRepos: fetchedFacts.publicRepos > 0 || recentRepos.length > 0,
          }),
          note: 'Fetched public GitHub profile facts. Anything not visible in public repos stays Not checked (-1).',
        };
      } catch {
        return {
          reachable: false,
          kind: 'github',
          url: normalizedUrl,
          fetchedFacts: { username },
          suggestedEvidence: buildEvidenceSuggestions({
            topic,
            corpus: '',
            hasPublicWork: false,
            hasGithubRepos: false,
          }),
          note: 'Could not reach GitHub API within timeout. Credentials remain Not checked (-1).',
        };
      }
    }
  }

  // Generic safe GET (6s timeout, max 64KB)
  try {
    const res = await fetch(normalizedUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': 'AI-Baithak-Planner/2.0',
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });

    const html = await readLimitedText(res, MAX_HTML_BYTES);
    const { title, description } = extractHtmlMeta(html);
    const fetchedFacts = {
      httpStatus: res.status,
      title,
      description,
    };

    return {
      reachable: res.ok,
      kind: 'web',
      url: normalizedUrl,
      fetchedFacts,
      suggestedEvidence: buildEvidenceSuggestions({
        topic,
        corpus: `${title} ${description}`,
        hasPublicWork: res.ok && Boolean(title || description),
        hasGithubRepos: false,
      }),
      note: res.ok
        ? 'Fetched public page metadata. Unconfirmed criteria remain Not checked (-1).'
        : `Page returned HTTP ${res.status}. Criteria remain Not checked (-1).`,
    };
  } catch {
    return {
      reachable: false,
      kind: 'web',
      url: normalizedUrl,
      fetchedFacts: { httpStatus: 0, title: '', description: '' },
      suggestedEvidence: buildEvidenceSuggestions({
        topic,
        corpus: '',
        hasPublicWork: false,
        hasGithubRepos: false,
      }),
      note: 'Link could not be reached within timeout. Criteria remain Not checked (-1).',
    };
  }
}

function extractSessionItemsFromHtml(html) {
  const found = [];
  const seen = new Set();

  // Match headings or anchor tags referencing /sessions/
  const linkRe = /<a[^>]+href=["']([^"']*\/sessions\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = linkRe.exec(html)) !== null) {
    const href = m[1].trim();
    const label = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '));
    const title = label || href.split('/').filter(Boolean).pop() || '';
    const key = title.toLowerCase();
    if (title.length >= 4 && !seen.has(key)) {
      seen.add(key);
      found.push({ title, url: href.startsWith('http') ? href : `https://ai-baithak.com${href.startsWith('/') ? '' : '/'}${href}` });
    }
  }

  const headingRe = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  while ((m = headingRe.exec(html)) !== null) {
    const title = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '));
    const key = title.toLowerCase();
    if (
      title.length >= 6 &&
      !seen.has(key) &&
      !/^(sessions|ai baithak|past sessions|upcoming|menu|contact)$/i.test(title)
    ) {
      seen.add(key);
      found.push({ title, url: 'https://ai-baithak.com/sessions' });
    }
  }

  return found.slice(0, 30);
}

/**
 * Check official ai-baithak.com sessions page against known past sessions.
 */
export async function checkOfficialSiteSync(knownPast = PAST) {
  const checkedAt = new Date().toISOString();
  const urls = ['https://ai-baithak.com/sessions', 'https://ai-baithak.com/'];

  let html = '';
  let urlChecked = urls[0];
  let reachable = false;

  for (const candidateUrl of urls) {
    urlChecked = candidateUrl;
    try {
      const res = await fetch(candidateUrl, {
        headers: { 'User-Agent': 'AI-Baithak-Planner/2.0' },
        signal: AbortSignal.timeout(FAST_TIMEOUT_MS),
      });
      if (res.ok) {
        html = await readLimitedText(res, MAX_HTML_BYTES);
        reachable = true;
        break;
      }
    } catch {
      // try fallback
    }
  }

  if (!reachable) {
    return {
      checkedAt,
      reachable: false,
      urlChecked,
      foundOnSite: [],
      potentiallyNew: [],
      upToDate: true,
    };
  }

  const foundOnSite = extractSessionItemsFromHtml(html);
  const knownNormalized = (Array.isArray(knownPast) ? knownPast : PAST).map((p) =>
    String(Array.isArray(p) ? p[0] : p?.t || p?.title || '').trim().toLowerCase()
  );

  const potentiallyNew = foundOnSite.filter((item) => {
    const t = item.title.toLowerCase();
    return !knownNormalized.some((k) => k && (k.includes(t) || t.includes(k)));
  });

  return {
    checkedAt,
    reachable: true,
    urlChecked,
    foundOnSite,
    potentiallyNew,
    upToDate: potentiallyNew.length === 0,
  };
}

/**
 * Route generic Claude sample prompts to venue search, topic suggestion, or direct LLM JSON.
 */
export async function handleClaudeSample({ prompt = '', webSearch = false, mem = {} } = {}) {
  const text = String(prompt || '');
  const lower = text.toLowerCase();

  if (webSearch || lower.includes('venues in karachi')) {
    const areaMatch = text.match(/(?:near|in)\s+([A-Za-z0-9\s-]{2,30}?)(?:[,.?\n]|$)/i);
    const area = areaMatch && !/karachi/i.test(areaMatch[1]) ? areaMatch[1].trim() : '';
    const existingVenues = typeof getAllVenues === 'function' ? getAllVenues(mem) : VENUES;
    return searchKarachiVenues({
      area,
      seats: mem?.plan?.seats || 40,
      existingNames: existingVenues.map((v) => v.n),
    });
  }

  if (lower.includes('session topics')) {
    return suggestTopics({ mem, count: 3 });
  }

  const res = await callLLMJson(text, { webSearch });
  return res ?? [];
}
