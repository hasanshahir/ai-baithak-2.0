/* ContentArchitecture Design System + Operations & Export Studio
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  if (global.__CA_THEME_LOADED__) return;
  global.__CA_THEME_LOADED__ = true;

  var L = global.Planner || {};
  var esc =
    typeof L.esc === 'function'
      ? L.esc
      : function (s) {
          return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return '&#' + c.charCodeAt(0) + ';';
          });
        };
  var say =
    typeof L.say === 'function'
      ? L.say
      : function (m) {
          console.log('[Baithak]', m);
        };
  var $ = function (id) {
    return document.getElementById(id);
  };

  /* ------------------------------------------------------------------ *
   * 1. Theme Controller ('dark' #000 default | 'light' #f1eee7 paper)   *
   * ------------------------------------------------------------------ */
  var STORAGE_KEY = 'ca-theme';

  function getSavedTheme() {
    try {
      var v = global.localStorage.getItem(STORAGE_KEY);
      if (v === 'light' || v === 'dark') return v;
    } catch (_) {}
    return 'dark';
  }

  function applyTheme(mode) {
    var next = mode === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    root.dataset.caTheme = next;
    root.dataset.theme = next;
    try {
      global.localStorage.setItem(STORAGE_KEY, next);
    } catch (_) {}
    var btn = document.querySelector('[data-ca-theme-toggle]');
    if (btn) {
      btn.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
      btn.innerHTML = odoHTML(next === 'dark' ? 'PAPER' : 'DARK');
      btn.title = next === 'dark' ? 'Switch to Paper (#f1eee7)' : 'Switch to Dark (#000)';
    }
    return next;
  }

  applyTheme(getSavedTheme());

  /* ------------------------------------------------------------------ *
   * 2. Odometer Reel Helper (contentarchitecture.dev 6-glyph reel)      *
   * ------------------------------------------------------------------ */
  var REEL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

  function pickReelChars(ch, idx) {
    var base = ch.charCodeAt(0) + idx * 7;
    var out = [];
    for (var k = 1; k <= 4; k++) {
      var c = REEL_CHARS[(base + k * 11) % REEL_CHARS.length];
      out.push(ch === ch.toLowerCase() && ch !== ch.toUpperCase() ? c.toLowerCase() : c);
    }
    return out;
  }

  function odoHTML(label) {
    var str = String(label == null ? '' : label);
    var html = '<span class="ca-odo" aria-hidden="true">';
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (ch === ' ') {
        html += '<span class="ca-odo-space">&nbsp;</span>';
        continue;
      }
      var r = pickReelChars(ch, i);
      var glyphs = [ch, r[0], r[1], r[2], r[3], ch];
      var delay = i * 22;
      html +=
        '<span class="ca-odo-col">' +
        '<span class="ca-odo-track" style="transition-delay: calc(var(--odometer-progress, 0) * ' +
        delay +
        'ms);">';
      for (var g = 0; g < glyphs.length; g++) {
        html += '<span data-odometer-glyph="' + esc(glyphs[g]) + '"></span>'; // letter is drawn by CSS ::before; text here would double it
      }
      html += '</span></span>';
    }
    html += '</span><span class="sr-only">' + esc(str) + '</span>';
    return html;
  }

  /* ------------------------------------------------------------------ *
   * Scoped Stylesheet (dithered bezel, odometer, dark/paper tokens)    *
   * ------------------------------------------------------------------ */
  function injectStyles() {
    if ($('ca-theme-styles')) return;
    var css = [
      ':root[data-ca-theme="dark"]{',
      '  --bg:#000000;--ink:#f5f2eb;--card:#0e0e0e;--soft:#a39d92;--line:#2b2a27;--thin:#1f1e1c;',
      '  --board:#080808;--btn:#f5f2eb;--btnink:#000000;--or:#f7941d;',
      '  --ca-surface:#0b0b0b;--ca-surface-2:#141414;--ca-border:#2d2c28;--ca-muted:#9a9488;--ca-bezel:#151515;',
      '}',
      ':root[data-ca-theme="light"]{',
      '  --bg:#f1eee7;--ink:#0d0d0d;--card:#faf8f3;--soft:#57503f;--line:#1a1917;--thin:#d8d1c2;',
      '  --board:#171513;--btn:#0d0d0d;--btnink:#f1eee7;--or:#f7941d;',
      '  --ca-surface:#f7f5ef;--ca-surface-2:#eae5d9;--ca-border:#c9c1b0;--ca-muted:#5d5648;--ca-bezel:#e5e0d4;',
      '}',
      'body{padding-top:78px;transition:background-color .2s ease,color .2s ease}',
      '.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
      /* Odometer */
      '.ca-odo{display:inline-flex;align-items:center;height:1.25em;line-height:1.25em;overflow:hidden;vertical-align:middle}',
      '.ca-odo-space{display:inline-block;width:.35em}',
      '.ca-odo-col{display:inline-block;height:1.25em;overflow:hidden;position:relative}',
      '.ca-odo-track{display:flex;flex-direction:column;transform:translateY(calc(var(--odometer-progress, 0) * -5 * 1.25em));transition:transform .42s cubic-bezier(.22,1,.36,1);will-change:transform}',
      '.ca-odo-track [data-odometer-glyph]{display:block;height:1.25em;line-height:1.25em;text-align:center}',
      '.ca-nav-btn:hover,.ca-nav-btn:focus-visible,.ca-nav-btn.is-active,.ca-pill-btn:hover,.ca-pill-btn:focus-visible{--odometer-progress:1}',
      /* Floating Centered Dithered-Bezel Navbar */
      '.ca-nav-outer{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:900;width:min(1160px,calc(100vw - 20px));padding:4px;border-radius:14px;',
      '  background:radial-gradient(circle at 1px 1px,var(--ca-border) 1px,transparent 0) 0 0/4px 4px,var(--ca-bezel);',
      '  border:1px solid var(--ca-border);box-shadow:0 12px 32px rgba(0,0,0,.38);backdrop-filter:blur(10px);}',
      '.ca-nav-inner{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:10px;background:var(--ca-surface);border:1px solid var(--ca-border);overflow-x:auto;scrollbar-width:none}',
      '.ca-nav-inner::-webkit-scrollbar{display:none}',
      '.ca-brand{display:inline-flex;align-items:center;gap:8px;font:700 12px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.08em;white-space:nowrap;padding:4px 6px;color:var(--ink)}',
      '.ca-brand svg{flex:none;color:var(--or)}',
      '.ca-nav-links{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none}',
      '.ca-nav-btn,.ca-pill-btn,.ca-odo,.ca-odo-col{flex:none}',
      '.ca-nav-btn,.ca-pill-btn{min-height:34px;padding:5px 10px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--ink);font:600 13px/1 Manrope,system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;cursor:pointer;transition:border-color .15s,background-color .15s}',
      '.ca-nav-btn:hover,.ca-pill-btn:hover{background:var(--ca-surface-2);border-color:var(--ca-border)}',
      '.ca-nav-btn.is-active{background:var(--btn);color:var(--btnink);border-color:var(--btn)}',
      '.ca-nav-right{display:flex;align-items:center;gap:6px;flex:none}',
      '.ca-status-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:999px;border:1px solid var(--ca-border);background:var(--ca-surface-2);color:var(--ink);font:700 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.04em;white-space:nowrap}',
      '.ca-ping{width:7px;height:7px;border-radius:50%;background:var(--ca-muted);display:inline-block;position:relative}',
      '.ca-ping.is-live{background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.6);animation:caPing 2s infinite}',
      '@keyframes caPing{0%{box-shadow:0 0 0 0 rgba(34,197,94,.6)}70%{box-shadow:0 0 0 7px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}',
      '.ca-pill-btn{border-color:var(--ca-border);background:var(--ca-surface-2);font:700 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.05em}',
      '.ca-pill-btn.is-open{border-color:var(--or);color:var(--or)}',
      /* Ticket Index */
      '.ca-ticket-idx{position:absolute;top:7px;right:10px;font:700 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.08em;opacity:.62;pointer-events:none}',
      /* Operations & Export Studio */
      '.ca-ops-wrap{margin-top:16px;border:1px solid var(--ca-border);border-radius:12px;background:var(--ca-surface);overflow:hidden}',
      '.ca-ops-strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:var(--ca-surface-2)}',
      '.ca-ops-strip-meta{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font:600 12px/1.3 ui-monospace,SFMono-Regular,Consolas,monospace}',
      '.ca-ops-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;border:1px solid var(--ca-border);background:var(--ca-surface);font-weight:700}',
      '.ca-ops-badge.is-ok{border-color:#22c55e;color:#22c55e}.ca-ops-badge.is-warn{border-color:var(--or);color:var(--or)}',
      '.ca-ops-drawer{border-top:1px solid var(--ca-border);padding:16px}',
      '.ca-ops-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px;border-bottom:1px solid var(--ca-border);padding-bottom:10px}',
      '.ca-ops-tab{min-height:34px;padding:6px 12px;border-radius:8px;border:1px solid var(--ca-border);background:transparent;color:var(--ink);font:700 12px/1 ui-monospace,SFMono-Regular,Consolas,monospace;text-transform:uppercase;letter-spacing:.04em;cursor:pointer}',
      '.ca-ops-tab.is-active{background:var(--btn);color:var(--btnink);border-color:var(--btn)}',
      '.ca-ops-panel{display:grid;gap:14px}',
      '.ca-ops-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}',
      '.ca-card{border:1px solid var(--ca-border);border-radius:10px;background:var(--ca-surface-2);padding:14px;display:grid;gap:8px;align-content:start}',
      '.ca-mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}',
      '.ca-meter{height:10px;border-radius:999px;background:var(--thin);overflow:hidden}',
      '.ca-meter>i{display:block;height:100%;background:var(--or);transition:width .25s ease}',
      '.ca-btn-sm{min-height:34px;padding:6px 11px;border-radius:8px;border:1px solid var(--ca-border);background:var(--ca-surface);color:var(--ink);font:700 12px/1.1 Manrope,system-ui,sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}',
      '.ca-btn-sm.primary{background:var(--or);border-color:var(--or);color:#000}',
      '.ca-btn-sm:hover{border-color:var(--or)}',
      '.ca-offline{padding:14px;border:1px dashed var(--or);border-radius:10px;background:var(--ca-surface-2);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}',
      '.ca-list{margin:0;padding-left:18px;font-size:14px}.ca-list li{margin:4px 0}',
      '.ca-rsvp-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid var(--ca-border);border-radius:8px;background:var(--ca-surface)}',
      '.ca-outreach-card textarea{min-height:110px;font-size:13px;line-height:1.45}',
      '@media(max-width:720px){body{padding-top:72px}.ca-brand span,.ca-status-pill{display:none}.ca-nav-btn{padding:5px 7px;font-size:12px}}',
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'ca-theme-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------------ *
   * State for Live Backend & Ops Studio                                *
   * ------------------------------------------------------------------ */
  var state = {
    apiLive: false,
    apiChecked: false,
    readiness: null,
    opsOpen: false,
    opsTab: 'readiness',
    dateCheck: null,
    speakerVerify: null,
    speakerVerifyUrl: '',
    cohostMatches: null,
    rsvpData: null,
    outreachPack: null,
    siteSync: null,
    archiveResult: null,
    loading: {},
  };

  var NAV_ITEMS = [
    { key: 'topic', label: 'Topic', targets: ['n-topic'] },
    { key: 'speaker', label: 'Speaker', targets: ['n-speaker'] },
    { key: 'venue', label: 'Room', targets: ['n-venue'] },
    { key: 'plan', label: 'Date', targets: ['n-plan'] },
    { key: 'reach', label: 'Listing', targets: ['n-seo', 'n-reach'] },
  ];

  /* ------------------------------------------------------------------ *
   * 3. Floating Centered Dithered-Bezel Navbar                         *
   * ------------------------------------------------------------------ */
  function buildNavbar() {
    if (document.querySelector('.ca-nav-outer')) return;
    var nav = document.createElement('nav');
    nav.className = 'ca-nav-outer';
    nav.setAttribute('aria-label', 'Baithak architecture navigation');

    var linksHtml = NAV_ITEMS.map(function (item) {
      return (
        '<button type="button" class="ca-nav-btn" data-ca-nav="' +
        esc(item.key) +
        '">' +
        odoHTML(item.label) +
        '</button>'
      );
    }).join('');

    var themeNow = getSavedTheme();
    nav.innerHTML =
      '<div class="ca-nav-inner">' +
      '  <div class="ca-brand" title="AI Baithak // Session Architecture">' +
      '    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">' +
      '      <rect x="1.5" y="1.5" width="15" height="15" stroke="currentColor" stroke-width="1.5"/>' +
      '      <rect x="5" y="5" width="3.5" height="3.5" fill="currentColor"/>' +
      '      <rect x="9.5" y="9.5" width="3.5" height="3.5" fill="currentColor"/>' +
      '      <line x1="9" y1="1.5" x2="9" y2="16.5" stroke="currentColor" stroke-width="1" stroke-opacity=".45"/>' +
      '      <line x1="1.5" y1="9" x2="16.5" y2="9" stroke="currentColor" stroke-width="1" stroke-opacity=".45"/>' +
      '    </svg>' +
      '    <span>BAITHAK // 02</span>' +
      '  </div>' +
      '  <div class="ca-nav-links" role="navigation" aria-label="Planner tabs">' +
      linksHtml +
      '  </div>' +
      '  <div class="ca-nav-right">' +
      '    <span class="ca-status-pill" id="ca-status-pill">' +
      '      <i class="ca-ping" id="ca-status-ping"></i>' +
      '      <span id="ca-status-text">LOCAL</span>' +
      '    </span>' +
      '    <button type="button" class="ca-pill-btn" data-ca-ops-toggle aria-expanded="false">' +
      odoHTML('OPS') +
      '    </button>' +
      '    <button type="button" class="ca-pill-btn" data-ca-theme-toggle aria-pressed="' +
      (themeNow === 'light' ? 'true' : 'false') +
      '">' +
      odoHTML(themeNow === 'dark' ? 'PAPER' : 'DARK') +
      '    </button>' +
      '  </div>' +
      '</div>';

    document.body.prepend(nav);

    nav.addEventListener('click', function (e) {
      var navBtn = e.target.closest('[data-ca-nav]');
      if (navBtn) {
        var key = navBtn.getAttribute('data-ca-nav');
        var item = NAV_ITEMS.find(function (x) {
          return x.key === key;
        });
        var target = null;
        if (item) {
          for (var i = 0; i < item.targets.length; i++) {
            target = $(item.targets[i]);
            if (target) break;
          }
        }
        if (target) {
          target.click();
          target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          global.location.hash = '#' + key;
        }
        syncActiveNav();
        return;
      }

      if (e.target.closest('[data-ca-ops-toggle]')) {
        state.opsOpen = !state.opsOpen;
        renderOpsStudio();
        if (state.opsOpen) loadActiveTab();
        return;
      }

      if (e.target.closest('[data-ca-theme-toggle]')) {
        var next = document.documentElement.dataset.caTheme === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      }
    });
  }

  function updateStatusPill() {
    var ping = $('ca-status-ping');
    var txt = $('ca-status-text');
    if (!ping || !txt) return;
    if (state.apiLive) {
      ping.classList.add('is-live');
      var score =
        state.readiness && typeof state.readiness.score === 'number'
          ? state.readiness.score
          : null;
      txt.textContent = score !== null ? 'LIVE · ' + score + '%' : 'LIVE';
    } else {
      ping.classList.remove('is-live');
      txt.textContent = 'LOCAL';
    }
  }

  function syncActiveNav() {
    var activeNote = document.querySelector('#board .note[aria-selected="true"]');
    var activeKey = activeNote ? activeNote.getAttribute('data-go') || '' : '';
    if (!activeKey && activeNote && activeNote.id) {
      activeKey = activeNote.id.replace(/^n-/, '');
    }
    if (activeKey === 'seo') activeKey = 'reach';

    document.querySelectorAll('.ca-nav-btn[data-ca-nav]').forEach(function (btn) {
      var k = btn.getAttribute('data-ca-nav');
      var isOn = k === activeKey;
      btn.classList.toggle('is-active', isOn);
      btn.setAttribute('aria-current', isOn ? 'page' : 'false');
    });
  }

  /* ------------------------------------------------------------------ *
   * 4. Numbered Architectural Ticket Enhancement                       *
   * ------------------------------------------------------------------ */
  function enhanceBoardTickets() {
    var notes = document.querySelectorAll('#board .note');
    notes.forEach(function (note, idx) {
      if (!note.querySelector('.ca-ticket-idx')) {
        var span = document.createElement('span');
        span.className = 'ca-ticket-idx';
        span.textContent = String(idx + 1).padStart(2, '0');
        note.prepend(span);
      }
    });
    syncActiveNav();
  }

  /* ------------------------------------------------------------------ *
   * 5. Collapsible Operations & Export Studio (.ca-ops-wrap)           *
   * ------------------------------------------------------------------ */
  function mountOpsContainer() {
    if ($('ca-ops-wrap')) return $('ca-ops-wrap');
    var board = $('board');
    if (!board || !board.parentNode) return null;
    var wrap = document.createElement('section');
    wrap.id = 'ca-ops-wrap';
    wrap.className = 'ca-ops-wrap';
    wrap.setAttribute('aria-label', 'Operations and Export Studio');
    board.insertAdjacentElement('afterend', wrap);
    return wrap;
  }

  function hasApi() {
    return Boolean(global.BaithakAPI && typeof global.BaithakAPI.health === 'function');
  }

  var probeTimer = null;
  function scheduleProbe(delayMs) {
    clearTimeout(probeTimer);
    probeTimer = setTimeout(probeBackend, delayMs || 0);
  }

  async function probeBackend() {
    if (!hasApi()) {
      state.apiLive = false;
      state.apiChecked = true;
      updateStatusPill();
      renderOpsStudio();
      return false;
    }
    try {
      await global.BaithakAPI.health();
      state.apiLive = true;
      state.apiChecked = true;
      try {
        state.readiness = await global.BaithakAPI.getReadiness();
      } catch (_) {}
      updateStatusPill();
      renderOpsStudio();
      return true;
    } catch (_) {
      state.apiLive = false;
      state.apiChecked = true;
      updateStatusPill();
      renderOpsStudio();
      return false;
    }
  }

  function offlineBannerHTML() {
    return (
      '<div class="ca-offline">' +
      '  <div>' +
      '    <strong>Backend server not connected</strong>' +
      '    <p class="soft" style="margin:2px 0 0"><small>Start Node server: <code>node server/index.mjs</code></small></p>' +
      '  </div>' +
      '  <button type="button" class="ca-btn-sm primary" data-ca-action="retry-api">Retry connection</button>' +
      '</div>'
    );
  }

  async function loadActiveTab() {
    if (!hasApi()) return;
    if (!state.apiLive) {
      var ok = await probeBackend();
      if (!ok) return;
    }
    var t = state.opsTab;
    try {
      if (t === 'readiness') {
        state.loading.readiness = true;
        renderOpsStudio();
        var plan = typeof L.P === 'function' ? L.P() : {};
        var res = await Promise.all([
          global.BaithakAPI.getReadiness(),
          plan.date ? global.BaithakAPI.checkDate(plan.date, plan.time || '14:00') : Promise.resolve(null),
        ]);
        state.readiness = res[0];
        state.dateCheck = res[1];
      } else if (t === 'speakers') {
        state.loading.speakers = true;
        renderOpsStudio();
        var curTopic = typeof L.topic === 'function' ? L.topic() : null;
        state.cohostMatches = await global.BaithakAPI.getCoHostMatches(curTopic ? curTopic.id : '');
      } else if (t === 'rsvps') {
        state.loading.rsvps = true;
        renderOpsStudio();
        state.rsvpData = await global.BaithakAPI.getRsvps();
      } else if (t === 'outreach') {
        state.loading.outreach = true;
        renderOpsStudio();
        state.outreachPack = await global.BaithakAPI.getOutreachPack();
      }
    } catch (err) {
      state.apiLive = false;
      updateStatusPill();
      say('Backend unreachable: ' + (err && err.message ? err.message : 'offline'));
    } finally {
      state.loading[t] = false;
      updateStatusPill();
      renderOpsStudio();
    }
  }

  function renderReadinessTab() {
    if (!hasApi() || !state.apiLive) return offlineBannerHTML();
    var r = state.readiness;
    var dc = state.dateCheck;
    var plan = typeof L.P === 'function' ? L.P() : {};
    var html = '<div class="ca-ops-grid">';

    html += '<div class="ca-card">';
    html += '<div style="display:flex;justify-content:space-between;align-items:baseline">';
    html += '<strong>Live Readiness Score</strong>';
    html += '<span class="ca-mono" style="font-size:20px;font-weight:700">' + (r ? esc(r.score) + '%' : '—') + '</span>';
    html += '</div>';
    if (r) {
      html += '<div class="ca-meter"><i style="width:' + Math.max(0, Math.min(100, Number(r.score) || 0)) + '%"></i></div>';
      html += '<small class="soft">' + esc(r.summary || '') + (r.daysUntilSession !== null && r.daysUntilSession !== undefined ? ' · ' + esc(r.daysUntilSession) + 'd away' : '') + '</small>';
      if (r.breakdown) {
        html +=
          '<div class="ca-mono" style="font-size:12px">Topic ' +
          esc(r.breakdown.topic) +
          '/20 · Speaker ' +
          esc(r.breakdown.speaker) +
          '/30 · Room ' +
          esc(r.breakdown.venue) +
          '/30 · Date ' +
          esc(r.breakdown.date) +
          '/20</div>';
      }
      if (Array.isArray(r.blockers) && r.blockers.length) {
        html += '<ul class="ca-list">' + r.blockers.map(function (b) {
          return '<li>[' + esc(b.area) + '] ' + esc(b.message) + '</li>';
        }).join('') + '</ul>';
      } else {
        html += '<p style="margin:0"><small>All four pillars are ready.</small></p>';
      }
    } else {
      html += '<small class="soft">Loading readiness…</small>';
    }
    html += '</div>';

    html += '<div class="ca-card">';
    html += '<div style="display:flex;justify-content:space-between;align-items:center">';
    html += '<strong>Karachi Date Check</strong>';
    html += '<button type="button" class="ca-btn-sm" data-ca-action="check-date">Check date</button>';
    html += '</div>';
    html += '<small class="soft">Current: ' + esc(plan.date || 'Not set') + (plan.time ? ' · ' + esc(plan.time) : '') + '</small>';
    if (dc) {
      html += '<div style="font-size:13px">' + esc(dc.dayOfWeek || '') + (dc.gapDays !== null && dc.gapDays !== undefined ? ' · ' + esc(dc.gapDays) + ' days after Session 9' : '') + '</div>';
      if (Array.isArray(dc.warnings) && dc.warnings.length) {
        html += '<ul class="ca-list">' + dc.warnings.map(function (w) {
          return '<li>[' + esc(w.severity || 'warn') + '] ' + esc(w.message) + '</li>';
        }).join('') + '</ul>';
      } else {
        html += '<p style="margin:0"><small>No Ramadan, Eid, Jummah, or holiday conflicts detected.</small></p>';
      }
      if (Array.isArray(dc.suggestedDates) && dc.suggestedDates.length) {
        html += '<div><small class="soft">Conflict-free weekends:</small><div class="row" style="margin-top:6px">' +
          dc.suggestedDates.map(function (d) {
            return '<button type="button" class="ca-btn-sm" data-ca-pick-date="' + esc(d) + '">' + esc(d) + '</button>';
          }).join('') + '</div></div>';
      }
    } else {
      html += '<small class="soft">Click "Check date" to verify Ramadan, Eid, Jummah, and public holidays.</small>';
    }
    html += '</div></div>';
    return html;
  }

  function renderSpeakersTab() {
    if (!hasApi() || !state.apiLive) return offlineBannerHTML();
    var spMap = typeof L.speakers === 'function' ? L.speakers() : {};
    var speakerOptions = Object.entries(spMap).map(function (entry) {
      var sp = entry[1] || {};
      return sp.link
        ? '<option value="' + esc(sp.link) + '">' + esc(sp.name || entry[0]) + ' — ' + esc(sp.link) + '</option>'
        : '';
    }).filter(Boolean).join('');

    var html = '<div class="ca-ops-grid">';
    html += '<div class="ca-card">';
    html += '<strong>Live GitHub / URL Evidence Verifier</strong>';
    html += '<form id="ca-verify-form" style="display:grid;gap:8px">';
    if (speakerOptions) {
      html += '<select id="ca-verify-preset" aria-label="Pick candidate link"><option value="">Pick a candidate link or paste URL below…</option>' + speakerOptions + '</select>';
    }
    html += '<div style="display:flex;gap:8px"><input id="ca-verify-url" type="url" placeholder="https://github.com/username" value="' + esc(state.speakerVerifyUrl) + '" required>';
    html += '<button type="submit" class="ca-btn-sm primary">' + (state.loading.verify ? 'Checking…' : 'Verify') + '</button></div>';
    html += '</form>';

    var v = state.speakerVerify;
    if (v) {
      html += '<div style="font-size:13px"><strong>' + (v.reachable ? 'Reachable' : 'Unreachable') + ' (' + esc(v.kind || 'web') + ')</strong> — ' + esc(v.note || '') + '</div>';
      var f = v.fetchedFacts || {};
      if (v.kind === 'github') {
        html += '<div class="ca-mono" style="font-size:12px">' +
          esc(f.name || f.username || '') +
          (f.publicRepos !== undefined ? ' · ' + esc(f.publicRepos) + ' repos' : '') +
          (f.followers !== undefined ? ' · ' + esc(f.followers) + ' followers' : '') +
          (Array.isArray(f.topLanguages) && f.topLanguages.length ? ' · ' + esc(f.topLanguages.join(', ')) : '') +
          '</div>';
        if (f.bio) html += '<p style="margin:0;font-size:13px">' + esc(f.bio) + '</p>';
        if (Array.isArray(f.recentRepos) && f.recentRepos.length) {
          html += '<ul class="ca-list">' + f.recentRepos.map(function (repo) {
            var safeUrl = /^https?:\/\//i.test(repo.url || '') ? repo.url : '';
            var label = safeUrl
              ? '<a href="' + esc(safeUrl) + '" target="_blank" rel="noopener">' + esc(repo.name) + '</a>'
              : esc(repo.name);
            return '<li>' + label + (repo.language ? ' (' + esc(repo.language) + ')' : '') + (repo.stars ? ' ★' + esc(repo.stars) : '') + (repo.description ? ' — ' + esc(repo.description) : '') + '</li>';
          }).join('') + '</ul>';
        }
      } else if (f.title || f.description) {
        html += '<div style="font-size:13px"><b>' + esc(f.title || '') + '</b><br><span class="soft">' + esc(f.description || '') + '</span></div>';
      }
      if (Array.isArray(v.suggestedEvidence) && v.suggestedEvidence.length) {
        var scoreLabel = { '-1': 'Not checked', 0: 'No', 1: 'Some evidence', 2: 'Clear evidence' };
        html += '<div><small class="soft">Suggested evidence scores:</small><ul class="ca-list">' +
          v.suggestedEvidence.map(function (s) {
            return '<li><b>' + esc(scoreLabel[String(s.suggestedScore)] || s.suggestedScore) + ':</b> ' + esc(s.label) + ' <span class="soft">(' + esc(s.reason) + ')</span></li>';
          }).join('') + '</ul></div>';
      }
    }
    html += '</div>';

    html += '<div class="ca-card">';
    html += '<div style="display:flex;justify-content:space-between;align-items:center">';
    html += '<strong>Co-Host Auto-Matcher</strong>';
    html += '<button type="button" class="ca-btn-sm" data-ca-action="refresh-cohosts">Refresh</button>';
    html += '</div>';
    var matches = Array.isArray(state.cohostMatches) ? state.cohostMatches : (state.cohostMatches && state.cohostMatches.matches) || [];
    if (matches.length) {
      html += '<ul class="ca-list">' + matches.slice(0, 6).map(function (m) {
        return '<li><b>' + esc(m.primaryName) + ' + ' + esc(m.cohostName) + '</b> — covers ' + esc(m.coveredCount) + '/' + esc(m.totalMust) + (m.combinedReady ? ' (Ready together)' : '') + (Array.isArray(m.newlyCovered) && m.newlyCovered.length ? '<br><small class="soft">Co-host covers: ' + esc(m.newlyCovered.join('; ')) + '</small>' : '') + '</li>';
      }).join('') + '</ul>';
    } else {
      html += '<small class="soft">No co-host pairings needed or fewer than two eligible candidates yet.</small>';
    }
    html += '</div></div>';
    return html;
  }

  function renderRsvpsTab() {
    if (!hasApi() || !state.apiLive) return offlineBannerHTML();
    var data = state.rsvpData || {};
    var summary = data.summary || {};
    var list = Array.isArray(data.rsvps) ? data.rsvps : [];
    var cap = Number(summary.capacity) || 40;
    var confirmed = Number(summary.confirmed) || 0;
    var pct = Math.max(0, Math.min(100, Math.round((confirmed / cap) * 100)));

    var html = '<div class="ca-ops-grid">';
    html += '<div class="ca-card">';
    html += '<div style="display:flex;justify-content:space-between;align-items:baseline"><strong>Capacity & Attendance</strong><span class="ca-mono">' + esc(confirmed) + ' / ' + esc(cap) + '</span></div>';
    html += '<div class="ca-meter"><i style="width:' + pct + '%"></i></div>';
    html += '<div class="ca-mono" style="font-size:12px">Confirmed: ' + esc(confirmed) + ' · Waitlist: ' + esc(summary.waitlist || 0) + ' · Checked in: ' + esc(summary.checkedIn || 0) + ' · Laptops: ' + esc(summary.laptopCount || 0) + '</div>';
    if (summary.recommendedAudReason) {
      html += '<small class="soft">Recommended audience: ' + esc(summary.recommendedAudReason) + '</small>';
    }
    html += '<form id="ca-rsvp-form" style="display:grid;gap:8px;margin-top:6px">';
    html += '<input name="name" placeholder="Attendee name" required maxlength="100">';
    html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">';
    html += '<select name="skillLevel"><option value="1">New to AI</option><option value="2" selected>Tried a few things</option><option value="3">Building already</option></select>';
    html += '<label class="ck" style="min-height:36px;font-size:13px"><input type="checkbox" name="hasLaptop" checked> Bringing laptop</label>';
    html += '</div>';
    html += '<input name="contact" placeholder="Contact (optional)" maxlength="120">';
    html += '<button type="submit" class="ca-btn-sm primary">Quick Add RSVP</button>';
    html += '</form></div>';

    html += '<div class="ca-card">';
    html += '<div style="display:flex;justify-content:space-between;align-items:center"><strong>Roster (' + esc(list.length) + ')</strong><button type="button" class="ca-btn-sm" data-ca-action="refresh-rsvps">Refresh</button></div>';
    if (list.length) {
      html += '<div style="display:grid;gap:8px;max-height:280px;overflow:auto">' + list.map(function (r) {
        return '<div class="ca-rsvp-row"><div><b>' + esc(r.name) + '</b> <span class="ca-mono" style="font-size:11px">[' + esc(r.status) + '] L' + esc(r.skillLevel || 2) + (r.hasLaptop ? ' · Laptop' : '') + '</span></div>' +
          '<div style="display:flex;gap:6px">' +
          '<button type="button" class="ca-btn-sm ' + (r.checkedIn ? 'primary' : '') + '" data-ca-checkin="' + esc(r.id) + '" data-ca-checked="' + (r.checkedIn ? '1' : '0') + '">' + (r.checkedIn ? 'Checked in' : 'Check in') + '</button>' +
          '<button type="button" class="ca-btn-sm" data-ca-cancel-rsvp="' + esc(r.id) + '">Cancel</button>' +
          '</div></div>';
      }).join('') + '</div>';
    } else {
      html += '<small class="soft">No RSVPs recorded yet.</small>';
    }
    html += '</div></div>';
    return html;
  }

  var OUTREACH_CHANNELS = [
    ['venueRequest', '1. Venue Request'],
    ['venueFollowUp', '2. 48h Venue Follow-up'],
    ['speakerInvite', '3. Speaker Invite'],
    ['cohostInvite', '4. Co-Host Invite'],
    ['whatsappAnnouncement', '5. WhatsApp Blast'],
    ['romanUrduAnnouncement', '6. Roman Urdu Invite'],
    ['linkedinPost', '7. LinkedIn Post'],
    ['xThread', '8. X Thread (3 Posts)'],
    ['postSessionThankYou', '9. Post-Session Thank-You'],
  ];

  function renderOutreachTab() {
    if (!hasApi() || !state.apiLive) return offlineBannerHTML();
    var pack = state.outreachPack;
    if (!pack) return '<small class="soft">Loading 9-channel outreach pack…</small>';

    var html = '<div class="ca-ops-grid">';
    OUTREACH_CHANNELS.forEach(function (pair) {
      var key = pair[0];
      var title = pair[1];
      var entry = pack[key];
      if (!entry) return;
      var text = entry.text || '';
      var wa = /^https?:\/\//i.test(entry.whatsappUrl || '') ? entry.whatsappUrl : '';
      var mail = /^mailto:/i.test(entry.mailtoUrl || '') ? entry.mailtoUrl : '';
      html += '<div class="ca-card ca-outreach-card">';
      html += '<strong>' + esc(title) + '</strong>';
      html += '<textarea id="ca-out-' + esc(key) + '" readonly>' + esc(text) + '</textarea>';
      html += '<div style="display:flex;flex-wrap:wrap;gap:6px">';
      html += '<button type="button" class="ca-btn-sm primary" data-ca-copy="ca-out-' + esc(key) + '">Copy</button>';
      if (wa) html += '<a class="ca-btn-sm" href="' + esc(wa) + '" target="_blank" rel="noopener">Open WhatsApp</a>';
      if (mail) html += '<a class="ca-btn-sm" href="' + esc(mail) + '">Email</a>';
      html += '</div></div>';
    });
    html += '</div>';
    return html;
  }

  function renderExportsTab() {
    if (!hasApi() || !state.apiLive) return offlineBannerHTML();
    var urls = (global.BaithakAPI && global.BaithakAPI.exportUrls) || {
      ics: '/api/export/ics',
      brief: '/api/export/brief.md',
      runsheet: '/api/export/runsheet.html',
      venuesCsv: '/api/export/venues.csv',
      rsvpsCsv: '/api/export/rsvps.csv',
      snapshot: '/api/export/snapshot.json',
    };
    var exportsList = [
      [urls.ics, 'Calendar (.ics)'],
      [urls.brief, 'Session Brief (.md)'],
      [urls.runsheet, 'Run Sheet (.html)'],
      [urls.venuesCsv, 'Venues (.csv)'],
      [urls.rsvpsCsv, 'RSVPs (.csv)'],
      [urls.snapshot, 'Full Snapshot (.json)'],
    ];

    var html = '<div class="ca-ops-grid">';
    html += '<div class="ca-card">';
    html += '<strong>One-Click Session Exports</strong>';
    html += '<div style="display:flex;flex-wrap:wrap;gap:8px">' + exportsList.map(function (item) {
      return '<a class="ca-btn-sm" href="' + esc(item[0]) + '" target="_blank" rel="noopener">' + esc(item[1]) + '</a>';
    }).join('') + '</div>';
    html += '<hr style="border:0;border-top:1px solid var(--ca-border);margin:4px 0">';
    html += '<div style="display:flex;justify-content:space-between;align-items:center">';
    html += '<strong>ai-baithak.com Sync</strong>';
    html += '<button type="button" class="ca-btn-sm" data-ca-action="sync-site">' + (state.loading.sync ? 'Checking…' : 'Check ai-baithak.com Sync') + '</button>';
    html += '</div>';
    if (state.siteSync) {
      var s = state.siteSync;
      html += '<div style="font-size:13px">' + (s.reachable ? (s.upToDate ? 'Up to date with official site.' : esc((s.potentiallyNew || []).length) + ' potentially new session(s) on site.') : 'Could not reach ai-baithak.com.') + '</div>';
      if (Array.isArray(s.potentiallyNew) && s.potentiallyNew.length) {
        html += '<ul class="ca-list">' + s.potentiallyNew.map(function (x) {
          return '<li>' + esc(x.title || '') + '</li>';
        }).join('') + '</ul>';
      }
    }
    html += '</div>';

    html += '<div class="ca-card">';
    html += '<strong>Archive Current Session</strong>';
    html += '<form id="ca-archive-form" style="display:grid;gap:8px">';
    html += '<input name="actualAttendance" type="number" min="0" placeholder="Actual attendance (optional)">';
    html += '<textarea name="notes" placeholder="Session retrospective notes (what worked, venue quirks)…" style="min-height:80px"></textarea>';
    html += '<label class="ck" style="min-height:36px;font-size:13px"><input type="checkbox" name="resetForNext"> Advance +21 days & reset for next session</label>';
    html += '<button type="submit" class="ca-btn-sm primary">Archive Session</button>';
    html += '</form>';
    if (state.archiveResult) {
      html += '<small class="soft">Archived: ' + esc(state.archiveResult.topicTitle || state.archiveResult.id || 'Saved') + '</small>';
    }
    html += '</div></div>';
    return html;
  }

  function renderOpsStudio() {
    var wrap = mountOpsContainer();
    if (!wrap) return;

    var toggleBtn = document.querySelector('[data-ca-ops-toggle]');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', state.opsOpen ? 'true' : 'false');
      toggleBtn.classList.toggle('is-open', state.opsOpen);
    }

    var score = state.readiness && typeof state.readiness.score === 'number' ? state.readiness.score : null;
    var badgeClass = !state.apiLive ? '' : score === 100 ? 'is-ok' : 'is-warn';
    var badgeText = !state.apiLive
      ? 'LOCAL MODE'
      : score !== null
        ? 'READINESS ' + score + '%'
        : 'LIVE CONNECTED';

    var strip =
      '<div class="ca-ops-strip">' +
      '  <div class="ca-ops-strip-meta">' +
      '    <span class="ca-ops-badge ' + esc(badgeClass) + '">' + esc(badgeText) + '</span>' +
      '    <span>OPERATIONS & EXPORT STUDIO</span>' +
      (!state.apiLive && state.apiChecked ? '<span class="soft">Start Node server: <code>node server/index.mjs</code></span>' : '') +
      '  </div>' +
      '  <button type="button" class="ca-btn-sm" data-ca-ops-toggle-inline>' +
      (state.opsOpen ? 'Close Studio' : 'Open Studio') +
      '  </button>' +
      '</div>';

    if (!state.opsOpen) {
      wrap.innerHTML = strip;
      return;
    }

    var tabsMeta = [
      ['readiness', 'Readiness & Date'],
      ['speakers', 'Speakers & Co-Host'],
      ['rsvps', 'RSVPs'],
      ['outreach', '9-Channel Outreach'],
      ['exports', 'Exports & Archive'],
    ];

    var tabButtons = tabsMeta.map(function (t) {
      var active = state.opsTab === t[0];
      return (
        '<button type="button" class="ca-ops-tab ' +
        (active ? 'is-active' : '') +
        '" data-ca-tab="' +
        esc(t[0]) +
        '">' +
        esc(t[1]) +
        '</button>'
      );
    }).join('');

    var body = '';
    if (state.opsTab === 'readiness') body = renderReadinessTab();
    else if (state.opsTab === 'speakers') body = renderSpeakersTab();
    else if (state.opsTab === 'rsvps') body = renderRsvpsTab();
    else if (state.opsTab === 'outreach') body = renderOutreachTab();
    else if (state.opsTab === 'exports') body = renderExportsTab();

    wrap.innerHTML =
      strip +
      '<div class="ca-ops-drawer">' +
      '  <div class="ca-ops-tabs" role="tablist">' +
      tabButtons +
      '  </div>' +
      '  <div class="ca-ops-panel">' +
      body +
      '  </div>' +
      '</div>';
  }

  function bindOpsEvents() {
    var wrap = mountOpsContainer();
    if (!wrap || wrap.dataset.caBound) return;
    wrap.dataset.caBound = '1';

    wrap.addEventListener('click', async function (e) {
      if (e.target.closest('[data-ca-ops-toggle-inline]')) {
        state.opsOpen = !state.opsOpen;
        renderOpsStudio();
        if (state.opsOpen) loadActiveTab();
        return;
      }

      var tabBtn = e.target.closest('[data-ca-tab]');
      if (tabBtn) {
        state.opsTab = tabBtn.getAttribute('data-ca-tab');
        renderOpsStudio();
        loadActiveTab();
        return;
      }

      var dateBtn = e.target.closest('[data-ca-pick-date]');
      if (dateBtn && typeof L.setP === 'function') {
        var nextDate = dateBtn.getAttribute('data-ca-pick-date');
        L.setP({ date: nextDate });
        say('Session date set to ' + nextDate);
        scheduleProbe(150);
        if (state.opsOpen) loadActiveTab();
        return;
      }

      var copyBtn = e.target.closest('[data-ca-copy]');
      if (copyBtn) {
        var ta = $(copyBtn.getAttribute('data-ca-copy'));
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

      var checkinBtn = e.target.closest('[data-ca-checkin]');
      if (checkinBtn && hasApi()) {
        var id = checkinBtn.getAttribute('data-ca-checkin');
        var cur = checkinBtn.getAttribute('data-ca-checked') === '1';
        try {
          await global.BaithakAPI.checkInRsvp(id, !cur);
          await loadActiveTab();
        } catch (err) {
          say(err.message || 'Check-in failed.');
        }
        return;
      }

      var cancelBtn = e.target.closest('[data-ca-cancel-rsvp]');
      if (cancelBtn && hasApi()) {
        var rid = cancelBtn.getAttribute('data-ca-cancel-rsvp');
        try {
          var res = await global.BaithakAPI.cancelRsvp(rid);
          if (res && res.promotedRsvp) {
            say('Cancelled. Promoted ' + res.promotedRsvp.name + ' from waitlist.');
          } else {
            say('RSVP cancelled.');
          }
          await loadActiveTab();
        } catch (err) {
          say(err.message || 'Cancel failed.');
        }
        return;
      }

      var actBtn = e.target.closest('[data-ca-action]');
      if (!actBtn) return;
      var action = actBtn.getAttribute('data-ca-action');
      if (action === 'retry-api') {
        var ok = await probeBackend();
        if (ok) loadActiveTab();
      } else if (action === 'check-date' && hasApi()) {
        var p = typeof L.P === 'function' ? L.P() : {};
        try {
          state.dateCheck = await global.BaithakAPI.checkDate(p.date || '', p.time || '14:00');
          renderOpsStudio();
        } catch (err) {
          say(err.message || 'Date check failed.');
        }
      } else if (action === 'refresh-cohosts' || action === 'refresh-rsvps') {
        loadActiveTab();
      } else if (action === 'sync-site' && hasApi()) {
        state.loading.sync = true;
        renderOpsStudio();
        try {
          state.siteSync = await global.BaithakAPI.checkOfficialSiteSync();
        } catch (err) {
          say(err.message || 'Sync check failed.');
        } finally {
          state.loading.sync = false;
          renderOpsStudio();
        }
      }
    });

    wrap.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'ca-verify-preset' && e.target.value) {
        var input = $('ca-verify-url');
        if (input) input.value = e.target.value;
        state.speakerVerifyUrl = e.target.value;
      }
    });

    wrap.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!hasApi()) return;

      if (e.target.id === 'ca-verify-form') {
        var urlInput = $('ca-verify-url');
        var url = urlInput ? urlInput.value.trim() : '';
        if (!url) return;
        state.speakerVerifyUrl = url;
        state.loading.verify = true;
        renderOpsStudio();
        try {
          var t = typeof L.topic === 'function' ? L.topic() : null;
          state.speakerVerify = await global.BaithakAPI.verifySpeakerLink(url, t ? t.id : null);
        } catch (err) {
          say(err.message || 'Verification failed.');
        } finally {
          state.loading.verify = false;
          renderOpsStudio();
        }
      } else if (e.target.id === 'ca-rsvp-form') {
        var fd = new FormData(e.target);
        try {
          await global.BaithakAPI.registerRsvp({
            name: fd.get('name'),
            skillLevel: Number(fd.get('skillLevel') || 2),
            hasLaptop: Boolean(fd.get('hasLaptop')),
            contact: fd.get('contact') || '',
          });
          say('RSVP added.');
          await loadActiveTab();
        } catch (err) {
          say(err.message || 'RSVP failed.');
        }
      } else if (e.target.id === 'ca-archive-form') {
        var afd = new FormData(e.target);
        var att = afd.get('actualAttendance');
        try {
          var out = await global.BaithakAPI.archiveSession({
            actualAttendance: att === '' || att === null ? null : Number(att),
            notes: afd.get('notes') || '',
            resetForNext: Boolean(afd.get('resetForNext')),
          });
          state.archiveResult = out && out.archived ? out.archived : out;
          say('Session archived.');
          renderOpsStudio();
        } catch (err) {
          say(err.message || 'Archive failed.');
        }
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * Boot & Hook into window.Planner.views                              *
   * ------------------------------------------------------------------ */
  injectStyles();
  buildNavbar();
  mountOpsContainer();
  bindOpsEvents();
  enhanceBoardTickets();
  renderOpsStudio();
  scheduleProbe(50);

  if (L && Array.isArray(L.views)) {
    L.views.push(function () {
      enhanceBoardTickets();
      if (hasApi()) scheduleProbe(400);
    });
  }

  global.addEventListener('hashchange', function () {
    setTimeout(syncActiveNav, 0);
  });
})(window);
