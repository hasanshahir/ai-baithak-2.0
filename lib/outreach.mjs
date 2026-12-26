const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateHuman(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return 'a date to be agreed';
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr.trim() || 'a date to be agreed';
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(d.getTime())) return 'a date to be agreed';
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function buildWhatsAppUrl(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(String(text ?? ''));
}

export function buildMailtoUrl(subject, body) {
  return (
    'mailto:?subject=' +
    encodeURIComponent(String(subject ?? '')) +
    '&body=' +
    encodeURIComponent(String(body ?? ''))
  );
}

function wrapEntry(subject, text, extra = {}) {
  return {
    subject,
    text,
    whatsappUrl: buildWhatsAppUrl(text),
    mailtoUrl: buildMailtoUrl(subject, text),
    ...extra,
  };
}

function truncate280(str) {
  const s = String(str ?? '').trim();
  if (s.length <= 280) return s;
  return s.slice(0, 277).trimEnd() + '...';
}

function getVenueLabel(venue) {
  if (!venue || !venue.name) return 'Venue TBC';
  const confirmed = !venue.status || venue.status === 'confirmed' || venue.status === 'used';
  const base = venue.area ? `${venue.name} (${venue.area})` : venue.name;
  return confirmed ? base : `${base} (TBC)`;
}

function isVenueConfirmed(venue) {
  return Boolean(venue && venue.name && (venue.status === 'confirmed' || venue.status === 'used'));
}

function isSpeakerConfirmed(speaker) {
  return Boolean(speaker && speaker.name && (!speaker.status || speaker.status === 'confirmed'));
}

function getUnconfirmedChecks(venueChecks = []) {
  if (!Array.isArray(venueChecks)) return [];
  return venueChecks
    .filter((c) => c && (c.state === '?' || c.status === '?' || c.confirmed === false || c.ok === false))
    .map((c) => c.label || c.name || c.key || String(c))
    .filter(Boolean);
}

function formatRunSheetSplit(runSheet = [], plan = {}) {
  if (Array.isArray(runSheet) && runSheet.length > 0) {
    return runSheet
      .map((item) => {
        const time = item.start || item.time || '';
        const mins = item.mins || item.duration || '';
        const title = item.title || item.label || item.name || 'Segment';
        const prefix = time ? `${time} — ` : '';
        const suffix = mins ? ` (${mins} min)` : '';
        return `• ${prefix}${title}${suffix}`;
      })
      .join('\n');
  }
  const len = Number(plan.len) || 150;
  return `• Watch (demo & walkthrough) · Build (hands-on practice) · Talk (open Q&A) — ${len} mins total`;
}

