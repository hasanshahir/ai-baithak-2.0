/* Collapsible Operations & Export Studio (.ca-ops-wrap)
   Content Architecture styled — plain browser IIFE, zero build step. */
(function (global) {
  'use strict';

  if (global.__CA_OPS_STUDIO_LOADED__) return;
  global.__CA_OPS_STUDIO_LOADED__ = true;

  var L = global.Planner || {};
  var $ = function (id) {
    return document.getElementById(id);
  };

  function esc(s) {
    if (typeof L.esc === 'function') return L.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return '&#' + c.charCodeAt(0) + ';';
    });
  }

  function say(msg) {
    if (typeof L.say === 'function') {
      L.say(msg);
      return;
    }
    var toast = $('toast');
    if (toast) {
      toast.textContent = msg;
      toast.hidden = false;
      clearTimeout(say._t);
      say._t = setTimeout(function () {
        toast.hidden = true;
      }, 3600);
    }
  }

  function safeUrl(raw, opts) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    if (opts && opts.allowRelativeApi && /^\/api\/[a-z0-9/_.-]+$/i.test(s)) {
      return s;
    }
    try {
      var parsed = new URL(s, global.location ? global.location.href : 'https://localhost');
      var proto = parsed.protocol.toLowerCase();
      if (proto === 'http:' || proto === 'https:') {
        return /^https?:\/\//i.test(s) ? s : '';
      }
      if (opts && opts.allowMailto && proto === 'mailto:') {
        return /^mailto:/i.test(s) ? s : '';
      }
    } catch (_) {}
    return '';
  }

  function asciiBar(pct, width) {
    var len = width || 20;
    var n = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    var filled = Math.round((n / 100) * len);
    var out = '';
    for (var i = 0; i < len; i++) {
      out += i < filled ? '\u2588' : '\u2591';
    }
    return '[' + out + '] ' + n + '%';
  }

  var TABS = [
    { id: 'readiness', label: 'READINESS' },
    { id: 'speakers', label: 'SPEAKERS' },
    { id: 'rsvps', label: 'RSVPS' },
    { id: 'outreach', label: 'OUTREACH [9]' },
    { id: 'exports', label: 'EXPORTS' },
  ];

  var OUTREACH_CHANNELS = [
    ['venueRequest', '01 // VENUE REQUEST'],
    ['venueFollowUp', '02 // 48H FOLLOW-UP'],
    ['speakerInvite', '03 // SPEAKER INVITE'],
    ['cohostInvite', '04 // CO-HOST INVITE'],
    ['whatsappAnnouncement', '05 // WHATSAPP BLAST'],
    ['romanUrduAnnouncement', '06 // ROMAN URDU INVITE'],
    ['linkedinPost', '07 // LINKEDIN'],
    ['xThread', '08 // X THREAD'],
    ['postSessionThankYou', '09 // POST-SESSION THANK-YOU'],
  ];

  var EXPORT_LINKS = [
    { key: 'ics', fallback: '/api/export/ics', label: 'CALENDAR (.ICS)' },
    { key: 'brief', fallback: '/api/export/brief.md', label: 'SESSION BRIEF (.MD)' },
    { key: 'runsheet', fallback: '/api/export/runsheet.html', label: 'RUN SHEET (.HTML)' },
    { key: 'venuesCsv', fallback: '/api/export/venues.csv', label: 'VENUES (.CSV)' },
    { key: 'rsvpsCsv', fallback: '/api/export/rsvps.csv', label: 'RSVPS (.CSV)' },
    { key: 'snapshot', fallback: '/api/export/snapshot.json', label: 'SNAPSHOT (.JSON)' },
  ];

  var state = {
    open: false,
    tab: 'readiness',
    apiAvailable: Boolean(global.BaithakAPI),
    apiLive: false,
    apiChecked: false,
    readiness: null,
    dateCheck: null,
    speakerVerifyUrl: '',
    speakerVerify: null,
    cohostMatches: null,
    rsvpData: null,
    outreachPack: null,
    siteSync: null,
    archiveResult: null,
    loading: {},
  };

  function normalizeTab(tabName) {
    var key = String(tabName || '').trim().toLowerCase();
    for (var i = 0; i < TABS.length; i++) {
      if (TABS[i].id === key) return TABS[i].id;
    }
    if (key.indexOf('outreach') === 0) return 'outreach';
    if (key.indexOf('speaker') === 0) return 'speakers';
    if (key.indexOf('rsvp') === 0) return 'rsvps';
    if (key.indexOf('export') === 0) return 'exports';
    return 'readiness';
  }

  function injectStyles() {
    if ($('ca-ops-studio-styles')) return;
    var css = [
      '.ca-ops-wrap{margin-top:16px}',
      '.ca-ops-label{font-size:12px;font-weight:700;letter-spacing:.06em;color:var(--ink)}',
      '.ca-ops-bar-left,.ca-ops-bar-right{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}',
      '.ca-ops-tab{min-height:32px;padding:5px 11px;border-radius:3px;border:1px solid var(--line);background:transparent;color:var(--ink);font-family:var(--font-mono);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;cursor:pointer}',
      '.ca-ops-tab:hover{border-color:var(--ca-accent,#ff9100)}',
      '.ca-ops-tab.is-active{background:var(--ca-accent,#ff9100);border-color:var(--ca-accent,#ff9100);color:var(--ca-black-deep,#000)}',
      '.ca-ops-panel{display:grid;gap:12px}',
      '.ca-ops-offline{padding:14px;border:1px dashed var(--ca-accent,#ff9100);border-radius:4px;background:var(--ca-card-bg,var(--card));display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-family:var(--font-mono);font-size:12px}',
      '.ca-ops-ascii{font-family:var(--font-mono);font-size:12px;letter-spacing:.02em;color:var(--ca-accent,#ff9100);white-space:pre;overflow-x:auto}',
      '.ca-ops-list{margin:0;padding-left:18px;font-size:13px}.ca-ops-list li{margin:4px 0}',
      '.ca-ops-form{display:grid;gap:8px}',
      '.ca-ops-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
      '.ca-ops-rsvp-list{display:grid;gap:8px;max-height:290px;overflow:auto}',
      '.ca-ops-rsvp-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:4px;background:var(--card)}',
      '.ca-ops-ta{min-height:112px;font-family:var(--font-mono);font-size:12px;line-height:1.45}',
      '.ca-ops-span-2{grid-column:span 2}',
      '@media(max-width:860px){.ca-ops-span-2{grid-column:span 1}}',
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'ca-ops-studio-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function mountContainer() {
    var existing = document.querySelector('header .ca-ops-wrap') || $('ca-ops-wrap');
    if (existing) {
      existing.id = 'ca-ops-wrap';
      existing.className = 'ca-ops-wrap';
      return existing;
    }

    var header = document.querySelector('header');
    var blueprint = header ? header.querySelector('.ca-blueprint') : document.querySelector('.ca-blueprint');
    var board = $('board');
    var anchor = null;

    if (blueprint && (!header || header.contains(blueprint))) {
      anchor = blueprint;
    } else if (board && (!header || header.contains(board))) {
      anchor = board;
    }

    var wrap = document.createElement('section');
    wrap.id = 'ca-ops-wrap';
    wrap.className = 'ca-ops-wrap';
    wrap.setAttribute('aria-label', 'Operations and Export Studio');

    if (anchor && anchor.parentNode) {
      anchor.insertAdjacentElement('afterend', wrap);
    } else if (header) {
      header.appendChild(wrap);
    } else {
      return null;
    }
    return wrap;
  }

  function hasApi() {
    state.apiAvailable = Boolean(global.BaithakAPI && typeof global.BaithakAPI.health === 'function');
    return state.apiAvailable;
  }

  function offlineNoticeHTML() {
    return (
      '<div class="ca-ops-offline" role="status">' +
      '  <span>API OFFLINE — start Node server: <code>node server/index.mjs</code></span>' +
      '  <button type="button" class="ca-btn-sm main" data-ops-action="retry">RETRY</button>' +
      '</div>'
    );
  }

  function animateDrawer() {
    var drawer = $('ca-ops-drawer');
    if (!drawer) return;
    if (global.CAMotion && typeof global.CAMotion.tabTransition === 'function') {
      try {
        global.CAMotion.tabTransition(drawer);
      } catch (_) {}
    }
  }

  function renderReadinessTab() {
    if (!hasApi() || !state.apiLive) return offlineNoticeHTML();

    var r = state.readiness;
    var dc = state.dateCheck;
    var plan = typeof L.P === 'function' ? L.P() : {};
    var score = r && typeof r.score === 'number' ? r.score : 0;

    var left = '<div class="ca-card">';
    left += '<div class="top"><h3>READINESS SCORE</h3><span class="ca-metric-val">' + (r ? esc(score) + '%' : '--%') + '</span></div>';
    if (r) {
      left += '<div class="ca-ops-ascii" aria-label="Readiness ' + esc(score) + ' percent">' + esc(asciiBar(score, 20)) + '</div>';
      left += '<small class="soft">' + esc(r.summary || '') + (r.daysUntilSession != null ? ' · ' + esc(r.daysUntilSession) + 'd away' : '') + '</small>';
      if (r.breakdown) {
        left += '<div class="ca-mono" style="font-size:11px">TOPIC ' + esc(r.breakdown.topic) + '/20 · SPEAKER ' + esc(r.breakdown.speaker) + '/30 · ROOM ' + esc(r.breakdown.venue) + '/30 · DATE ' + esc(r.breakdown.date) + '/20</div>';
      }
      if (Array.isArray(r.blockers) && r.blockers.length) {
        left += '<ul class="ca-ops-list">' + r.blockers.map(function (b) {
          return '<li><span class="ca-mono">[' + esc(String(b.area || 'open').toUpperCase()) + ']</span> ' + esc(b.message) + '</li>';
        }).join('') + '</ul>';
      } else {
        left += '<div class="ca-mono" style="font-size:12px;color:var(--ca-green,#98c379)">ALL FOUR PILLARS SETTLED</div>';
      }
    } else {
      left += '<small class="soft">Loading readiness…</small>';
    }
    left += '</div>';

    var right = '<div class="ca-card ca-ops-span-2">';
    right += '<div class="top"><h3>KARACHI DATE CHECK</h3><button type="button" class="ca-btn-sm" data-ops-action="check-date">' + (state.loading.date ? 'CHECKING…' : 'CHECK DATE') + '</button></div>';
    right += '<small class="soft ca-mono">SELECTED: ' + esc(plan.date || 'NOT SET') + (plan.time ? ' @ ' + esc(plan.time) : '') + '</small>';
    if (dc) {
      right += '<div class="ca-mono" style="font-size:12px">' + esc(dc.dayOfWeek || '') + (dc.gapDays != null ? ' · ' + esc(dc.gapDays) + ' days after Session 9' : '') + '</div>';
      if (Array.isArray(dc.warnings) && dc.warnings.length) {
        right += '<ul class="ca-ops-list">' + dc.warnings.map(function (w) {
          return '<li><span class="ca-mono">[' + esc(String(w.severity || 'warn').toUpperCase()) + ']</span> ' + esc(w.message) + (w.suggestion ? ' <span class="soft">(' + esc(w.suggestion) + ')</span>' : '') + '</li>';
        }).join('') + '</ul>';
      } else {
        right += '<div class="ca-mono" style="font-size:12px;color:var(--ca-green,#98c379)">NO RAMADAN / EID / JUMMAH / HOLIDAY CONFLICTS</div>';
      }
      if (Array.isArray(dc.suggestedDates) && dc.suggestedDates.length) {
        right += '<div><small class="soft ca-mono">SUGGESTED CONFLICT-FREE WEEKENDS:</small><div class="ca-ops-row" style="margin-top:6px">' +
          dc.suggestedDates.map(function (d) {
            return '<button type="button" class="ca-btn-sm" data-ops-pick-date="' + esc(d) + '">' + esc(d) + '</button>';
          }).join('') + '</div></div>';
      }
    } else {
      right += '<small class="soft">Run Check Date to verify Ramadan, Eid, Jummah, and Pakistan public holidays.</small>';
    }
    right += '</div>';

    return '<div class="ca-ops-grid">' + left + right + '</div>';
  }

  function renderSpeakersTab() {
    if (!hasApi() || !state.apiLive) return offlineNoticeHTML();

    var spMap = typeof L.speakers === 'function' ? L.speakers() : {};
    var presets = Object.entries(spMap).map(function (entry) {
      var sp = entry[1] || {};
      return sp.link
        ? '<option value="' + esc(sp.link) + '">' + esc(sp.name || entry[0]) + ' — ' + esc(sp.link) + '</option>'
        : '';
    }).filter(Boolean).join('');

    var verifyCard = '<div class="ca-card ca-ops-span-2">';
    verifyCard += '<h3>GITHUB / URL EVIDENCE VERIFIER</h3>';
    verifyCard += '<form id="ca-ops-verify-form" class="ca-ops-form">';
    if (presets) {
      verifyCard += '<select id="ca-ops-verify-preset" aria-label="Candidate link preset"><option value="">Pick candidate link or paste URL…</option>' + presets + '</select>';
    }
    verifyCard += '<div class="ca-ops-row" style="flex-wrap:nowrap">';
    verifyCard += '<input id="ca-ops-verify-url" type="url" placeholder="https://github.com/username" value="' + esc(state.speakerVerifyUrl) + '" required>';
    verifyCard += '<button type="submit" class="ca-btn-sm main">' + (state.loading.verify ? 'CHECKING…' : 'VERIFY') + '</button>';
    verifyCard += '</div></form>';

    var v = state.speakerVerify;
    if (v) {
      verifyCard += '<div class="ca-mono" style="font-size:12px">' + (v.reachable ? 'REACHABLE' : 'UNREACHABLE') + ' [' + esc(v.kind || 'web') + '] — ' + esc(v.note || '') + '</div>';
      var f = v.fetchedFacts || {};
      if (v.kind === 'github') {
        verifyCard += '<div class="ca-mono" style="font-size:12px">' +
          esc(f.name || f.username || '') +
          (f.publicRepos != null ? ' · ' + esc(f.publicRepos) + ' repos' : '') +
          (f.followers != null ? ' · ' + esc(f.followers) + ' followers' : '') +
          (Array.isArray(f.topLanguages) && f.topLanguages.length ? ' · ' + esc(f.topLanguages.join(', ')) : '') +
          '</div>';
        if (f.bio) verifyCard += '<p style="margin:0;font-size:13px">' + esc(f.bio) + '</p>';
        if (Array.isArray(f.recentRepos) && f.recentRepos.length) {
          verifyCard += '<ul class="ca-ops-list">' + f.recentRepos.map(function (repo) {
            var href = safeUrl(repo.url);
            var label = href
              ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(repo.name) + '</a>'
              : esc(repo.name);
            return '<li>' + label + (repo.language ? ' (' + esc(repo.language) + ')' : '') + (repo.stars ? ' ★' + esc(repo.stars) : '') + (repo.description ? ' — ' + esc(repo.description) : '') + '</li>';
          }).join('') + '</ul>';
        }
      } else if (f.title || f.description || f.httpStatus) {
        verifyCard += '<div style="font-size:13px">' +
          (f.httpStatus ? '<span class="ca-mono">HTTP ' + esc(f.httpStatus) + '</span> ' : '') +
          (f.title ? '<b>' + esc(f.title) + '</b>' : '') +
          (f.description ? '<br><span class="soft">' + esc(f.description) + '</span>' : '') +
          '</div>';
      }
      if (Array.isArray(v.suggestedEvidence) && v.suggestedEvidence.length) {
        var scoreMap = { '-1': 'Not checked', '0': 'No', '1': 'Some evidence', '2': 'Clear evidence' };
        verifyCard += '<div><small class="soft ca-mono">SUGGESTED EVIDENCE SCORES:</small><ul class="ca-ops-list">' +
          v.suggestedEvidence.map(function (ev) {
            var lbl = scoreMap[String(ev.suggestedScore)] || String(ev.suggestedScore);
            return '<li><b>' + esc(lbl) + ':</b> ' + esc(ev.label) + (ev.reason ? ' <span class="soft">(' + esc(ev.reason) + ')</span>' : '') + '</li>';
          }).join('') + '</ul></div>';
      }
    }
    verifyCard += '</div>';

    var matches = Array.isArray(state.cohostMatches)
      ? state.cohostMatches
      : (state.cohostMatches && Array.isArray(state.cohostMatches.matches) ? state.cohostMatches.matches : []);
    var matchCard = '<div class="ca-card">';
    matchCard += '<div class="top"><h3>CO-HOST AUTO-MATCHER</h3><button type="button" class="ca-btn-sm" data-ops-action="refresh-cohosts">' + (state.loading.speakers ? 'LOADING…' : 'REFRESH') + '</button></div>';
    if (matches.length) {
      matchCard += '<ul class="ca-ops-list">' + matches.slice(0, 6).map(function (m) {
        return '<li><b>' + esc(m.primaryName) + ' + ' + esc(m.cohostName) + '</b> — ' + esc(m.coveredCount) + '/' + esc(m.totalMust) +
          (m.combinedReady ? ' <span class="ca-mono" style="color:var(--ca-green,#98c379)">[READY TOGETHER]</span>' : '') +
          (Array.isArray(m.newlyCovered) && m.newlyCovered.length ? '<br><small class="soft">Covers: ' + esc(m.newlyCovered.join('; ')) + '</small>' : '') +
          '</li>';
      }).join('') + '</ul>';
    } else {
      matchCard += '<div class="ca-empty">No co-host pairings needed or fewer than two eligible candidates yet.</div>';
    }
    matchCard += '</div>';

    return '<div class="ca-ops-grid">' + verifyCard + matchCard + '</div>';
  }

  function renderRsvpsTab() {
    if (!hasApi() || !state.apiLive) return offlineNoticeHTML();

    var data = state.rsvpData || {};
    var summary = data.summary || {};
    var items = Array.isArray(data.items) ? data.items : (Array.isArray(data.rsvps) ? data.rsvps : []);
    var cap = Number(summary.capacity) || 40;
    var confirmed = Number(summary.confirmed) || 0;
    var pct = Math.max(0, Math.min(100, Math.round((confirmed / cap) * 100)));

    var left = '<div class="ca-card">';
    left += '<div class="top"><h3>CAPACITY & MIX</h3><span class="ca-metric-val">' + esc(confirmed) + ' / ' + esc(cap) + '</span></div>';
    left += '<div class="bar"><i style="width:' + pct + '%"></i></div>';
    left += '<div class="ca-mono" style="font-size:11px">WAITLIST: ' + esc(summary.waitlist || 0) + ' · CHECKED IN: ' + esc(summary.checkedIn || 0) + ' · LAPTOPS: ' + esc(summary.laptopCount || 0) + '</div>';
    if (summary.recommendedAudReason) {
      left += '<small class="soft">Recommended audience: ' + esc(summary.recommendedAudReason) + '</small>';
    }
    left += '<form id="ca-ops-rsvp-form" class="ca-ops-form" style="margin-top:6px">';
    left += '<input name="name" placeholder="Attendee name" required maxlength="100">';
    left += '<div class="ca-ops-row"><select name="skillLevel" style="flex:1"><option value="1">1 · New to AI</option><option value="2" selected>2 · Tried a few things</option><option value="3">3 · Building already</option></select>';
    left += '<label class="ck" style="margin:0"><input type="checkbox" name="hasLaptop" checked>Laptop</label></div>';
    left += '<input name="contact" placeholder="Contact (optional)" maxlength="120">';
    left += '<button type="submit" class="ca-btn-sm main">QUICK ADD RSVP</button>';
    left += '</form></div>';

    var right = '<div class="ca-card ca-ops-span-2">';
    right += '<div class="top"><h3>ROSTER (' + esc(items.length) + ')</h3><button type="button" class="ca-btn-sm" data-ops-action="refresh-rsvps">' + (state.loading.rsvps ? 'LOADING…' : 'REFRESH') + '</button></div>';
    if (items.length) {
      right += '<div class="ca-ops-rsvp-list">' + items.map(function (r) {
        return '<div class="ca-ops-rsvp-row">' +
          '<div><b>' + esc(r.name) + '</b> <span class="ca-mono" style="font-size:11px">[' + esc(String(r.status || 'confirmed').toUpperCase()) + '] L' + esc(r.skillLevel || 2) + (r.hasLaptop ? ' · LAPTOP' : '') + '</span></div>' +
          '<div class="ca-ops-row">' +
          '<button type="button" class="ca-btn-sm ' + (r.checkedIn ? 'main' : '') + '" data-ops-checkin="' + esc(r.id) + '" data-ops-checked="' + (r.checkedIn ? '1' : '0') + '">' + (r.checkedIn ? 'CHECKED IN' : 'CHECK IN') + '</button>' +
          '<button type="button" class="ca-btn-sm" data-ops-cancel-rsvp="' + esc(r.id) + '">CANCEL</button>' +
          '</div></div>';
      }).join('') + '</div>';
    } else {
      right += '<div class="ca-empty">No RSVPs recorded yet.</div>';
    }
    right += '</div>';

    return '<div class="ca-ops-grid">' + left + right + '</div>';
  }

  function renderOutreachTab() {
    if (!hasApi() || !state.apiLive) return offlineNoticeHTML();

    var pack = state.outreachPack;
    if (!pack) {
      return '<div class="ca-empty">Loading 9-channel outreach pack…</div>';
    }

    var cards = OUTREACH_CHANNELS.map(function (pair) {
      var key = pair[0];
      var title = pair[1];
      var entry = pack[key];
      if (!entry) return '';
      var wa = safeUrl(entry.whatsappUrl);
      var mail = safeUrl(entry.mailtoUrl, { allowMailto: true });
      return (
        '<div class="ca-card">' +
        '  <h3>' + esc(title) + '</h3>' +
        '  <textarea id="ca-ops-out-' + esc(key) + '" class="ca-ops-ta" readonly>' + esc(entry.text || '') + '</textarea>' +
        '  <div class="ca-ops-row">' +
        '    <button type="button" class="ca-btn-sm main" data-ops-copy="ca-ops-out-' + esc(key) + '">COPY</button>' +
        (wa ? '    <a class="ca-btn-sm" href="' + esc(wa) + '" target="_blank" rel="noopener">WA.ME</a>' : '') +
        (mail ? '    <a class="ca-btn-sm" href="' + esc(mail) + '">MAILTO</a>' : '') +
        '  </div>' +
        '</div>'
      );
    }).join('');

    return '<div class="ca-ops-grid">' + cards + '</div>';
  }

  function renderExportsTab() {
    if (!hasApi() || !state.apiLive) return offlineNoticeHTML();

    var urls = (global.BaithakAPI && global.BaithakAPI.exportUrls) || {};
    var exportCard = '<div class="ca-card ca-ops-span-2">';
    exportCard += '<h3>DIRECT EXPORTS</h3>';
    exportCard += '<div class="ca-ops-row">' + EXPORT_LINKS.map(function (item) {
      var href = safeUrl(urls[item.key] || item.fallback, { allowRelativeApi: true });
      if (!href) return '';
      return '<a class="ca-btn-sm" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(item.label) + '</a>';
    }).join('') + '</div>';

    exportCard += '<div class="top" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">';
    exportCard += '<h3>OFFICIAL SITE SYNC</h3>';
    exportCard += '<button type="button" class="ca-btn-sm" data-ops-action="sync-site">' + (state.loading.sync ? 'CHECKING…' : 'Check ai-baithak.com Sync') + '</button>';
    exportCard += '</div>';

    if (state.siteSync) {
      var s = state.siteSync;
      var syncText = !s.reachable
        ? 'Could not reach ai-baithak.com.'
        : s.upToDate
          ? 'Up to date with official site.'
          : esc((s.potentiallyNew || []).length) + ' potentially new session(s) listed on site.';
      exportCard += '<div class="ca-mono" style="font-size:12px">' + syncText + '</div>';
      if (Array.isArray(s.potentiallyNew) && s.potentiallyNew.length) {
        exportCard += '<ul class="ca-ops-list">' + s.potentiallyNew.map(function (x) {
          var u = safeUrl(x && x.url);
          var t = esc((x && x.title) || '');
          return '<li>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + '</a>' : t) + '</li>';
        }).join('') + '</ul>';
      }
    }
    exportCard += '</div>';

    var archiveCard = '<div class="ca-card">';
    archiveCard += '<h3>ARCHIVE SESSION</h3>';
    archiveCard += '<form id="ca-ops-archive-form" class="ca-ops-form">';
    archiveCard += '<input name="actualAttendance" type="number" min="0" step="1" placeholder="Actual attendance (optional)">';
    archiveCard += '<textarea name="notes" placeholder="Session notes (what worked, venue quirks)…" style="min-height:84px"></textarea>';
    archiveCard += '<label class="ck" style="margin:0"><input type="checkbox" name="resetForNext">Advance +21 days &amp; reset for next session (deletes all RSVPs)</label>';
    archiveCard += '<button type="submit" class="ca-btn-sm main">ARCHIVE SESSION</button>';
    archiveCard += '</form>';
    if (state.archiveResult) {
      archiveCard += '<small class="ca-mono soft">ARCHIVED: ' + esc(state.archiveResult.topicTitle || state.archiveResult.id || 'SAVED') + '</small>';
    }
    archiveCard += '</div>';

    return '<div class="ca-ops-grid">' + exportCard + archiveCard + '</div>';
  }

  function render() {
    var wrap = mountContainer();
    if (!wrap) return;

    var apiOk = hasApi() && state.apiLive;
    var score = state.readiness && typeof state.readiness.score === 'number' ? state.readiness.score : null;
    var pillText = !hasApi()
      ? 'API OFFLINE'
      : !state.apiChecked
        ? 'CHECKING…'
        : !state.apiLive
          ? 'API OFFLINE'
          : score !== null
            ? 'READINESS ' + score + '%'
            : 'LIVE';

    var dotStyle = apiOk
      ? 'background:var(--ca-green,#98c379)'
      : 'background:var(--ca-amber,#e5c07b)';

    var bar =
      '<div class="ca-ops-bar">' +
      '  <div class="ca-ops-bar-left">' +
      '    <span class="ca-mono ca-ops-label">[OPS_STUDIO]</span>' +
      '    <span class="ca-pill">' +
      '      <span class="ca-status-dot" style="' + dotStyle + '">' + (apiOk ? '<span class="ca-ping-ring"></span>' : '') + '</span>' +
      '      <span>' + esc(pillText) + '</span>' +
      '    </span>' +
      (!apiOk && state.apiChecked ? '    <span class="ca-mono soft" style="font-size:11px">API OFFLINE — start Node server: <code>node server/index.mjs</code></span>' : '') +
      '  </div>' +
      '  <div class="ca-ops-bar-right">' +
      '    <button type="button" class="ca-btn-sm" data-ops-toggle aria-expanded="' + (state.open ? 'true' : 'false') + '" aria-controls="ca-ops-drawer">' +
      (state.open ? 'COLLAPSE \u25b4' : 'EXPAND \u25be') +
      '    </button>' +
      '  </div>' +
      '</div>';

    if (!state.open) {
      wrap.innerHTML = bar;
      return;
    }

    var tabBar = TABS.map(function (t) {
      var active = state.tab === t.id;
      return (
        '<button type="button" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" class="ca-ops-tab ' + (active ? 'is-active' : '') + '" data-ops-tab="' + esc(t.id) + '">' +
        esc(t.label) +
        '</button>'
      );
    }).join('');

    var body = '';
    if (!hasApi()) {
      body = offlineNoticeHTML();
    } else if (state.tab === 'readiness') {
      body = renderReadinessTab();
    } else if (state.tab === 'speakers') {
      body = renderSpeakersTab();
    } else if (state.tab === 'rsvps') {
      body = renderRsvpsTab();
    } else if (state.tab === 'outreach') {
      body = renderOutreachTab();
    } else if (state.tab === 'exports') {
      body = renderExportsTab();
    }

    wrap.innerHTML =
      bar +
      '<div id="ca-ops-drawer" class="ca-ops-drawer">' +
      '  <div class="ca-ops-tabs" role="tablist" aria-label="Operations Studio Tabs">' + tabBar + '</div>' +
      '  <div class="ca-ops-panel">' + body + '</div>' +
      '</div>';
  }

  async function probe() {
    if (!hasApi()) {
      state.apiLive = false;
      state.apiChecked = true;
      render();
      return false;
    }
    try {
      await global.BaithakAPI.health();
      state.apiLive = true;
      state.apiChecked = true;
      try {
        state.readiness = await global.BaithakAPI.getReadiness();
      } catch (_) {}
      render();
      return true;
    } catch (_) {
      state.apiLive = false;
      state.apiChecked = true;
      render();
      return false;
    }
  }

  async function loadActiveTab(shouldAnimate) {
    if (!hasApi()) {
      state.apiLive = false;
      state.apiChecked = true;
      render();
      if (shouldAnimate) animateDrawer();
      return;
    }
    if (!state.apiLive) {
      var ok = await probe();
      if (!ok) {
        if (shouldAnimate) animateDrawer();
        return;
      }
    }

    var tab = state.tab;
    state.loading[tab] = true;
    render();
    if (shouldAnimate) animateDrawer();

    try {
      if (tab === 'readiness') {
        var p = typeof L.P === 'function' ? L.P() : {};
        var results = await Promise.all([
          global.BaithakAPI.getReadiness(),
          p.date ? global.BaithakAPI.checkDate(p.date, p.time || '14:00') : Promise.resolve(null),
        ]);
        state.readiness = results[0];
        state.dateCheck = results[1];
      } else if (tab === 'speakers') {
        var t = typeof L.topic === 'function' ? L.topic() : null;
        state.cohostMatches = await global.BaithakAPI.getCoHostMatches(t ? t.id : '');
      } else if (tab === 'rsvps') {
        state.rsvpData = await global.BaithakAPI.getRsvps();
      } else if (tab === 'outreach') {
        state.outreachPack = await global.BaithakAPI.getOutreachPack();
      }
    } catch (err) {
      state.apiLive = false;
      say(err && err.message ? err.message : 'API request failed.');
    } finally {
      state.loading[tab] = false;
      render();
    }
  }

  function bindEvents() {
    var wrap = mountContainer();
    if (!wrap || wrap.dataset.opsBound === '1') return;
    wrap.dataset.opsBound = '1';

    wrap.addEventListener('click', async function (e) {
      if (e.target.closest('[data-ops-toggle]')) {
        CAOpsStudio.toggle();
        return;
      }

      var tabBtn = e.target.closest('[data-ops-tab]');
      if (tabBtn) {
        state.tab = normalizeTab(tabBtn.getAttribute('data-ops-tab'));
        render();
        loadActiveTab(true);
        return;
      }

      var dateBtn = e.target.closest('[data-ops-pick-date]');
      if (dateBtn) {
        var nextDate = dateBtn.getAttribute('data-ops-pick-date');
        if (nextDate && typeof L.setP === 'function') {
          L.setP({ date: nextDate });
          say('Session date updated to ' + nextDate);
          CAOpsStudio.refresh();
        }
        return;
      }

      var copyBtn = e.target.closest('[data-ops-copy]');
      if (copyBtn) {
        var ta = $(copyBtn.getAttribute('data-ops-copy'));
        if (ta) {
          try {
            await navigator.clipboard.writeText(ta.value);
            say('Copied to clipboard.');
          } catch (_) {
            ta.select();
            say('Selected. Press Ctrl+C or Cmd+C.');
          }
        }
        return;
      }

      var checkinBtn = e.target.closest('[data-ops-checkin]');
      if (checkinBtn && hasApi()) {
        var id = checkinBtn.getAttribute('data-ops-checkin');
        var isChecked = checkinBtn.getAttribute('data-ops-checked') === '1';
        try {
          await global.BaithakAPI.checkInRsvp(id, !isChecked);
          await loadActiveTab(false);
        } catch (err) {
          say(err && err.message ? err.message : 'Check-in update failed.');
        }
        return;
      }

      var cancelBtn = e.target.closest('[data-ops-cancel-rsvp]');
      if (cancelBtn && hasApi()) {
        var rid = cancelBtn.getAttribute('data-ops-cancel-rsvp');
        try {
          var res = await global.BaithakAPI.cancelRsvp(rid);
          if (res && res.promotedRsvp) {
            say('Cancelled. Auto-promoted ' + res.promotedRsvp.name + ' from waitlist.');
          } else {
            say('RSVP cancelled.');
          }
          await loadActiveTab(false);
        } catch (err) {
          say(err && err.message ? err.message : 'Cancel failed.');
        }
        return;
      }

      var actBtn = e.target.closest('[data-ops-action]');
      if (!actBtn) return;
      var action = actBtn.getAttribute('data-ops-action');

      if (action === 'retry') {
        var ok = await probe();
        if (ok && state.open) loadActiveTab(false);
      } else if (action === 'check-date' && hasApi()) {
        var plan = typeof L.P === 'function' ? L.P() : {};
        state.loading.date = true;
        render();
        try {
          state.dateCheck = await global.BaithakAPI.checkDate(plan.date || '', plan.time || '14:00');
        } catch (err) {
          say(err && err.message ? err.message : 'Date check failed.');
        } finally {
          state.loading.date = false;
          render();
        }
      } else if (action === 'refresh-cohosts' || action === 'refresh-rsvps') {
        loadActiveTab(false);
      } else if (action === 'sync-site' && hasApi()) {
        state.loading.sync = true;
        render();
        try {
          state.siteSync = await global.BaithakAPI.checkOfficialSiteSync();
        } catch (err) {
          say(err && err.message ? err.message : 'Official site sync failed.');
        } finally {
          state.loading.sync = false;
          render();
        }
      }
    });

    wrap.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'ca-ops-verify-preset' && e.target.value) {
        var input = $('ca-ops-verify-url');
        if (input) input.value = e.target.value;
        state.speakerVerifyUrl = e.target.value;
      }
    });

    wrap.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!hasApi()) return;

      if (e.target.id === 'ca-ops-verify-form') {
        var urlInput = $('ca-ops-verify-url');
        var url = urlInput ? urlInput.value.trim() : '';
        if (!url) return;
        state.speakerVerifyUrl = url;
        state.loading.verify = true;
        render();
        try {
          var topic = typeof L.topic === 'function' ? L.topic() : null;
          state.speakerVerify = await global.BaithakAPI.verifySpeakerLink(url, topic ? topic.id : null);
        } catch (err) {
          say(err && err.message ? err.message : 'Speaker verification failed.');
        } finally {
          state.loading.verify = false;
          render();
        }
      } else if (e.target.id === 'ca-ops-rsvp-form') {
        var fd = new FormData(e.target);
        try {
          var rsvpRes = await global.BaithakAPI.registerRsvp({
            name: fd.get('name'),
            skillLevel: Number(fd.get('skillLevel') || 2),
            hasLaptop: Boolean(fd.get('hasLaptop')),
            contact: fd.get('contact') || '',
          });
          var stLabel = rsvpRes && rsvpRes.rsvp && rsvpRes.rsvp.status === 'waitlist' ? 'waitlisted' : 'confirmed';
          say('RSVP ' + stLabel + '.');
          await loadActiveTab(false);
        } catch (err) {
          say(err && err.message ? err.message : 'Could not add RSVP.');
        }
      } else if (e.target.id === 'ca-ops-archive-form') {
        var afd = new FormData(e.target);
        if (afd.get('resetForNext') && !global.confirm('Reset for the next session? This clears the topic, speaker and room, and permanently deletes all RSVPs.')) return;
        var rawAtt = afd.get('actualAttendance');
        var actualAttendance = rawAtt === '' || rawAtt === null ? null : Number(rawAtt);
        try {
          var arch = await global.BaithakAPI.archiveSession({
            actualAttendance: actualAttendance,
            notes: afd.get('notes') || '',
            resetForNext: Boolean(afd.get('resetForNext')),
          });
          state.archiveResult = arch && arch.archived ? arch.archived : arch;
          say('Session archived.');
          await probe();
          render();
        } catch (err) {
          say(err && err.message ? err.message : 'Archive failed.');
        }
      }
    });
  }

  var CAOpsStudio = {
    toggle: function () {
      state.open = !state.open;
      render();
      if (state.open) {
        loadActiveTab(true);
      }
      return state.open;
    },
    open: function (tabName) {
      if (tabName) state.tab = normalizeTab(tabName);
      var wasClosed = !state.open;
      state.open = true;
      render();
      loadActiveTab(wasClosed || Boolean(tabName));
      return true;
    },
    close: function () {
      state.open = false;
      render();
      return false;
    },
    refresh: function () {
      if (state.open) {
        return loadActiveTab(false);
      }
      return probe();
    },
  };

  global.CAOpsStudio = CAOpsStudio;

  injectStyles();
  mountContainer();
  bindEvents();
  render();
  setTimeout(probe, 40);

  var refreshTimer = null;
  if (L && Array.isArray(L.views)) {
    L.views.push(function () {
      if (!hasApi()) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(function () {
        if (state.open) {
          loadActiveTab(false);
        } else {
          probe();
        }
      }, 350);
    });
  }
})(window);
