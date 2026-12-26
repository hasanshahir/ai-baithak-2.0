export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeCsvCell(v) {
  const str = v === null || v === undefined ? '' : String(v);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function escapeIcsText(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function parseLocalDateTime(dateStr, timeStr) {
  const dMatch = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const tMatch = String(timeStr || '14:00').trim().match(/^(\d{1,2}):(\d{2})/);
  const now = new Date();
  const year = dMatch ? Number(dMatch[1]) : now.getUTCFullYear();
  const month = dMatch ? Number(dMatch[2]) : now.getUTCMonth() + 1;
  const day = dMatch ? Number(dMatch[3]) : now.getUTCDate();
  const hour = tMatch ? Number(tMatch[1]) : 14;
  const minute = tMatch ? Number(tMatch[2]) : 0;
  return { year, month, day, hour, minute };
}

function formatIcsLocal(dt) {
  return `${dt.year}${pad2(dt.month)}${pad2(dt.day)}T${pad2(dt.hour)}${pad2(dt.minute)}00`;
}

function addMinutesLocal(dt, mins) {
  const ms = Date.UTC(dt.year, dt.month - 1, dt.day, dt.hour, dt.minute, 0) + mins * 60000;
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

function formatDtstampUtc(date = new Date()) {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

function getLocationText(venue) {
  if (!venue || !venue.name) return 'Venue TBC, Karachi';
  return venue.area ? `${venue.name}, ${venue.area}, Karachi` : `${venue.name}, Karachi`;
}

function formatRunSheetPlain(runSheet = []) {
  if (!Array.isArray(runSheet) || runSheet.length === 0) return 'Run sheet TBC';
  return runSheet
    .map((item) => {
      const start = item.start || item.time || '';
      const mins = item.mins || item.duration || '';
      const title = item.title || item.label || item.name || 'Segment';
      const note = item.note || item.desc || '';
      return `${start ? start + ' ' : ''}${title}${mins ? ` (${mins}m)` : ''}${note ? ` — ${note}` : ''}`;
    })
    .join('\n');
}

export function generateICS({
  plan = {},
  topic = {},
  venue = null,
  speaker = null,
  runSheet = [],
} = {}) {
  const title = topic.t || topic.title || plan.title || 'AI Baithak Karachi Session';
  const desc = topic.d || topic.desc || '';
  const lenMins = Number(plan.len) || 150;
  const startDt = parseLocalDateTime(plan.date, plan.time);
  const endDt = addMinutesLocal(startDt, lenMins);
  const location = getLocationText(venue);
  const speakerLine = speaker && speaker.name ? `Volunteer speaker: ${speaker.name}` : 'Volunteer speaker: TBC';

  const descriptionParts = [
    desc,
    speakerLine,
    'Free community session · Volunteer-run · No sales pitches.',
    '',
    'Run Sheet:',
    formatRunSheetPlain(runSheet),
  ].filter((p) => p !== '');

  const uid = `aibaithak-${formatIcsLocal(startDt)}-${Math.abs(title.length * 31 + lenMins)}@aibaithak.karachi`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI Baithak Karachi//Session Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-TIMEZONE:Asia/Karachi',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatDtstampUtc()}`,
    `DTSTART;TZID=Asia/Karachi:${formatIcsLocal(startDt)}`,
    `DTEND;TZID=Asia/Karachi:${formatIcsLocal(endDt)}`,
    `SUMMARY:${escapeIcsText(`AI Baithak Karachi: ${title}`)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];

  return lines.join('\r\n');
}

export function buildGoogleCalendarUrl({
  plan = {},
  topic = {},
  venue = null,
  speaker = null,
  runSheet = [],
} = {}) {
  const title = topic.t || topic.title || plan.title || 'AI Baithak Karachi Session';
  const desc = topic.d || topic.desc || '';
  const lenMins = Number(plan.len) || 150;
  const startDt = parseLocalDateTime(plan.date, plan.time);
  const endDt = addMinutesLocal(startDt, lenMins);
  const location = getLocationText(venue);
  const speakerLine = speaker && speaker.name ? `Volunteer speaker: ${speaker.name}` : 'Volunteer speaker: TBC';

  const details = [
    desc,
    speakerLine,
    'Free entry · Volunteer-run · No sales pitches.',
    '',
    'Run Sheet:',
    formatRunSheetPlain(runSheet),
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `AI Baithak Karachi: ${title}`,
    dates: `${formatIcsLocal(startDt)}/${formatIcsLocal(endDt)}`,
    ctz: 'Asia/Karachi',
    location,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function generateMarkdownBrief({
  plan = {},
  topic = {},
  venue = null,
  speaker = null,
  runSheet = [],
  readiness = null,
  rsvpSummary = null,
} = {}) {
  const title = topic.t || topic.title || plan.title || 'AI Baithak Karachi Session';
  const desc = topic.d || topic.desc || 'No description provided.';
  const dateStr = plan.date || 'Date TBC';
  const timeStr = plan.time || 'Time TBC';
  const lenMins = Number(plan.len) || 150;
  const seats = plan.seats || '[number]';
  const location = getLocationText(venue);
  const speakerText = speaker && speaker.name ? speaker.name : 'TBC';

  const lines = [
    `# AI Baithak Karachi — Organiser Brief`,
    '',
    `## ${title}`,
    desc,
    '',
    `- **Date:** ${dateStr}`,
    `- **Time:** ${timeStr} (${lenMins} mins, Asia/Karachi)`,
    `- **Venue:** ${location}`,
    `- **Volunteer Speaker:** ${speakerText}`,
    `- **Target Seats:** ${seats}`,
    `- **Community Rules:** Free entry, volunteer-run, no sales pitches, no certificates or job promises.`,
  ];

  if (readiness) {
    lines.push('', '## Readiness');
    if (typeof readiness.score === 'number') {
      lines.push(`- **Score:** ${readiness.score}%`);
    }
    if (readiness.status) {
      lines.push(`- **Status:** ${readiness.status}`);
    }
    if (Array.isArray(readiness.blockers) && readiness.blockers.length > 0) {
      lines.push('- **Blockers:**');
      for (const b of readiness.blockers) {
        lines.push(`  - ${typeof b === 'string' ? b : b.label || b.message || JSON.stringify(b)}`);
      }
    }
  }

  if (rsvpSummary) {
    lines.push('', '## RSVP Summary');
    if (typeof rsvpSummary.total === 'number') lines.push(`- **Total RSVPs:** ${rsvpSummary.total}`);
    if (typeof rsvpSummary.confirmed === 'number') lines.push(`- **Confirmed:** ${rsvpSummary.confirmed}`);
    if (typeof rsvpSummary.checkedIn === 'number') lines.push(`- **Checked In:** ${rsvpSummary.checkedIn}`);
  }

  lines.push('', '## Run Sheet');
  if (Array.isArray(runSheet) && runSheet.length > 0) {
    lines.push('| Start | Mins | Segment | Notes |', '| --- | --- | --- | --- |');
    for (const item of runSheet) {
      const start = item.start || item.time || '-';
      const mins = item.mins || item.duration || '-';
      const seg = item.title || item.label || item.name || '-';
      const note = item.note || item.desc || '';
      lines.push(`| ${start} | ${mins} | ${seg} | ${note} |`);
    }
  } else {
    lines.push('_No run sheet items yet._');
  }

  return lines.join('\n') + '\n';
}

export function generatePrintableRunSheetHTML({
  plan = {},
  topic = {},
  venue = null,
  speaker = null,
  runSheet = [],
  readiness = null,
} = {}) {
  const title = topic.t || topic.title || plan.title || 'AI Baithak Karachi Session';
  const desc = topic.d || topic.desc || '';
  const dateStr = plan.date || 'Date TBC';
  const timeStr = plan.time || 'Time TBC';
  const lenMins = Number(plan.len) || 150;
  const seats = plan.seats || '[number]';
  const location = getLocationText(venue);
  const speakerText = speaker && speaker.name ? speaker.name : 'TBC';

  const rowsHtml =
    Array.isArray(runSheet) && runSheet.length > 0
      ? runSheet
          .map((item) => {
            const start = escapeHtml(item.start || item.time || '');
            const mins = escapeHtml(item.mins || item.duration || '');
            const seg = escapeHtml(item.title || item.label || item.name || '');
            const note = escapeHtml(item.note || item.desc || '');
            return `<tr><td>${start}</td><td>${mins}</td><td><strong>${seg}</strong></td><td>${note}</td></tr>`;
          })
          .join('\n')
      : '<tr><td colspan="4">No run sheet items yet.</td></tr>';

  const readinessHtml =
    readiness && (typeof readiness.score === 'number' || readiness.status)
      ? `<p class="meta"><strong>Readiness:</strong> ${escapeHtml(
          [
            typeof readiness.score === 'number' ? `${readiness.score}%` : '',
            readiness.status || '',
          ]
            .filter(Boolean)
            .join(' — ')
        )}</p>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Run Sheet — ${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #111; margin: 24px; line-height: 1.45; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .sub { color: #444; margin: 0 0 16px; }
    .meta { margin: 4px 0; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px; }
    th, td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f4f4f4; }
    .footer { margin-top: 20px; font-size: 12px; color: #555; border-top: 1px solid #ddd; padding-top: 8px; }
    @media print {
      body { margin: 0; }
      th { background: #eee !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <h1>AI Baithak Karachi — ${escapeHtml(title)}</h1>
  ${desc ? `<p class="sub">${escapeHtml(desc)}</p>` : ''}
  <p class="meta"><strong>Date &amp; Time:</strong> ${escapeHtml(dateStr)} · ${escapeHtml(timeStr)} (${escapeHtml(lenMins)} mins, Asia/Karachi)</p>
  <p class="meta"><strong>Venue:</strong> ${escapeHtml(location)} &nbsp;|&nbsp; <strong>Speaker:</strong> ${escapeHtml(speakerText)} &nbsp;|&nbsp; <strong>Seats:</strong> ${escapeHtml(seats)}</p>
  ${readinessHtml}
  <table>
    <thead>
      <tr><th>Start</th><th>Mins</th><th>Segment</th><th>Notes</th></tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  <p class="footer">AI Baithak Karachi · Free community session · Volunteer-run · No sales pitches</p>
</body>
</html>`;
}

export function generateVenuesCSV(venues = []) {
  const headers = [
    'id',
    'name',
    'area',
    'kind',
    'status',
    'capacity',
    'screen',
    'power',
    'step',
    'free',
    'lastUsed',
    'note',
    'sourceUrl',
  ];
  const lines = [headers.join(',')];
  for (const v of Array.isArray(venues) ? venues : []) {
    const row = headers.map((k) => escapeCsvCell(v && v[k] !== undefined ? v[k] : ''));
    lines.push(row.join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

export function generateRsvpsCSV(rsvps = [], { includeContacts = false } = {}) {
  const headers = [
    'id',
    'name',
    'skillLevel',
    'hasLaptop',
    'status',
    'checkedIn',
    'createdAt',
  ];
  if (includeContacts) headers.push('contact');

  const lines = [headers.join(',')];
  for (const r of Array.isArray(rsvps) ? rsvps : []) {
    const row = headers.map((k) => escapeCsvCell(r && r[k] !== undefined ? r[k] : ''));
    lines.push(row.join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

export function createSafePublicSnapshot(mem = {}) {
  const data = JSON.parse(JSON.stringify(mem || {}));
  data.speakers = {};

  if (Array.isArray(data.rsvps)) {
    data.rsvps = data.rsvps.map((r) => {
      if (!r || typeof r !== 'object') return r;
      const copy = { ...r };
      delete copy.email;
      delete copy.phone;
      delete copy.contact;
      return copy;
    });
  }

  return {
    exportedAt: new Date().toISOString(),
    publicSafe: true,
    data,
  };
}
