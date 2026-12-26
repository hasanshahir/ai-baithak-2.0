import crypto from 'node:crypto';
import {
  getPlan,
  getAllVenues,
  checkVenue,
  rankVenues,
  getSelectedTopic,
} from '../lib/engine.mjs';

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function getMemFromStore(store) {
  return store.getAll({ includePrivate: true }).collections;
}

function resolveCapacity(mem) {
  const plan = getPlan(mem);
  const venues = getAllVenues(mem);
  const chosenVenue = plan.venue ? venues.find((v) => v.id === plan.venue) || null : null;
  const venueCap = chosenVenue ? Number(chosenVenue.cap) || 0 : 0;
  if (venueCap > 0) {
    return { capacity: venueCap, capacityConfirmed: true, chosenVenue, plan };
  }
  const fallback = Math.max(1, Number(plan.seats) || 40);
  return { capacity: fallback, capacityConfirmed: false, chosenVenue, plan };
}

export function getRsvpSummary(mem) {
  const { capacity, capacityConfirmed } = resolveCapacity(mem);
  const rsvps = Object.values(mem?.rsvps || {});

  let confirmed = 0;
  let waitlist = 0;
  let checkedIn = 0;
  let laptopCount = 0;
  const skillBreakdown = { 1: 0, 2: 0, 3: 0 };

  for (const r of rsvps) {
    if (!r || typeof r !== 'object') continue;
    if (r.status === 'waitlist') waitlist += 1;
    else confirmed += 1;
    if (r.checkedIn) checkedIn += 1;
    if (r.hasLaptop) laptopCount += 1;
    const lvl = Number(r.skillLevel);
    if (lvl === 1 || lvl === 2 || lvl === 3) {
      skillBreakdown[lvl] += 1;
    } else {
      skillBreakdown[2] += 1;
    }
  }

  const total = confirmed + waitlist;
  const remainingSeats = Math.max(0, capacity - confirmed);

  let recommendedAud = 0;
  let recommendedAudReason = 'No RSVPs yet; defaulting to mixed audience.';

  if (total > 0) {
    const beginnerShare = skillBreakdown[1] / total;
    const advancedShare = skillBreakdown[3] / total;
    if (beginnerShare >= 0.5) {
      recommendedAud = 1;
      recommendedAudReason = `${Math.round(beginnerShare * 100)}% of RSVPs are beginners (level 1).`;
    } else if (advancedShare >= 0.5) {
      recommendedAud = 2;
      recommendedAudReason = `${Math.round(advancedShare * 100)}% of RSVPs are experienced builders (level 3).`;
    } else {
      recommendedAud = 0;
      recommendedAudReason = `Balanced mix across skill levels (L1: ${skillBreakdown[1]}, L2: ${skillBreakdown[2]}, L3: ${skillBreakdown[3]}).`;
    }
  }

  return {
    confirmed,
    waitlist,
    checkedIn,
    total,
    capacity,
    capacityConfirmed,
    remainingSeats,
    laptopCount,
    skillBreakdown,
    recommendedAud,
    recommendedAudReason,
  };
}

