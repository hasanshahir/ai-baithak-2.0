/* Floating Centered Dithered-Bezel Command Navbar (.ca-nav-outer)
   + Authentic Empty-Span Odometer Helper + Ticket-Notched Board Enhancement
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'ca-theme';
  var REEL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  var NAV_ITEMS = [
    { id: 'topic', label: 'TOPIC', target: 'n-topic' },
    { id: 'speaker', label: 'SPEAKER', target: 'n-speaker' },
    { id: 'venue', label: 'ROOM', target: 'n-venue' },
    { id: 'plan', label: 'DATE', target: 'n-plan' },
    { id: 'seo', label: 'LISTING', target: 'n-seo', fallback: 'n-reach' }
  ];

  function esc(val) {
    return String(val == null ? '' : val).replace(/[&<>"']/g, function (c) {
      return '&#' + c.charCodeAt(0) + ';';
    });
  }

  /* ------------------------------------------------------------------ *
   * 1. Theme Controller ('dark' #000 default | 'light' #f1eee7 paper)   *
   * ------------------------------------------------------------------ */
  function readSavedTheme() {
    try {
      var saved = global.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {}
    return 'dark';
  }

  function applyTheme(mode) {
    var next = mode === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    root.dataset.caTheme = next;
    root.dataset.theme = next;
    root.style.colorScheme = next;
    try {
      global.localStorage.setItem(STORAGE_KEY, next);
    } catch (_) {}

    var btn = document.getElementById('ca-theme-toggle');
    if (btn) {
      var nextLabel = next === 'dark' ? 'LIGHT' : 'DARK';
      var icon = next === 'dark' ? '☀' : '☾';
      btn.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
      btn.title = next === 'dark' ? 'Switch to Light Paper Theme (#f1eee7)' : 'Switch to Dark Studio Theme (#000)';
      btn.innerHTML = '<span aria-hidden="true">' + icon + '</span>' + odoHTML(nextLabel);
    }
    return next;
  }

  function toggleTheme() {
    var current = document.documentElement.dataset.caTheme === 'light' ? 'light' : 'dark';
    return applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  /* ------------------------------------------------------------------ *
   * 2. AUTHENTIC Empty-Span Odometer Helper (contentarchitecture.dev)  *
   * ------------------------------------------------------------------ */
  function reelGlyphs(ch, idx) {
    var code = ch.charCodeAt(0);
    var isLower = ch >= 'a' && ch <= 'z';
    var out = [ch];
    for (var k = 1; k <= 4; k++) {
      var pick = REEL_ALPHABET[(code + idx * 7 + k * 11) % REEL_ALPHABET.length];
      out.push(isLower ? pick.toLowerCase() : pick);
    }
    out.push(ch);
    return out;
  }

  function odoHTML(label) {
    var text = String(label == null ? '' : label);
    var html = '<span class="sr-only">' + esc(text) + '</span><span class="ca-odo" aria-hidden="true">';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === ' ') {
        html += '<span class="ca-odo-space">&nbsp;</span>';
        continue;
      }
      var glyphs = reelGlyphs(ch, i);
      var delay = i * 26;
      html +=
        '<span class="ca-odo-col">' +
        '<span class="ca-odo-invis">' +
        esc(ch) +
        '</span>' +
        '<span class="ca-odo-reel" style="transition-delay:calc(var(--odometer-progress,0) * ' +
        delay +
        'ms)">';
      for (var g = 0; g < glyphs.length; g++) {
        html += '<span data-odometer-glyph="' + esc(glyphs[g]) + '"></span>';
      }
      html += '</span></span>';
    }
    html += '</span>';
    return html;
  }

  /* ------------------------------------------------------------------ *
   * Scoped Styles for Odometer Layout + Navbar Controls + Ticket Badge *
   * ------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('ca-tickets-nav-styles')) return;
    var css = [
      ':root[data-ca-theme="dark"]{--bg:#000000;--ink:#f5f2eb;--ca-dither-base:#141414;--ca-dither-dot:rgba(255,255,255,.16);--ca-nav-bg:#000000;--ca-nav-border:rgba(255,255,255,.12);--ca-accent:#f7941d;--ca-green:#22c55e}',
      ':root[data-ca-theme="light"]{--bg:#f1eee7;--ink:#232323;--ca-dither-base:#dedede;--ca-dither-dot:rgba(35,35,35,.16);--ca-nav-bg:#ffffff;--ca-nav-border:#cbcbcb;--ca-accent:#ff9100;--ca-green:#16a34a}',
      '.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
      '[data-odometer-glyph]::before{content:attr(data-odometer-glyph)}',
      '.ca-odo{display:inline-flex;align-items:center;height:1em;line-height:1;overflow:hidden;vertical-align:middle}',
      '.ca-odo-space{display:inline-block;width:.36em;height:1em}',
      '.ca-odo-col{position:relative;display:inline-block;height:1em;line-height:1;overflow:hidden}',
      '.ca-odo-invis{display:block;visibility:hidden;line-height:1em}',
      '.ca-odo-reel{position:absolute;top:0;left:0;right:0;display:inline-flex;flex-direction:column;line-height:1em;transform:translateY(calc(var(--odometer-progress,0) * -5em));transition:transform 520ms cubic-bezier(.23,1,.32,1);will-change:transform}',
      '.ca-odo-reel>[data-odometer-glyph]{display:block;height:1em;line-height:1em;text-align:center}',
      '.ca-nav-outer{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:60;max-width:calc(100vw - 16px)}',
      '.ca-nav-inner{display:flex;align-items:center;gap:4px;white-space:nowrap}',
      '.ca-nav-brand,.ca-nav-btn,.ca-nav-ctrl{min-height:30px;padding:4px 9px;border:1px solid transparent;border-radius:3px;background:transparent;color:var(--ink,#f5f2eb);font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;font-weight:500;letter-spacing:.05em;text-transform:uppercase;display:inline-flex;align-items:center;gap:7px;cursor:pointer;flex:none;--odometer-progress:0;transition:background-color 150ms ease,border-color 150ms ease,color 150ms ease}',
      '.ca-nav-brand{padding:3px 9px 3px 5px;color:var(--ink,#ffffff);font-weight:600;border-color:var(--ca-nav-border,rgba(255,255,255,.1))}',
      '.ca-nav-brand:hover,.ca-nav-btn:hover,.ca-nav-ctrl:hover{--odometer-progress:1;border-color:rgba(247,148,29,.65);background:rgba(255,255,255,.06)}',
      '.ca-nav-brand:focus-visible,.ca-nav-btn:focus-visible,.ca-nav-ctrl:focus-visible{--odometer-progress:1;outline:2px solid #f7941d;outline-offset:1px}',
      '.ca-nav-btn.is-active{background:#f7941d;border-color:#f7941d;color:#000000;font-weight:600}',
      '.ca-nav-btn.is-active:hover{background:#ffa326;border-color:#ffa326}',
      '.ca-nav-ctrl[aria-pressed="true"]{border-color:#f7941d;color:#f7941d;background:rgba(247,148,29,.12)}',
      '.ca-nav-sep{width:1px;height:18px;background:rgba(255,255,255,.14);margin:0 2px;flex:none}',
      '.ca-nav-status{min-height:28px;padding:3px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#d6d0c4;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:10.5px;letter-spacing:.05em;text-transform:uppercase;display:inline-flex;align-items:center;gap:6px;flex:none}',
      '.ca-nav-status.is-live{color:#f5f2eb;border-color:rgba(34,197,94,.42)}',
      '.ca-nav-status .ca-status-dot{position:relative;display:inline-block;width:7px;height:7px;border-radius:50%;background:#f7941d;flex:none}',
      '.ca-nav-status.is-live .ca-status-dot{background:#22c55e}',
      '.ca-nav-status .ca-ping-ring{position:absolute;inset:0;border-radius:50%;background:inherit;animation:statusPing 1.8s cubic-bezier(0,0,.2,1) infinite}',
      '@keyframes statusPing{75%,100%{transform:scale(2.1);opacity:0}}',
      '.ca-ticket-idx{display:block;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:10.5px;font-weight:600;color:#f7941d;letter-spacing:.08em;font-variant-numeric:tabular-nums;margin-bottom:2px}',
      '@media(prefers-reduced-motion:reduce){.ca-odo-reel{transition:none}.ca-nav-status .ca-ping-ring{animation:none}}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'ca-tickets-nav-styles';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  /* ------------------------------------------------------------------ *
   * 3. Floating Centered Dithered-Bezel Command Navbar (.ca-nav-outer) *
   * ------------------------------------------------------------------ */
  function brandMarkSVG() {
    return (
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<rect x="0.75" y="0.75" width="22.5" height="22.5" rx="2.5" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5"/>' +
      '<rect x="3" y="4" width="18" height="2.5" fill="#f7941d"/>' +
      '<rect x="3" y="8.5" width="13" height="2.5" fill="currentColor"/>' +
      '<rect x="3" y="13" width="18" height="2.5" fill="currentColor" fill-opacity="0.75"/>' +
      '<rect x="3" y="17.5" width="9" height="2.5" fill="#f7941d"/>' +
      '<rect x="14" y="17.5" width="7" height="2.5" fill="currentColor"/>' +
      '</svg>'
    );
  }

  function clickNavTarget(targetId, fallbackId) {
    var el = document.getElementById(targetId) || (fallbackId ? document.getElementById(fallbackId) : null);
    if (!el) return;
    el.click();
    var panelId = el.getAttribute('aria-controls');
    var panel = panelId ? document.getElementById(panelId) : null;
    if (panel && typeof panel.scrollIntoView === 'function') {
      var rect = panel.getBoundingClientRect();
      if (rect.top < 64 || rect.top > global.innerHeight * 0.75) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function getFxEnabled() {
    var fx = global.CAAsciiCurtain;
    if (!fx) return false;
    if (typeof fx.isEnabled === 'function') return !!fx.isEnabled();
    if (typeof fx.enabled === 'boolean') return fx.enabled;
    return !!document.documentElement.dataset.caFx;
  }

  function toggleFx(btn) {
    var fx = global.CAAsciiCurtain;
    var next = !getFxEnabled();
    if (fx) {
      if (typeof fx.toggle === 'function') {
        var res = fx.toggle();
        if (typeof res === 'boolean') next = res;
      } else if (next && typeof fx.enable === 'function') {
        fx.enable();
      } else if (!next && typeof fx.disable === 'function') {
        fx.disable();
      } else if (typeof fx.setEnabled === 'function') {
        fx.setEnabled(next);
      } else {
        fx.enabled = next;
      }
    }
    if (btn) {
      btn.setAttribute('aria-pressed', next ? 'true' : 'false');
    }
  }

  function buildNavbar() {
    var existing = document.querySelectorAll('.ca-nav-outer');
    for (var i = 0; i < existing.length; i++) {
      if (existing[i].parentNode) existing[i].parentNode.removeChild(existing[i]);
    }

    var nav = document.createElement('nav');
    nav.id = 'ca-nav-outer';
    nav.className = 'ca-nav-outer';
    nav.setAttribute('aria-label', 'Command navigation');

    var inner = document.createElement('div');
    inner.className = 'ca-nav-inner';

    var brand = document.createElement('button');
    brand.type = 'button';
    brand.className = 'ca-nav-brand';
    brand.setAttribute('aria-label', 'Baithak 02 home');
    brand.innerHTML = brandMarkSVG() + odoHTML('BAITHAK // 02');
    brand.addEventListener('click', function () {
      clickNavTarget('n-topic');
      global.scrollTo({ top: 0, behavior: 'smooth' });
    });
    inner.appendChild(brand);

    var sep1 = document.createElement('span');
    sep1.className = 'ca-nav-sep';
    sep1.setAttribute('aria-hidden', 'true');
    inner.appendChild(sep1);

    for (var n = 0; n < NAV_ITEMS.length; n++) {
      (function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ca-nav-btn';
        btn.dataset.caNavId = item.id;
        btn.dataset.target = item.target;
        if (item.fallback) btn.dataset.fallback = item.fallback;
        btn.innerHTML = odoHTML(item.label);
        btn.addEventListener('click', function () {
          clickNavTarget(item.target, item.fallback);
          syncActiveNav();
        });
        inner.appendChild(btn);
      })(NAV_ITEMS[n]);
    }

    var sep2 = document.createElement('span');
    sep2.className = 'ca-nav-sep';
    sep2.setAttribute('aria-hidden', 'true');
    inner.appendChild(sep2);

    var status = document.createElement('span');
    status.id = 'ca-nav-status';
    status.className = 'ca-pill ca-nav-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.innerHTML =
      '<span class="ca-status-dot"><span class="ca-ping-ring"></span></span>' +
      '<span class="ca-nav-status-text">LOCAL</span>';
    inner.appendChild(status);

    var cmdBtn = document.createElement('button');
    cmdBtn.type = 'button';
    cmdBtn.className = 'ca-nav-ctrl';
    cmdBtn.title = 'Open Command Palette (Ctrl/Cmd+K)';
    cmdBtn.innerHTML = odoHTML('⌘K');
    cmdBtn.addEventListener('click', function () {
      if (global.CACommandPalette && typeof global.CACommandPalette.open === 'function') {
        global.CACommandPalette.open();
      }
    });
    inner.appendChild(cmdBtn);

    var opsBtn = document.createElement('button');
    opsBtn.type = 'button';
    opsBtn.className = 'ca-nav-ctrl';
    opsBtn.title = 'Toggle Operations Studio';
    opsBtn.innerHTML = odoHTML('OPS');
    opsBtn.addEventListener('click', function () {
      if (global.CAOpsStudio && typeof global.CAOpsStudio.toggle === 'function') {
        global.CAOpsStudio.toggle();
      }
    });
    inner.appendChild(opsBtn);

    var fxBtn = document.createElement('button');
    fxBtn.type = 'button';
    fxBtn.id = 'ca-fx-toggle';
    fxBtn.className = 'ca-nav-ctrl';
    fxBtn.title = 'Toggle ASCII Curtain FX';
    fxBtn.setAttribute('aria-pressed', getFxEnabled() ? 'true' : 'false');
    fxBtn.innerHTML = odoHTML('FX');
    fxBtn.addEventListener('click', function () {
      toggleFx(fxBtn);
    });
    inner.appendChild(fxBtn);

    var themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.id = 'ca-theme-toggle';
    themeBtn.className = 'ca-nav-ctrl';
    themeBtn.setAttribute('data-ca-theme-toggle', '1');
    themeBtn.addEventListener('click', toggleTheme);
    inner.appendChild(themeBtn);

    nav.appendChild(inner);
    if (document.body) {
      document.body.insertBefore(nav, document.body.firstChild);
    }

    applyTheme(readSavedTheme());
    syncActiveNav();
  }

  /* ------------------------------------------------------------------ *
   * Live Status Pill Polling (window.BaithakAPI?.getReadiness)         *
   * ------------------------------------------------------------------ */
  function extractScore(res) {
    if (typeof res === 'number' && isFinite(res)) return Math.round(res);
    if (!res || typeof res !== 'object') return null;
    var candidates = [res.score, res.readiness, res.percent, res.pct];
    for (var i = 0; i < candidates.length; i++) {
      var n = Number(candidates[i]);
      if (isFinite(n)) return Math.round(n);
    }
    return null;
  }

  function refreshStatus() {
    var pill = document.getElementById('ca-nav-status');
    var textEl = pill ? pill.querySelector('.ca-nav-status-text') : null;
    if (!pill || !textEl) return;

    var api = global.BaithakAPI;
    if (!api || typeof api.getReadiness !== 'function') {
      pill.classList.remove('is-live');
      textEl.textContent = 'LOCAL';
      return;
    }

    try {
      Promise.resolve(api.getReadiness())
        .then(function (res) {
          var score = extractScore(res);
          if (score === null) {
            pill.classList.remove('is-live');
            textEl.textContent = 'LOCAL';
            return;
          }
          var clamped = Math.max(0, Math.min(100, score));
          pill.classList.add('is-live');
          textEl.textContent = 'LIVE \u00b7 ' + clamped + '%';
        })
        .catch(function () {
          pill.classList.remove('is-live');
          textEl.textContent = 'LOCAL';
        });
    } catch (_) {
      pill.classList.remove('is-live');
      textEl.textContent = 'LOCAL';
    }
  }

  /* ------------------------------------------------------------------ *
   * 4. Ticket-Notched Board Enhancement (#board .note + Nav Sync)      *
   * ------------------------------------------------------------------ */
  function syncActiveNav() {
    var selectedNote = document.querySelector('#board .note[aria-selected="true"]');
    var selectedId = selectedNote ? selectedNote.id : '';
    var navBtns = document.querySelectorAll('#ca-nav-outer .ca-nav-btn');

    for (var i = 0; i < navBtns.length; i++) {
      var btn = navBtns[i];
      var t = btn.dataset.target || '';
      var fb = btn.dataset.fallback || '';
      var match = !!selectedId && (selectedId === t || (fb && selectedId === fb));
      btn.classList.toggle('is-active', match);
      if (match) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    }
  }

  function enhanceTickets() {
    var notes = document.querySelectorAll('#board .note');
    for (var i = 0; i < notes.length; i++) {
      var note = notes[i];
      var idxLabel = (i < 9 ? '0' : '') + (i + 1) + ' //';
      var existing = note.querySelector('.ca-ticket-idx');
      if (!existing) {
        var badge = document.createElement('span');
        badge.className = 'ca-ticket-idx';
        badge.textContent = idxLabel;
        note.insertBefore(badge, note.firstChild);
      } else if (existing.textContent !== idxLabel) {
        existing.textContent = idxLabel;
      }
    }
    syncActiveNav();
  }

  function hookPlannerAndBoard() {
    if (global.Planner && Array.isArray(global.Planner.views)) {
      if (global.Planner.views.indexOf(enhanceTickets) === -1) {
        global.Planner.views.push(enhanceTickets);
      }
    }

    var board = document.getElementById('board');
    if (board && typeof MutationObserver === 'function' && !board.dataset.caObserved) {
      board.dataset.caObserved = '1';
      var observer = new MutationObserver(function () {
        enhanceTickets();
      });
      observer.observe(board, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-selected']
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * Bootstrap                                                          *
   * ------------------------------------------------------------------ */
  var statusTimer = null;

  function init() {
    injectStyles();
    applyTheme(readSavedTheme());
    buildNavbar();
    hookPlannerAndBoard();
    enhanceTickets();
    refreshStatus();

    if (!statusTimer) {
      statusTimer = global.setInterval(refreshStatus, 15000);
    }
  }

  applyTheme(readSavedTheme());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  global.CATheme = {
    get: function () {
      return document.documentElement.dataset.caTheme === 'light' ? 'light' : 'dark';
    },
    set: applyTheme,
    toggle: toggleTheme
  };

  global.CATicketsAndNav = {
    odoHTML: odoHTML,
    setTheme: applyTheme,
    toggleTheme: toggleTheme,
    refreshStatus: refreshStatus,
    enhanceTickets: enhanceTickets
  };
})(window);
