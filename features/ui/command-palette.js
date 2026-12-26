/* ContentArchitecture Command Palette (Ctrl/Cmd+K) & ASCII Telemetry Footer
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  if (global.__CA_CMDK_LOADED__) return;
  global.__CA_CMDK_LOADED__ = true;

  var ESC_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;',
  };

  function esc(val) {
    return String(val == null ? '' : val).replace(/[&<>"'`]/g, function (ch) {
      return ESC_MAP[ch] || ch;
    });
  }

  function say(msg) {
    if (global.Planner && typeof global.Planner.say === 'function') {
      global.Planner.say(msg);
      return;
    }
    var toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = String(msg || '');
      toast.hidden = false;
    }
  }

  function injectStyles() {
    if (document.getElementById('ca-cmdk-styles')) return;
    var style = document.createElement('style');
    style.id = 'ca-cmdk-styles';
    style.textContent = [
      '.ca-cmdk-backdrop{',
      '  position:fixed;inset:0;z-index:1200;',
      '  display:flex;align-items:flex-start;justify-content:center;',
      '  padding:min(12vh,96px) 16px 24px;',
      '  background:rgba(0,0,0,0.68);',
      '  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);',
      '}',
      '.ca-cmdk-backdrop[hidden]{display:none !important}',
      '.ca-cmdk-panel{',
      '  width:min(640px,100%);',
      '  padding:4px;',
      '  border-radius:8px;',
      '  border:1px solid var(--ca-hairline,rgba(255,255,255,0.16));',
      '  background-color:var(--ca-dither-base,#111111);',
      '  background-image:repeating-conic-gradient(var(--ca-dither-dot,rgba(255,255,255,0.22)) 0% 25%,transparent 0% 50%);',
      '  background-size:4px 4px;',
      '  box-shadow:0 24px 64px rgba(0,0,0,0.58);',
      '  font-family:var(--font-mono,"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace);',
      '}',
      '.ca-cmdk-surface{',
      '  background:var(--ca-surface,#141414);',
      '  color:var(--ca-ink,#f5f2eb);',
      '  border:1px solid var(--ca-hairline,rgba(255,255,255,0.14));',
      '  border-radius:5px;',
      '  overflow:hidden;',
      '}',
      '.ca-cmdk-head{',
      '  display:flex;align-items:center;gap:10px;',
      '  padding:12px 14px;',
      '  border-bottom:1px solid var(--ca-hairline,rgba(255,255,255,0.12));',
      '  background:var(--ca-card-bg,var(--ca-surface,#191919));',
      '}',
      '.ca-cmdk-prompt{',
      '  color:var(--ca-accent,var(--or,#ff9100));',
      '  font-size:13px;font-weight:700;letter-spacing:0.06em;user-select:none;flex:0 0 auto;',
      '}',
      '.ca-cmdk-input{',
      '  flex:1 1 auto;min-width:0;width:100%;',
      '  margin:0;padding:2px 0;border:0;outline:0;background:transparent;',
      '  color:var(--ca-ink,#f5f2eb);',
      '  font-family:var(--font-mono,"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace);',
      '  font-size:14px;line-height:1.4;',
      '}',
      '.ca-cmdk-input::placeholder{color:var(--ca-soft,#8c8578);opacity:0.85}',
      '.ca-cmdk-esc{',
      '  flex:0 0 auto;padding:3px 7px;border-radius:3px;',
      '  border:1px solid var(--ca-hairline,rgba(255,255,255,0.18));',
      '  background:transparent;color:var(--ca-soft,#9a9488);',
      '  font-family:inherit;font-size:10px;letter-spacing:0.08em;cursor:pointer;',
      '}',
      '.ca-cmdk-list{',
      '  max-height:min(54vh,420px);overflow-y:auto;padding:6px;',
      '  display:flex;flex-direction:column;gap:2px;',
      '}',
      '.ca-cmdk-group{',
      '  padding:8px 10px 4px;font-size:10px;font-weight:600;',
      '  letter-spacing:0.12em;text-transform:uppercase;',
      '  color:var(--ca-soft,#8c8578);user-select:none;',
      '}',
      '.ca-cmdk-item{',
      '  display:flex;align-items:center;justify-content:space-between;gap:12px;',
      '  width:100%;text-align:left;padding:9px 10px;border-radius:4px;',
      '  border:1px solid transparent;background:transparent;',
      '  color:var(--ca-ink,#f5f2eb);font-family:inherit;font-size:13px;',
      '  cursor:pointer;transition:background-color 90ms ease,border-color 90ms ease;',
      '}',
      '.ca-cmdk-item:hover,.ca-cmdk-item.is-active{',
      '  background:var(--ca-accent-soft,rgba(255,145,0,0.16));',
      '  border-color:var(--ca-accent,var(--or,#ff9100));',
      '  outline:none;',
      '}',
      '.ca-cmdk-item-main{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}',
      '.ca-cmdk-item-title{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ca-cmdk-item-sub{font-size:11px;color:var(--ca-soft,#9a9488);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ca-cmdk-badge{',
      '  flex:0 0 auto;font-size:10px;letter-spacing:0.06em;text-transform:uppercase;',
      '  padding:2px 6px;border-radius:3px;',
      '  border:1px solid var(--ca-hairline,rgba(255,255,255,0.16));',
      '  color:var(--ca-soft,#9a9488);',
      '}',
      '.ca-cmdk-item.is-active .ca-cmdk-badge{',
      '  color:var(--ca-accent,var(--or,#ff9100));',
      '  border-color:var(--ca-accent,var(--or,#ff9100));',
      '}',
      '.ca-cmdk-empty{padding:22px 14px;text-align:center;font-size:12px;color:var(--ca-soft,#9a9488)}',
      '.ca-cmdk-foot{',
      '  display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;',
      '  padding:8px 12px;border-top:1px solid var(--ca-hairline,rgba(255,255,255,0.12));',
      '  font-size:10px;letter-spacing:0.06em;color:var(--ca-soft,#8c8578);',
      '  background:var(--ca-card-bg,var(--ca-surface,#191919));',
      '}',
      '.ca-telemetry-bar{',
      '  margin-top:14px;padding:8px 10px;',
      '  border:1px solid var(--ca-hairline,rgba(255,255,255,0.14));',
      '  border-radius:4px;',
      '  background:var(--ca-surface,rgba(0,0,0,0.22));',
      '  color:var(--ca-soft,#9a9488);',
      '  font-family:var(--font-mono,"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace);',
      '  font-size:11px;line-height:1.5;letter-spacing:0.04em;',
      '  overflow-x:auto;white-space:nowrap;',
      '}',
      '.ca-telemetry-trigger{',
      '  appearance:none;-webkit-appearance:none;border:0;background:transparent;padding:0 2px;margin:0;',
      '  color:var(--ca-accent,var(--or,#ff9100));font:inherit;font-weight:600;cursor:pointer;',
      '  text-decoration:underline;text-underline-offset:3px;',
      '}',
      '.ca-telemetry-trigger:hover{opacity:0.85}',
      '.ca-telemetry-motion{color:var(--ca-ink,#f5f2eb);font-weight:600}',
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------ *
   * Live Planner & Platform Action Helpers                             *
   * ------------------------------------------------------------------ */
  function jumpToTab(key) {
    var btn = document.getElementById('n-' + key) || document.querySelector('[data-ca-nav="' + key + '"]');
    if (btn) {
      btn.click();
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    global.location.hash = '#' + key;
  }

  function toggleTheme() {
    var btn = document.querySelector('[data-ca-theme-toggle]');
    if (btn) {
      btn.click();
      return;
    }
    var cur = document.documentElement.dataset.caTheme === 'light' ? 'light' : 'dark';
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.caTheme = next;
    document.documentElement.dataset.theme = next;
    try {
      global.localStorage.setItem('ca-theme', next);
    } catch (_) {}
    say('Theme: ' + (next === 'dark' ? 'DARK (#000)' : 'PAPER (#f1eee7)'));
  }

  function toggleOpsStudio() {
    if (global.CAOpsStudio && typeof global.CAOpsStudio.toggle === 'function') {
      global.CAOpsStudio.toggle();
      return;
    }
    var btn =
      document.querySelector('[data-ca-ops-toggle]') ||
      document.querySelector('[data-ca-ops-toggle-inline]');
    if (btn) {
      btn.click();
      return;
    }
    say('Operations Studio unavailable.');
  }

  function toggleAsciiFx() {
    var curtain = global.CAAsciiCurtain;
    if (typeof curtain === 'function') {
      curtain();
      return;
    }
    if (curtain && typeof curtain.toggle === 'function') {
      curtain.toggle();
      return;
    }
    if (curtain && typeof curtain.setEnabled === 'function') {
      curtain.setEnabled(!curtain.enabled);
      return;
    }
    var btn = document.querySelector('[data-ca-ascii-toggle]');
    if (btn) {
      btn.click();
      return;
    }
    say('ASCII FX module is not loaded.');
  }

  function triggerExport(url, label) {
    try {
      var a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (_) {
      global.open(url, '_blank', 'noopener');
    }
    say('Exporting ' + label + '…');
  }

  function isVisibleButton(id) {
    var el = document.getElementById(id);
    if (!el || el.hidden || el.hasAttribute('hidden')) return null;
    if (el.offsetParent === null && global.getComputedStyle(el).position !== 'fixed') return null;
    return el;
  }

  function buildCommands() {
    var cmds = [];
    var planner = global.Planner || {};
    var p = typeof planner.P === 'function' ? planner.P() : {};

    // 1. Tabs
    var tabs = [
      ['topic', '01 Topic', 'Topic ranking, weights & votes'],
      ['speaker', '02 Speaker', 'Candidate rubric & qualification checklist'],
      ['venue', '03 Room', 'Karachi venue fit & requirements'],
      ['plan', '04 Date', 'Run sheet, venue & speaker outreach'],
      ['reach', '05 Listing', 'Public search listing & SEO preview'],
    ];
    for (var i = 0; i < tabs.length; i++) {
      (function (t) {
        cmds.push({
          id: 'tab-' + t[0],
          group: 'Navigate',
          title: 'Jump to ' + t[1],
          subtitle: t[2],
          badge: 'TAB',
          keywords: 'tab jump ' + t[0] + ' ' + t[1] + ' ' + t[2],
          run: function () {
            jumpToTab(t[0]);
          },
        });
      })(tabs[i]);
    }

    // 2. Workspace / UI Toggles
    var isLight = document.documentElement.dataset.caTheme === 'light';
    cmds.push({
      id: 'toggle-theme',
      group: 'Workspace',
      title: isLight ? 'Switch theme to DARK (#000)' : 'Switch theme to PAPER (#f1eee7)',
      subtitle: 'Toggle ContentArchitecture dark / paper palette',
      badge: isLight ? 'PAPER' : 'DARK',
      keywords: 'theme dark paper light #000 #f1eee7 toggle',
      run: toggleTheme,
    });

    cmds.push({
      id: 'toggle-ops',
      group: 'Workspace',
      title: 'Toggle OPS STUDIO',
      subtitle: 'Open or collapse Operations & Export Studio',
      badge: 'OPS',
      keywords: 'ops studio operations exports rsvp archive readiness',
      run: toggleOpsStudio,
    });

    cmds.push({
      id: 'toggle-ascii',
      group: 'Workspace',
      title: 'Toggle ASCII FX',
      subtitle: 'Toggle procedural ASCII curtain overlay',
      badge: 'FX',
      keywords: 'ascii fx curtain shader visual effect toggle',
      run: toggleAsciiFx,
    });

    // 3. Top 6 Ranked Topics
    var rankedTopics = typeof planner.rank === 'function' ? planner.rank() : [];
    if (Array.isArray(rankedTopics)) {
      var topTopics = rankedTopics.slice(0, 6);
      for (var tIdx = 0; tIdx < topTopics.length; tIdx++) {
        (function (t, rankIdx) {
          var picked = p && p.topic === t.id;
          cmds.push({
            id: 'topic-' + t.id,
            group: 'Top Ranked Topics',
            title: (picked ? 'Unpick topic: ' : 'Pick topic: ') + (t.t || t.id),
            subtitle: 'Rank #' + (rankIdx + 1) + ' · Score ' + (t.s != null ? t.s : '—') + '/100',
            badge: picked ? 'PICKED' : 'SCORE ' + (t.s != null ? t.s : ''),
            keywords: 'topic pick ' + (t.t || '') + ' ' + (t.d || ''),
            run: function () {
              if (typeof planner.setP === 'function') {
                var nextId = p && p.topic === t.id ? '' : t.id;
                planner.setP({ topic: nextId });
                say(nextId ? 'Picked topic: ' + t.t : 'Cleared topic pick.');
              }
            },
          });
        })(topTopics[tIdx], tIdx);
      }
    }

    // 4. Top 6 Karachi Venues
    var rooms =
      typeof planner.rooms === 'function'
        ? planner.rooms()
        : typeof planner.allV === 'function'
          ? planner.allV()
          : [];
    if (Array.isArray(rooms)) {
      var statusLabels = Array.isArray(planner.STATUS)
        ? planner.STATUS
        : ['Not asked', 'Asked', 'Confirmed'];
      var topRooms = rooms.slice(0, 6);
      for (var vIdx = 0; vIdx < topRooms.length; vIdx++) {
        (function (v) {
          var picked = p && p.venue === v.id;
          var stLabel = statusLabels[v.st || 0] || 'Unknown';
          cmds.push({
            id: 'venue-' + v.id,
            group: 'Top Karachi Venues',
            title: (picked ? 'Unpick venue: ' : 'Pick venue: ') + (v.n || v.id),
            subtitle: (v.a || 'Karachi') + (v.k ? ' · ' + v.k : '') + ' · ' + stLabel,
            badge: picked ? 'PICKED' : stLabel,
            keywords: 'venue room karachi pick ' + (v.n || '') + ' ' + (v.a || '') + ' ' + (v.k || ''),
            run: function () {
              if (typeof planner.setP === 'function') {
                var nextId = p && p.venue === v.id ? '' : v.id;
                planner.setP({ venue: nextId });
                say(nextId ? 'Picked venue: ' + v.n : 'Cleared venue pick.');
              }
            },
          });
        })(topRooms[vIdx]);
      }
    }

    // 5. Quick Exports
    var urls = (global.BaithakAPI && global.BaithakAPI.exportUrls) || {
      ics: '/api/export/ics',
      brief: '/api/export/brief.md',
      runsheet: '/api/export/runsheet.html',
      snapshot: '/api/export/snapshot.json',
    };
    var exportsList = [
      ['ics', 'Export Calendar (.ics)', urls.ics || '/api/export/ics', '.ICS'],
      ['brief', 'Export Brief.md', urls.brief || '/api/export/brief.md', '.MD'],
      ['runsheet', 'Export Run Sheet (.html)', urls.runsheet || '/api/export/runsheet.html', '.HTML'],
      ['snapshot', 'Export Public Snapshot (.json)', urls.snapshot || '/api/export/snapshot.json', '.JSON'],
    ];
    for (var eIdx = 0; eIdx < exportsList.length; eIdx++) {
      (function (ex) {
        cmds.push({
          id: 'export-' + ex[0],
          group: 'Quick Exports',
          title: ex[1],
          subtitle: ex[2],
          badge: ex[3],
          keywords: 'export download ' + ex[0] + ' ' + ex[1] + ' ' + ex[3],
          run: function () {
            triggerExport(ex[2], ex[1]);
          },
        });
      })(exportsList[eIdx]);
    }

    // 6. Optional AI Triggers (#aiT / #aiV when visible)
    var aiT = isVisibleButton('aiT');
    if (aiT) {
      cmds.push({
        id: 'ai-topics',
        group: 'AI Assistants',
        title: aiT.textContent.trim() || 'Suggest topics with Claude',
        subtitle: 'Trigger #aiT topic brainstorming',
        badge: 'AI',
        keywords: 'ai claude suggest topics generate #aiT',
        run: function () {
          aiT.click();
        },
      });
    }
    var aiV = isVisibleButton('aiV');
    if (aiV) {
      cmds.push({
        id: 'ai-venues',
        group: 'AI Assistants',
        title: aiV.textContent.trim() || 'Search the web for more rooms',
        subtitle: 'Trigger #aiV Karachi venue search',
        badge: 'AI',
        keywords: 'ai claude search web rooms venues karachi #aiV',
        run: function () {
          aiV.click();
        },
      });
    }

    return cmds;
  }

  /* ------------------------------------------------------------------ *
   * Fuzzy Match & Scoring                                              *
   * ------------------------------------------------------------------ */
  function fuzzyScore(query, text) {
    if (!query) return 1;
    var q = query.toLowerCase().trim();
    if (!q) return 1;
    var target = String(text || '').toLowerCase();
    var directIdx = target.indexOf(q);
    if (directIdx !== -1) {
      return 100 - Math.min(directIdx, 40);
    }
    var qi = 0;
    var score = 0;
    var streak = 0;
    for (var ti = 0; ti < target.length && qi < q.length; ti++) {
      if (target.charAt(ti) === q.charAt(qi)) {
        qi++;
        streak++;
        score += 2 + streak;
      } else {
        streak = 0;
      }
    }
    return qi === q.length ? score : 0;
  }

  /* ------------------------------------------------------------------ *
   * Command Palette UI & Keyboard Controller                           *
   * ------------------------------------------------------------------ */
  var state = {
    open: false,
    query: '',
    activeIndex: 0,
    filtered: [],
    lastFocus: null,
  };

  var els = {
    backdrop: null,
    panel: null,
    input: null,
    list: null,
  };

  function runDialogMotion(entering) {
    var motion = global.CAMotion;
    if (motion && typeof motion.dialogTransition === 'function' && els.panel) {
      try {
        return motion.dialogTransition(els.panel, entering, els.backdrop);
      } catch (_) {}
    }
    if (els.panel && typeof els.panel.animate === 'function') {
      try {
        if (entering) {
          els.panel.animate(
            [
              { opacity: 0, transform: 'translateY(-8px) scale(0.985)' },
              { opacity: 1, transform: 'translateY(0) scale(1)' },
            ],
            { duration: 150, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
          );
        }
      } catch (_) {}
    }
    return null;
  }

  function ensurePaletteDOM() {
    if (els.backdrop && document.body.contains(els.backdrop)) return;
    injectStyles();

    var backdrop = document.createElement('div');
    backdrop.className = 'ca-cmdk-backdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Command Palette');

    backdrop.innerHTML =
      '<div class="ca-cmdk-panel">' +
      '  <div class="ca-cmdk-surface">' +
      '    <div class="ca-cmdk-head">' +
      '      <span class="ca-cmdk-prompt">&gt;_</span>' +
      '      <input type="text" class="ca-cmdk-input" autocomplete="off" spellcheck="false" aria-label="Search commands" placeholder="Type a command, tab, topic, venue, or export…">' +
      '      <button type="button" class="ca-cmdk-esc" data-cmdk-close>ESC</button>' +
      '    </div>' +
      '    <div class="ca-cmdk-list" role="listbox" aria-label="Commands"></div>' +
      '    <div class="ca-cmdk-foot">' +
      '      <span>↑↓ NAVIGATE · ↵ EXECUTE · ESC CLOSE</span>' +
      '      <span>CTRL+K / CMD+K</span>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(backdrop);

    els.backdrop = backdrop;
    els.panel = backdrop.querySelector('.ca-cmdk-panel');
    els.input = backdrop.querySelector('.ca-cmdk-input');
    els.list = backdrop.querySelector('.ca-cmdk-list');

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop || e.target.closest('[data-cmdk-close]')) {
        close();
        return;
      }
      var itemBtn = e.target.closest('[data-cmdk-index]');
      if (itemBtn) {
        var idx = Number(itemBtn.getAttribute('data-cmdk-index'));
        executeAt(idx);
      }
    });

    els.input.addEventListener('input', function () {
      state.query = els.input.value || '';
      state.activeIndex = 0;
      renderList();
    });

    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (state.filtered.length) {
          state.activeIndex = (state.activeIndex + 1) % state.filtered.length;
          syncActiveItem();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (state.filtered.length) {
          state.activeIndex = (state.activeIndex - 1 + state.filtered.length) % state.filtered.length;
          syncActiveItem();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeAt(state.activeIndex);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });
  }

  function renderList() {
    if (!els.list) return;
    var all = buildCommands();
    var q = state.query.trim();
    var scored = [];
    for (var i = 0; i < all.length; i++) {
      var cmd = all[i];
      var hay = cmd.title + ' ' + cmd.subtitle + ' ' + cmd.group + ' ' + cmd.keywords;
      var s = fuzzyScore(q, hay);
      if (s > 0) {
        scored.push({ cmd: cmd, score: s, order: i });
      }
    }
    if (q) {
      scored.sort(function (a, b) {
        return b.score - a.score || a.order - b.order;
      });
    }
    state.filtered = scored.map(function (x) {
      return x.cmd;
    });

    if (state.activeIndex >= state.filtered.length) {
      state.activeIndex = Math.max(0, state.filtered.length - 1);
    }

    if (!state.filtered.length) {
      els.list.innerHTML =
        '<div class="ca-cmdk-empty">No matching commands for “' + esc(q) + '”.</div>';
      return;
    }

    var html = '';
    var lastGroup = '';
    for (var idx = 0; idx < state.filtered.length; idx++) {
      var c = state.filtered[idx];
      if (!q && c.group !== lastGroup) {
        lastGroup = c.group;
        html += '<div class="ca-cmdk-group">' + esc(lastGroup) + '</div>';
      }
      var activeClass = idx === state.activeIndex ? ' is-active' : '';
      html +=
        '<button type="button" class="ca-cmdk-item' +
        activeClass +
        '" role="option" aria-selected="' +
        (idx === state.activeIndex ? 'true' : 'false') +
        '" data-cmdk-index="' +
        idx +
        '">' +
        '  <span class="ca-cmdk-item-main">' +
        '    <span class="ca-cmdk-item-title">' +
        esc(c.title) +
        '</span>' +
        '    <span class="ca-cmdk-item-sub">' +
        esc(c.subtitle) +
        '</span>' +
        '  </span>' +
        '  <span class="ca-cmdk-badge">' +
        esc(c.badge) +
        '</span>' +
        '</button>';
    }
    els.list.innerHTML = html;
    syncActiveItem();
  }

  function syncActiveItem() {
    if (!els.list) return;
    var items = els.list.querySelectorAll('[data-cmdk-index]');
    for (var i = 0; i < items.length; i++) {
      var isAct = i === state.activeIndex;
      items[i].classList.toggle('is-active', isAct);
      items[i].setAttribute('aria-selected', isAct ? 'true' : 'false');
      if (isAct) {
        items[i].scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function executeAt(idx) {
    var cmd = state.filtered[idx];
    if (!cmd) return;
    close();
    try {
      cmd.run();
    } catch (err) {
      console.error('[CACommandPalette]', err);
      say('Command failed.');
    }
  }

  function open() {
    ensurePaletteDOM();
    if (state.open) {
      els.input.focus();
      els.input.select();
      return;
    }
    state.lastFocus = document.activeElement;
    state.open = true;
    state.query = '';
    state.activeIndex = 0;
    els.input.value = '';
    els.backdrop.hidden = false;
    renderList();
    runDialogMotion(true);
    setTimeout(function () {
      if (state.open && els.input) els.input.focus();
    }, 0);
  }

  function close() {
    if (!state.open || !els.backdrop) return;
    state.open = false;
    runDialogMotion(false);
    els.backdrop.hidden = true;
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
      try {
        state.lastFocus.focus({ preventScroll: true });
      } catch (_) {}
    }
    state.lastFocus = null;
  }

  function toggle() {
    if (state.open) close();
    else open();
  }

  global.CACommandPalette = {
    open: open,
    close: close,
    toggle: toggle,
  };

  /* ------------------------------------------------------------------ *
   * Global Keyboard Shortcuts (Ctrl+K / Cmd+K / Escape)                *
   * ------------------------------------------------------------------ */
  global.addEventListener('keydown', function (e) {
    var isCmdK = (e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'k';
    if (isCmdK) {
      e.preventDefault();
      toggle();
      return;
    }
    if (e.key === 'Escape' && state.open) {
      e.preventDefault();
      close();
    }
  });

  /* ------------------------------------------------------------------ *
   * Bottom ASCII Telemetry Footer Bar (.ca-telemetry-bar)              *
   * ------------------------------------------------------------------ */
  function resolveMotionLabel(resolvedValue) {
    var m = global.CAMotion || {};
    var raw =
      (resolvedValue && (resolvedValue.engine || resolvedValue.mode || resolvedValue.backend || resolvedValue.driver)) ||
      (typeof resolvedValue === 'string' ? resolvedValue : '') ||
      m.engine ||
      m.mode ||
      m.backend ||
      m.driver ||
      '';
    var upper = String(raw).toUpperCase();
    if (upper.indexOf('FRAMER') !== -1 || upper === 'MOTION') return 'FRAMER';
    if (upper.indexOf('WAAPI') !== -1 || upper === 'WEB') return 'WAAPI';
    if (global.Motion || global.FramerMotion || global.framerMotion) return 'FRAMER';
    return 'WAAPI';
  }

  function setTelemetryMotionText(label) {
    var el = document.querySelector('.ca-telemetry-bar .ca-telemetry-motion');
    if (el) el.textContent = String(label || 'READY');
  }

  function watchMotionReady() {
    var motion = global.CAMotion;
    if (!motion || !motion.ready || typeof motion.ready.then !== 'function') return;
    if (global.__CA_TELEMETRY_MOTION_WATCHED__) return;
    global.__CA_TELEMETRY_MOTION_WATCHED__ = true;
    Promise.resolve(motion.ready)
      .then(function (res) {
        setTelemetryMotionText(resolveMotionLabel(res));
      })
      .catch(function () {
        setTelemetryMotionText('WAAPI');
      });
  }

  function mountTelemetryBar() {
    injectStyles();
    var footer = document.querySelector('footer');
    if (!footer) return;

    var existing = footer.querySelector('.ca-telemetry-bar');
    if (!existing) {
      var bar = document.createElement('div');
      bar.className = 'ca-telemetry-bar';
      bar.setAttribute('aria-label', 'System telemetry');
      bar.innerHTML =
        '┌── KARACHI 24.86°N 67.00°E // AI BAITHAK 2.0 // ' +
        '<button type="button" class="ca-telemetry-trigger" data-ca-open-cmdk>' +
        esc('CTRL+K COMMANDS') +
        '</button>' +
        ' // MOTION: <span class="ca-telemetry-motion">' +
        esc('READY') +
        '</span> ──┐';

      bar.addEventListener('click', function (e) {
        if (e.target.closest('[data-ca-open-cmdk]')) {
          open();
        }
      });

      footer.appendChild(bar);
    }

    watchMotionReady();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTelemetryBar);
  } else {
    mountTelemetryBar();
  }
})(window);