export function buildOutreachPack({
  plan = {},
  topic = {},
  venue = null,
  speaker = null,
  cohost = null,
  runSheet = [],
  venueChecks = [],
  rsvpSummary = null,
} = {}) {
  const title = topic.t || topic.title || plan.title || 'AI Baithak Karachi Session';
  const desc = topic.d || topic.desc || '';
  const must = topic.must || '';
  const ask = topic.ask || '';
  const dateHuman = formatDateHuman(plan.date);
  const timeStr = plan.time || 'time to be agreed';
  const lenMins = Number(plan.len) || 150;
  const seats = plan.seats ? `${plan.seats}` : '[number]';
  const venueLabel = getVenueLabel(venue);
  const venueConfirmed = isVenueConfirmed(venue);
  const speakerConfirmed = isSpeakerConfirmed(speaker);
  const unconfirmed = getUnconfirmedChecks(venueChecks);

  // 1. venueRequest
  const venueGreeting = venue && venue.name ? `Salam ${venue.name} team,` : 'Salam,';
  const checksBlock =
    unconfirmed.length > 0
      ? `\nBefore we confirm, could you please check these unconfirmed items?\n${unconfirmed.map((u) => `- ${u}`).join('\n')}\n`
      : '\nCould you let us know if the room, projector/screen, power strips, and step-free access are available?\n';
  const venueRequestText = [
    venueGreeting,
    '',
    `We are planning an AI Baithak Karachi community session on "${title}" for ${dateHuman} at ${timeStr} (~${lenMins} mins, around ${seats} seats).`,
    '',
    'AI Baithak is a free, volunteer-run Karachi learning group — no entry fees, no sponsors pushing sales pitches, and no certificates or job promises. We just meet to watch a practical demo, build together, and talk openly.',
    checksBlock.trimEnd(),
    '',
    'Please let us know if this slot works and if there are any house rules we should share with attendees.',
    '',
    'Thanks,',
    'AI Baithak Karachi Organisers',
  ].join('\n');
  const venueRequest = wrapEntry(
    `AI Baithak Karachi — Venue request for ${dateHuman}`,
    venueRequestText
  );

  // 2. venueFollowUp
  const followUpItems =
    unconfirmed.length > 0
      ? unconfirmed.map((u) => `- ${u}`).join('\n')
      : '- Confirming room availability and basic AV/power setup';
  const venueFollowUpText = [
    venueGreeting,
    '',
    `Just a polite 48-hour follow-up on our AI Baithak Karachi request for "${title}" (${dateHuman}, ${timeStr}).`,
    '',
    'We only need to confirm these remaining items before we open RSVPs:',
    followUpItems,
    '',
    'No rush if the space is booked — just let us know either way so we can plan accordingly.',
    '',
    'Shukriya,',
    'AI Baithak Karachi Organisers',
  ].join('\n');
  const venueFollowUp = wrapEntry(
    `Follow-up: AI Baithak Karachi venue check (${dateHuman})`,
    venueFollowUpText
  );

  // 3. speakerInvite
  const speakerGreeting = speaker && speaker.name ? `Salam ${speaker.name},` : 'Salam,';
  const speakerDetails = [
    must ? `What attendees should walk away with: ${must}` : '',
    ask ? `Suggested demo/prompt for the session: ${ask}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const speakerInviteText = [
    speakerGreeting,
    '',
    `Would you be open to leading a volunteer session at AI Baithak Karachi on "${title}"?`,
    `Planned slot: ${dateHuman} at ${timeStr} (${lenMins} mins, ${venueLabel}).`,
    desc ? `\nSession focus: ${desc}` : '',
    speakerDetails ? `\n${speakerDetails}` : '',
    '',
    'A quick note on how AI Baithak works:',
    '- Completely free for attendees and volunteer-led (no speaker fees, no sponsorships).',
    '- No sales pitches, product promos, or job/certificate promises — just honest, practical walkthroughs and hands-on building.',
    '',
    'Let us know if the date works or if you prefer a different angle.',
    '',
    'Best,',
    'AI Baithak Karachi Organisers',
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');
  const speakerInvite = wrapEntry(
    `Volunteer speaker invite: ${title} — AI Baithak Karachi`,
    speakerInviteText
  );

  // 4. cohostInvite
  const cohostName = (cohost && (cohost.name || cohost.org)) || (typeof cohost === 'string' ? cohost : '');
  const cohostGreeting = cohostName ? `Salam ${cohostName} team,` : 'Salam,';
  const speakerMention = speakerConfirmed
    ? `We have ${speaker.name} lined up to lead the walkthrough.`
    : 'We are currently confirming a volunteer practitioner to lead the walkthrough.';
  const cohostInviteText = [
    cohostGreeting,
    '',
    `We would love to co-host an upcoming AI Baithak Karachi session with you on "${title}" (${dateHuman}, ${timeStr}, ${venueLabel}).`,
    speakerMention,
    '',
    'As always, AI Baithak sessions are free entry, volunteer-run, and strictly no-sales — focused on practical demos, hands-on practice, and honest community Q&A (no certificates or placement claims).',
    '',
    'If you are up for co-hosting, we can split community outreach and on-the-day facilitation. Let us know what works best!',
    '',
    'Warm regards,',
    'AI Baithak Karachi Organisers',
  ].join('\n');
  const cohostInvite = wrapEntry(
    `Co-host invite: AI Baithak Karachi — ${title}`,
    cohostInviteText
  );

  // 5. whatsappAnnouncement
  const runSplit = formatRunSheetSplit(runSheet, plan);
  const waSpeakerLine = speakerConfirmed ? `Volunteer speaker: ${speaker.name}` : 'Volunteer speaker: TBC';
  const whatsappAnnouncementText = [
    `*AI Baithak Karachi — ${title}*`,
    desc ? desc : '',
    '',
    `Date: ${dateHuman}`,
    `Time: ${timeStr} (${lenMins} mins)`,
    `Venue: ${venueConfirmed ? venueLabel : 'Venue TBC'}`,
    waSpeakerLine,
    `Seats: ${seats} (free entry)`,
    '',
    '*Format (Watch · Build · Talk):*',
    runSplit,
    '',
    'Bring a laptop if you have one (beginners welcome).',
    'Free community session · Volunteer-run · No sales pitches, no certificates, no hype.',
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');
  const whatsappAnnouncement = wrapEntry(
    `AI Baithak Karachi: ${title} (${dateHuman})`,
    whatsappAnnouncementText
  );

  // 6. romanUrduAnnouncement
  const ruVenue = venueConfirmed ? venueLabel : 'Venue TBC';
  const romanUrduAnnouncementText = [
    `Salam Karachi! AI Baithak ka agla free community session aa raha hai:`,
    '',
    `Topic: ${title}`,
    `Din: ${dateHuman} | Waqt: ${timeStr}`,
    `Jagah: ${ruVenue}`,
    '',
    'Yeh bilkul free aur volunteer-run baithak hai — pehle practical demo dekhein ge, phir saath mil kar try karein ge, aur aakhir mein khul kar sawal jawab hon ge.',
    'Beginners bhi zaroor aayein; agar laptop hai toh saath le aayein (na ho toh bhi seekh sakte hain).',
    'Koi entry fee nahi, koi sales pitch nahi, aur koi certificate ya job ka wada nahi — sirf seedha seekhna aur share karna.',
  ].join('\n');
  const romanUrduAnnouncement = wrapEntry(
    `AI Baithak Karachi — ${title} (Roman Urdu Invite)`,
    romanUrduAnnouncementText
  );

  // 7. linkedinPost
  const liCredits = [
    venueConfirmed ? `Hosted at ${venueLabel}.` : 'Venue TBC (Karachi).',
    speakerConfirmed ? `Volunteer walkthrough by ${speaker.name}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const linkedinPostText = [
    `Next up at AI Baithak Karachi: ${title}`,
    '',
    desc || 'A practical, hands-on community session in Karachi focused on learning by building together.',
    '',
    `When: ${dateHuman} · ${timeStr} (${lenMins} mins)`,
    liCredits,
    '',
    'How we run AI Baithak:',
    '- Free entry, volunteer speakers, zero sales pitches.',
    '- Watch a real demo, try it hands-on, and discuss honestly.',
    '- No certificates or job promises — just a welcoming Karachi community learning together.',
    '',
    'Drop a comment or DM if you want the RSVP link.',
  ].join('\n');
  const linkedinPost = wrapEntry(
    `AI Baithak Karachi: ${title}`,
    linkedinPostText
  );

  // 8. xThread (3 posts, each <= 280 chars)
  const p1 = truncate280(
    `AI Baithak Karachi: "${title}" on ${dateHuman} at ${timeStr}. ${venueConfirmed ? venueLabel : 'Venue TBC'}. Free entry, volunteer-run, no sales pitches. 1/3`
  );
  const p2 = truncate280(
    `Format: Watch a practical demo, Build hands-on together, and Talk openly in Q&A (${lenMins} mins). ${speakerConfirmed ? `Led by volunteer ${speaker.name}. ` : ''}Beginners welcome — bring a laptop if you have one. 2/3`
  );
  const p3 = truncate280(
    `No sponsors pitching products, no certificates, no job promises — just Karachi folks learning AI practically. Reply for the RSVP link (${seats} seats). 3/3`
  );
  const posts = [p1, p2, p3];
  const xThread = wrapEntry(
    `X Thread: AI Baithak Karachi — ${title}`,
    posts.join('\n\n'),
    { posts }
  );

  // 9. postSessionThankYou
  const checkedInCount =
    rsvpSummary && typeof rsvpSummary.checkedIn === 'number' && rsvpSummary.checkedIn > 0
      ? String(rsvpSummary.checkedIn)
      : '[number]';
  const thanksCredits = [
    venueConfirmed ? `Big thanks to ${venueLabel} for hosting the space.` : '',
    speakerConfirmed ? `Huge appreciation to ${speaker.name} for volunteering their time and walking us through "${title}".` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const postSessionThankYouText = [
    `Shukriya to everyone who joined AI Baithak Karachi for "${title}" on ${dateHuman}!`,
    '',
    `Around ${checkedInCount} community members showed up to watch, build, and ask thoughtful questions.`,
    thanksCredits || 'Thank you to our volunteer contributors and hosts for making the session possible.',
    '',
    'AI Baithak stays free, volunteer-run, and pitch-free because of people who show up to share honestly. See you at the next baithak!',
  ].join('\n');
  const postSessionThankYou = wrapEntry(
    `Thank you — AI Baithak Karachi (${title})`,
    postSessionThankYouText
  );

  return {
    venueRequest,
    venueFollowUp,
    speakerInvite,
    cohostInvite,
    whatsappAnnouncement,
    romanUrduAnnouncement,
    linkedinPost,
    xThread,
    postSessionThankYou,
  };
}
