import { LEVEL, PAST, CRIT, NEEDS, TOPICS, BASICS, VENUES, STATUS, DEF } from './data.mjs';

const STOPWORDS = new Set([
  'build', 'with', 'your', 'first', 'beyond', 'session',
  'into', 'from', 'that', 'this', 'make',
]);

const PK_HOLIDAYS = {
  '02-05': 'Kashmir Solidarity Day',
  '03-23': 'Pakistan Day',
  '05-01': 'Labour Day',
  '08-14': 'Independence Day',
  '11-09': 'Iqbal Day',
  '12-25': 'Quaid-e-Azam Day',
};

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function parseDate(s) {
  return new Date(s + 'T12:00:00Z');
}

function formatISODate(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function extractKeywords(text) {
  const words = String(text || '').toLowerCase().match(/[a-z]{4,}/g) || [];
  return [...new Set(words.filter((w) => !STOPWORDS.has(w)))];
}

export function getPlan(mem) {
  return { ...DEF, ...(mem?.plan?.current || {}) };
}

export function getAllPast(mem) {
  const archived = Object.values(mem?.archive || {})
    .filter((a) => a && (a.title || a.t) && a.date)
    .map((a) => [a.title || a.t, a.date]);
  const combined = [...archived, ...PAST];
  const seen = new Set();
  const deduped = [];
  for (const [title, date] of combined) {
    const key = `${String(title).toLowerCase()}|${date}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push([title, date]);
    }
  }
  return deduped.sort((a, b) => String(b[1]).localeCompare(String(a[1])));
}

export function getAllTopics(mem) {
  return [
    ...TOPICS,
    ...Object.entries(mem?.topics || {}).map(([id, t]) => ({ ...t, id, own: 1 })),
  ];
}

export function getVotes(mem, id) {
  return mem?.plan?.current?.votes?.[id] || 0;
}

export function checkTopicOverlap(title, pastList = PAST) {
  const titleWords = extractKeywords(title);
  const matches = [];
  for (const [session, date] of pastList) {
    const pastWords = extractKeywords(session);
    const matchedWords = titleWords.filter((w) => pastWords.includes(w));
    if (matchedWords.length) {
      matches.push({ session, date, matchedWords });
    }
  }
  return { overlaps: matches.length > 0, matches };
}

export function rankTopics(mem) {
  const p = getPlan(mem);
  const T = getAllTopics(mem);
  const pastList = getAllPast(mem);
  const mx = Math.max(0, ...T.map((t) => getVotes(mem, t.id)));

  return T.map((t) => {
    const votesCount = getVotes(mem, t.id);
    const f = {
      aud: p.aud == 0 ? [0, 5, 4, 2][t.l] : 5 - 2 * Math.abs(t.l - p.aud),
      next: t.r[0],
      hands: t.r[1],
      light: t.r[2],
      local: t.r[3],
      votes: mx ? (votesCount / mx) * 5 : null,
    };
    let a = 0;
    let b = 0;
    for (const [k, , d] of CRIT) {
      const w = p.w?.[k] ?? d;
      if (f[k] !== null) {
        a += w * f[k];
        b += w * 5;
      }
    }
    return {
      ...t,
      f,
      s: b ? Math.round((a / b) * 100) : 0,
      overlap: checkTopicOverlap(t.t, pastList),
      votesCount,
    };
  }).sort((x, y) => y.s - x.s || y.votesCount - x.votesCount);
}

export function getSelectedTopic(mem) {
  const p = getPlan(mem);
  const R = rankTopics(mem);
  const picked = p.topic ? R.find((t) => t.id === p.topic) : null;
  if (picked) {
    return { topic: picked, isPicked: true };
  }
  return { topic: R[0], isPicked: false };
}

export function getSpeakerQuals(topic) {
  return [
    ...topic.must.map((c, i) => [topic.id + '_' + i, c, 1]),
    ...BASICS.map((c, i) => ['u_' + i, c, 0]),
  ];
}

export function getSpeakerVerdict(speaker, topic) {
  const v = getSpeakerQuals(topic).map(([k, , m]) => [Number(speaker?.s?.[k] ?? -1), m]);
  const must = v.filter((x) => x[1]).map((x) => x[0]);
  const base = v.filter((x) => !x[1]).map((x) => x[0]);
  const no = must.filter((x) => x === 0).length;

  if (base[3] === 0) return ['Not suitable', 'The no-sales, no-promises rule is not negotiable.'];
  if (base[4] === 0) return ['Not available', 'Keep them in mind for another date.'];
  if (no > 1) return ['Try another topic', 'Two or more topic requirements are missing.'];
  if (no === 1) return ['Pair with a co-host', 'Find someone who covers the missing requirement.'];
  if ([...must, ...base].every((x) => x === 2)) return ['Ready to invite', 'Every requirement has clear evidence.'];
  if (must.every((x) => x === 2)) return ['Check the basics', 'The topic knowledge is there.'];
  return ['Ask for more', 'Some topic requirements are unproven.'];
}

export function matchCoHosts(speakersMap = {}, topic) {
  const entries = Object.entries(speakersMap || {});
  const mustKeys = topic.must.map((c, i) => [topic.id + '_' + i, c]);
  const totalMust = mustKeys.length;

  const eligible = entries
    .map(([id, sp]) => ({ id, sp, verdict: getSpeakerVerdict(sp, topic)[0] }))
    .filter((x) => x.verdict !== 'Not suitable' && x.verdict !== 'Not available');

  const needPair = eligible.filter(
    (x) => x.verdict === 'Pair with a co-host' || x.verdict === 'Ask for more'
  );

  const seenPairs = new Set();
  const pairs = [];

  for (const primary of needPair) {
    for (const cohost of eligible) {
      if (primary.id === cohost.id) continue;
      const pairKey = [primary.id, cohost.id].sort().join('|');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      let coveredCount = 0;
      const newlyCovered = [];
      const missingAfterPair = [];

      for (const [k, label] of mustKeys) {
        const scoreA = Number(primary.sp?.s?.[k] ?? -1);
        const scoreB = Number(cohost.sp?.s?.[k] ?? -1);
        const combined = Math.max(scoreA, scoreB);
        if (combined === 2) {
          coveredCount++;
          if (scoreA < 2 && scoreB === 2) {
            newlyCovered.push(label);
          }
        } else {
          missingAfterPair.push(label);
        }
      }

      pairs.push({
        primaryId: primary.id,
        primaryName: primary.sp?.name || primary.id,
        cohostId: cohost.id,
        cohostName: cohost.sp?.name || cohost.id,
        coveredCount,
        totalMust,
        newlyCovered,
        missingAfterPair,
        combinedReady: coveredCount === totalMust,
      });
    }
  }

  return pairs.sort(
    (a, b) => Number(b.combinedReady) - Number(a.combinedReady) || b.coveredCount - a.coveredCount
  );
}

export function getAllVenues(mem) {
  const overrides = mem?.venues || {};
  const base = VENUES.map((v) => ({ ...v, ...(overrides[v.id] || {}) }));
  for (const [id, v] of Object.entries(overrides)) {
    if (v?.own) {
      base.push({ ...v, id });
    }
  }
  return base;
}

export function checkVenue(venue, plan) {
  const needs = plan?.needs || [];
  const seats = plan?.seats || DEF.seats;
  return [
    [venue.cap ? (venue.cap >= seats ? 'y' : 'n') : '?', venue.cap ? `Holds ${venue.cap}` : `Holds ${seats}?`],
    ...NEEDS.filter((n) => needs.includes(n[0])).map(([k, l]) => [venue[k] || '?', l]),
  ];
}

export function rankVenues(mem, filters = {}) {
  const p = getPlan(mem);
  const { topic: t } = getSelectedTopic(mem);
  const V = getAllVenues(mem);
  const q = String(filters.q || '').toLowerCase();
  const area = filters.area || '';
  const pastOnly = Boolean(filters.pastOnly);
  const minSeats = Number(filters.minSeats) || 0;
  const onlyOffered = Boolean(filters.onlyOffered);

  return V.filter((x) => {
    if (q && !(x.n + ' ' + x.a + ' ' + (x.k || '')).toLowerCase().includes(q)) return false;
    if (area && x.a !== area) return false;
    if (pastOnly && !x.last) return false;
    if (minSeats && (!x.cap || x.cap < minSeats)) return false;
    if (onlyOffered && (x.st || 0) !== 2) return false;
    return true;
  })
    .map((x) => {
      const checks = checkVenue(x, p);
      const confirmedCount = checks.filter((y) => y[0] === 'y').length;
      const failedCount = checks.filter((y) => y[0] === 'n').length;
      const unknownCount = checks.filter((y) => y[0] === '?').length;
      let score =
        confirmedCount * 3 -
        failedCount * 4 +
        (x.last ? 2 : 0) -
        (x.low ? 4 : 0) +
        ((x.st || 0) == 2 ? 6 : x.st == 3 ? -30 : 0);
      if (Boolean(x.out) !== Boolean(t?.walk)) {
        score -= t?.walk ? 0 : 12;
      } else if (t?.walk) {
        score += 20;
      }
      return {
        ...x,
        checks,
        score,
        unknownCount,
        failedCount,
        confirmedCount,
      };
    })
    .sort((a, b) => b.score - a.score || (a.last || '9').localeCompare(b.last || '9'));
}

export function clockFormat(timeStr, offsetMinutes = 0) {
  const [h, n] = String(timeStr || '14:00').split(':').map(Number);
  const x = (((h * 60 + n + offsetMinutes) % 1440) + 1440) % 1440;
  return `${((Math.floor(x / 60) + 11) % 12) + 1}:${String(x % 60).padStart(2, '0')} ${x >= 720 ? 'PM' : 'AM'}`;
}

export function buildRunSheet(topic, plan) {
  const p = plan || DEF;
  const m = (p.len || DEF.len) - 20;
  const r = (x) => Math.round((m * x) / 500) * 5;
  const split = topic?.split || [20, 55, 25];
  const w = r(split[0]);
  const b = r(split[1]);
  const blocks = [
    ['Arrive and settle', 10],
    [topic?.walk ? 'Watch: set the question' : 'Watch: a working demo', w],
    [topic?.walk ? 'Walk in pairs' : 'Build: laptops open', b],
    ['Talk: the room responds', m - w - b],
    ['Share, photo and next date', 10],
  ];

  let offset = 0;
  return blocks.map(([label, minutes]) => {
    const startOffset = offset;
    const endOffset = offset + minutes;
    offset = endOffset;
    return {
      label,
      minutes,
      startOffset,
      endOffset,
      startClock: p.time ? clockFormat(p.time, startOffset) : `${startOffset} min`,
      endClock: p.time ? clockFormat(p.time, endOffset) : `${endOffset} min`,
    };
  });
}

function getDateConflicts(dateStr, timeStr) {
  const warnings = [];
  if (!dateStr) return warnings;

  const d = parseDate(dateStr);
  const dow = d.getUTCDay();
  const mmdd = dateStr.slice(5);

  if (dateStr >= '2027-02-08' && dateStr <= '2027-03-11') {
    warnings.push({
      severity: 'warn',
      code: 'ramadan_eid_fitr',
      message: 'Likely falls in Ramadan or Eid al-Fitr 2027, depending on the moon.',
      suggestion: 'Consider an after-iftar start at 20:00.',
    });
  }
  if (dateStr >= '2027-05-16' && dateStr <= '2027-05-20') {
    warnings.push({
      severity: 'warn',
      code: 'eid_adha',
      message: 'Likely falls during Eid al-Adha 2027.',
      suggestion: 'Pick a weekend before or after the Eid holiday.',
    });
  }
  if (dateStr >= '2027-06-14' && dateStr <= '2027-06-16') {
    warnings.push({
      severity: 'warn',
      code: 'ashura',
      message: 'Likely falls during Ashura (9-10 Muharram) 2027.',
      suggestion: 'Move to another weekend due to processions and road closures in Karachi.',
    });
  }
  if (PK_HOLIDAYS[mmdd]) {
    warnings.push({
      severity: 'warn',
      code: 'pk_holiday',
      message: `Falls on ${PK_HOLIDAYS[mmdd]} (Pakistan public holiday).`,
      suggestion: 'Check venue availability or move to an adjacent weekend.',
    });
  }
  if (dow >= 1 && dow <= 5) {
    warnings.push({
      severity: 'warn',
      code: 'weekday',
      message: `${DAYS_OF_WEEK[dow]} is a weekday; attendance is usually lower for students and working professionals.`,
      suggestion: 'Prefer a Saturday or Sunday.',
    });
  }
  if (dow === 5 && timeStr) {
    const [h, m] = String(timeStr).split(':').map(Number);
    const mins = h * 60 + m;
    if (mins >= 12 * 60 && mins <= 14 * 60 + 45) {
      warnings.push({
        severity: 'error',
        code: 'jummah_clash',
        message: 'Start time clashes with Friday Jummah prayers (12:00–14:45).',
        suggestion: 'Start after 15:00 or move to Saturday/Sunday.',
      });
    }
  }
  return warnings;
}

export function checkKarachiDate(dateStr, timeStr = '14:00', pastList = PAST) {
  const latestPast = pastList?.[0]?.[1] || PAST[0][1];
  const d = dateStr ? parseDate(dateStr) : null;
  const dow = d ? d.getUTCDay() : null;
  const isWeekend = dow === 0 || dow === 6;
  const gapDays = d && latestPast ? Math.round((d - parseDate(latestPast)) / 864e5) : null;

  const warnings = dateStr ? getDateConflicts(dateStr, timeStr) : [];
  if (gapDays !== null && gapDays <= 0) {
    warnings.unshift({
      severity: 'error',
      code: 'not_after_last',
      message: 'This date is not after the most recent past session.',
      suggestion: 'Choose a date at least 14–21 days after the last session.',
    });
  }

  const todayMs = Date.now();
  const minAfterPastMs = parseDate(latestPast).getTime() + 14 * 864e5;
  const startMs = Math.max(todayMs, minAfterPastMs);
  const cursor = new Date(startMs);
  cursor.setUTCHours(12, 0, 0, 0);

  const suggestedDates = [];
  for (let i = 0; i < 120 && suggestedDates.length < 3; i++) {
    const dayOfWeek = cursor.getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      const iso = formatISODate(cursor);
      const conflicts = getDateConflicts(iso, '14:00');
      if (conflicts.length === 0) {
        suggestedDates.push(iso);
      }
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    date: dateStr || '',
    gapDays,
    dayOfWeek: dow !== null ? DAYS_OF_WEEK[dow] : null,
    isWeekend,
    warnings,
    suggestedDates,
  };
}

export function computeReadiness(mem) {
  const p = getPlan(mem);
  const { topic, isPicked } = getSelectedTopic(mem);
  const venues = getAllVenues(mem);
  const venue = venues.find((v) => v.id === p.venue) || null;
  const speaker = p.speaker ? mem?.speakers?.[p.speaker] || null : null;
  const pastList = getAllPast(mem);
  const dateCheck = checkKarachiDate(p.date, p.time, pastList);

  const blockers = [];
  let topicScore = 0;
  let speakerScore = 0;
  let venueScore = 0;
  let dateScore = 0;

  if (isPicked) {
    topicScore = 20;
  } else {
    blockers.push({
      area: 'topic',
      severity: 'warn',
      message: 'Confirm the topic. The top-scoring one is standing in.',
    });
  }

  if (!speaker) {
    blockers.push({ area: 'speaker', severity: 'error', message: 'Pick a speaker.' });
  } else {
    const [label, reason] = getSpeakerVerdict(speaker, topic);
    if (label === 'Ready to invite') {
      speakerScore = 30;
    } else {
      blockers.push({
        area: 'speaker',
        severity: 'error',
        message: `${speaker.name}: ${label}. ${reason}`,
      });
    }
  }

  if (!venue) {
    blockers.push({ area: 'venue', severity: 'error', message: 'Pick a room.' });
  } else {
    const checks = checkVenue(venue, p);
    const allConfirmed = checks.every((c) => c[0] === 'y');
    const isOffered = (venue.st || 0) === 2;
    if (isOffered && allConfirmed) {
      venueScore = 30;
    } else {
      if (!isOffered) {
        blockers.push({
          area: 'venue',
          severity: 'error',
          message: `${venue.n} has not offered the room yet (${STATUS[venue.st || 0]}).`,
        });
      }
      for (const [st, label] of checks) {
        if (st !== 'y') {
          blockers.push({
            area: 'venue',
            severity: st === 'n' ? 'error' : 'warn',
            message: `${venue.n}: ${st === 'n' ? 'does not meet' : 'confirm'} "${label.replace('?', '')}".`,
          });
        }
      }
    }
  }

  if (!p.date) {
    blockers.push({ area: 'date', severity: 'error', message: 'Set a date.' });
  } else if (dateCheck.warnings.length === 0) {
    dateScore = 20;
  } else {
    for (const w of dateCheck.warnings) {
      blockers.push({ area: 'date', severity: w.severity, message: w.message });
    }
  }

  const score = topicScore + speakerScore + venueScore + dateScore;
  const status = score === 100 ? 'ready' : score >= 50 ? 'almost' : 'blocked';
  const daysUntilSession = p.date
    ? Math.round((parseDate(p.date).getTime() - Date.now()) / 864e5)
    : null;

  const breakdown = {
    topic: topicScore,
    speaker: speakerScore,
    venue: venueScore,
    date: dateScore,
  };

  const summary =
    status === 'ready'
      ? 'Topic, speaker, room and date are all settled.'
      : `${blockers.length} open item${blockers.length === 1 ? '' : 's'} remaining (${score}/100 ready).`;

  return {
    score,
    status,
    blockers,
    daysUntilSession,
    breakdown,
    summary,
  };
}

export function computeSessionAnalytics(mem) {
  const pastList = getAllPast(mem);
  const totalSessions = pastList.length;

  const sortedAsc = [...pastList].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  const gaps = [];
  for (let i = 1; i < sortedAsc.length; i++) {
    const diff = Math.round((parseDate(sortedAsc[i][1]) - parseDate(sortedAsc[i - 1][1])) / 864e5);
    if (diff > 0) gaps.push(diff);
  }

  const avgDaysBetween = gaps.length
    ? Math.round((gaps.reduce((sum, x) => sum + x, 0) / gaps.length) * 10) / 10
    : 0;
  const minDaysBetween = gaps.length ? Math.min(...gaps) : 0;
  const maxDaysBetween = gaps.length ? Math.max(...gaps) : 0;

  const venues = getAllVenues(mem);
  const venueHostFrequency = {};
  const areasSet = new Set();

  for (const v of venues) {
    if (v.a && v.a !== 'Area not listed') areasSet.add(v.a);
    if (v.h) {
      const matchNums = v.h.match(/\d+/g);
      const count = v.h.toLowerCase().includes('sessions') && matchNums ? matchNums.length : 1;
      venueHostFrequency[v.n] = (venueHostFrequency[v.n] || 0) + count;
    }
  }

  for (const a of Object.values(mem?.archive || {})) {
    if (a?.venueName) {
      venueHostFrequency[a.venueName] = (venueHostFrequency[a.venueName] || 0) + 1;
    }
  }

  const topHostEntry = Object.entries(venueHostFrequency).sort((a, b) => b[1] - a[1])[0] || null;
  const topHost = topHostEntry ? { name: topHostEntry[0], count: topHostEntry[1] } : null;

  const topics = getAllTopics(mem);
  const topicLevelDistribution = {
    [LEVEL[1]]: 0,
    [LEVEL[2]]: 0,
    [LEVEL[3]]: 0,
  };
  for (const t of topics) {
    const label = LEVEL[t.l];
    if (label) topicLevelDistribution[label] = (topicLevelDistribution[label] || 0) + 1;
  }

  const rsvps = Object.values(mem?.rsvps || {}).filter(Boolean);
  let rsvpSkillMix = null;
  if (rsvps.length > 0) {
    const counts = { 1: 0, 2: 0, 3: 0 };
    for (const r of rsvps) {
      const lvl = Number(r.level || r.l || 1);
      if (counts[lvl] !== undefined) counts[lvl]++;
    }
    const total = rsvps.length;
    const dominantLevel = Number(
      Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    );
    const pctBeginner = Math.round((counts[1] / total) * 100);
    const recommendation =
      pctBeginner >= 50
        ? 'Most people are new to AI — keep setup light and pair beginners with builders.'
        : counts[3] / total >= 0.4
          ? 'Strong builder turnout — include a deeper technical challenge or eval track.'
          : 'Mixed room — keep the 20/55/25 watch/build/talk split with beginner checkpoints.';
    rsvpSkillMix = {
      total,
      counts: {
        [LEVEL[1]]: counts[1],
        [LEVEL[2]]: counts[2],
        [LEVEL[3]]: counts[3],
      },
      dominantLevel: LEVEL[dominantLevel],
      recommendation,
    };
  }

  return {
    totalSessions,
    avgDaysBetween,
    minDaysBetween,
    maxDaysBetween,
    venueHostFrequency,
    topHost,
    areasCovered: [...areasSet].sort(),
    topicLevelDistribution,
    rsvpSkillMix,
  };
}