export function registerRsvp(store, payload = {}) {
  const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
  if (!rawName) {
    throw httpError(400, 'Name is required');
  }
  const name = rawName.slice(0, 100);

  const parsedSkill = Number(payload.skillLevel);
  const skillLevel = parsedSkill === 1 || parsedSkill === 2 || parsedSkill === 3 ? parsedSkill : 2;
  const hasLaptop = payload.hasLaptop === undefined ? true : Boolean(payload.hasLaptop);
  const idea = typeof payload.idea === 'string' ? payload.idea.trim().slice(0, 240) : '';
  const contact = typeof payload.contact === 'string' ? payload.contact.trim().slice(0, 120) : '';

  const mem = getMemFromStore(store);
  const { capacity } = resolveCapacity(mem);
  const currentSummary = getRsvpSummary(mem);
  const status = currentSummary.confirmed < capacity ? 'confirmed' : 'waitlist';

  const id = `rsvp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const rsvp = {
    id,
    name,
    skillLevel,
    hasLaptop,
    idea,
    status,
    checkedIn: false,
    checkedInAt: null,
    createdAt: new Date().toISOString(),
  };
  if (contact) {
    rsvp.contact = contact;
  }

  store.setDoc('rsvps', id, rsvp, 'attendee');
  const summary = getRsvpSummary(getMemFromStore(store));
  return { rsvp, summary };
}

export function updateRsvpCheckIn(store, id, checkedIn) {
  const existing = store.getDoc('rsvps', id);
  if (!existing) {
    throw httpError(404, `RSVP not found: ${id}`);
  }
  const nextCheckedIn = Boolean(checkedIn);
  const updated = {
    ...existing,
    checkedIn: nextCheckedIn,
    checkedInAt: nextCheckedIn ? new Date().toISOString() : null,
  };
  store.setDoc('rsvps', id, updated, 'organiser');
  const summary = getRsvpSummary(getMemFromStore(store));
  return { rsvp: updated, summary };
}

export function cancelRsvp(store, id) {
  const existing = store.getDoc('rsvps', id);
  if (!existing) {
    throw httpError(404, `RSVP not found: ${id}`);
  }

  const wasConfirmed = existing.status !== 'waitlist';
  store.deleteDoc('rsvps', id, 'organiser');

  let promotedRsvp = null;
  if (wasConfirmed) {
    const rsvps = Object.values(store.getCollection('rsvps'));
    const waitlisted = rsvps
      .filter((r) => r && r.status === 'waitlist')
      .sort((a, b) => {
        const ta = a.createdAt || '';
        const tb = b.createdAt || '';
        return ta < tb ? -1 : ta > tb ? 1 : 0;
      });

    if (waitlisted.length > 0) {
      const candidate = waitlisted[0];
      promotedRsvp = {
        ...candidate,
        status: 'confirmed',
        promotedAt: new Date().toISOString(),
      };
      store.setDoc('rsvps', candidate.id, promotedRsvp, 'system');
    }
  }

  const summary = getRsvpSummary(getMemFromStore(store));
  return { removedId: id, promotedRsvp, summary };
}

function advanceDateToSunday(dateStr, daysToAdd = 21) {
  const base = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? new Date(`${dateStr}T00:00:00Z`)
    : new Date();
  if (Number.isNaN(base.getTime())) return '';
  base.setUTCDate(base.getUTCDate() + daysToAdd);
  const dow = base.getUTCDay(); // 0 = Sunday
  if (dow !== 0) {
    // Snap to nearest upcoming Sunday (or same week Sunday if <=3 days away)
    const diff = dow <= 3 ? -dow : 7 - dow;
    base.setUTCDate(base.getUTCDate() + diff);
  }
  return base.toISOString().slice(0, 10);
}

export function archiveCurrentSession(
  store,
  { actualAttendance = null, notes = '', resetForNext = false, actor = 'organiser' } = {}
) {
  const mem = getMemFromStore(store);
  const plan = getPlan(mem);
  const topic = getSelectedTopic(mem);
  const venues = getAllVenues(mem);
  const venue = plan.venue ? venues.find((v) => v.id === plan.venue) || null : null;
  const speakerDoc = plan.speaker ? mem.speakers?.[plan.speaker] || null : null;

  let attendance = null;
  if (actualAttendance !== null && actualAttendance !== undefined && actualAttendance !== '') {
    const parsed = Number(actualAttendance);
    if (!Number.isInteger(parsed) || parsed < 0) {
      throw httpError(400, 'actualAttendance must be a non-negative integer or null');
    }
    attendance = parsed;
  }

  const archiveId = `session_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const archived = {
    id: archiveId,
    archivedAt: new Date().toISOString(),
    topicId: topic?.id || plan.topic || null,
    topicTitle: topic?.t || null,
    speakerName: speakerDoc?.name || null,
    venueId: venue?.id || plan.venue || null,
    venueName: venue?.n || null,
    venueArea: venue?.a || null,
    date: plan.date || null,
    time: plan.time || null,
    len: plan.len ?? null,
    actualAttendance: attendance,
    notes: typeof notes === 'string' ? notes.trim().slice(0, 1000) : '',
  };

  store.setDoc('archive', archiveId, archived, actor);

  if (venue) {
    const existingVenue = store.getDoc('venues', venue.id) || {};
    const noteLine = `[${plan.date || archived.archivedAt.slice(0, 10)}] Hosted "${topic?.t || 'AI Baithak'}"${
      attendance !== null ? ` (${attendance} attended)` : ''
    }${archived.notes ? `: ${archived.notes}` : ''}`;
    const prevNote = typeof existingVenue.note === 'string' ? existingVenue.note.trim() : '';
    const updatedVenue = {
      ...existingVenue,
      last: plan.date || archived.archivedAt.slice(0, 10),
      note: prevNote ? `${prevNote}\n${noteLine}` : noteLine,
    };
    store.setDoc('venues', venue.id, updatedVenue, actor);
  }

  let nextPlan = plan;
  if (resetForNext) {
    const currentRaw = store.getDoc('plan', 'current') || {};
    const updatedPlan = {
      ...currentRaw,
      date: advanceDateToSunday(plan.date, 21),
      topic: '',
      speaker: '',
      venue: '',
    };
    store.setDoc('plan', 'current', updatedPlan, actor);
    nextPlan = getPlan(getMemFromStore(store));

    const rsvpIds = Object.keys(store.getCollection('rsvps'));
    for (const rsvpId of rsvpIds) {
      store.deleteDoc('rsvps', rsvpId, actor);
    }
  }

  return { archived, nextPlan };
}

export function getOutreachReminders(mem, nowMs = Date.now()) {
  const plan = getPlan(mem);
  const venues = getAllVenues(mem);
  const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

  const flagged = [];
  const flaggedIds = new Set();

  for (const v of venues) {
    if (Number(v.st) !== 1) continue;
    const tsRaw = v.askedAt || v.updatedAt || null;
    const tsMs = tsRaw ? Date.parse(tsRaw) : NaN;
    const isStale = !tsRaw || Number.isNaN(tsMs) || nowMs - tsMs > FORTY_EIGHT_HOURS_MS;
    if (!isStale) continue;

    const checks = checkVenue(v, plan);
    const unconfirmedChecks = checks
      .filter((c) => c[0] === '?')
      .map((c) => c[1]);

    flaggedIds.add(v.id);
    flagged.push({
      id: v.id,
      name: v.n,
      area: v.a,
      askedAt: tsRaw,
      hoursSinceAsked: Number.isNaN(tsMs) ? null : Math.round((nowMs - tsMs) / (60 * 60 * 1000)),
      unconfirmedChecks,
    });
  }

  const ranked = rankVenues(mem);
  const backups = ranked
    .filter((v) => !flaggedIds.has(v.id) && (Number(v.st || 0) === 0 || Number(v.st) === 2))
    .slice(0, 2)
    .map((v) => ({
      id: v.id,
      name: v.n,
      area: v.a,
      status: Number(v.st || 0),
      cap: Number(v.cap) || 0,
    }));

  return {
    flagged,
    backups,
  };
}
