/* Content Architecture — Repository Explorer & Live ASCII Schematic
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  if (global.__CA_BLUEPRINT_LOADED__) return;
  global.__CA_BLUEPRINT_LOADED__ = true;

  var STORAGE_KEY = 'ca-blueprint-open';
  var STYLE_ID = 'ca-blueprint-styles';
  var ROOT_ID = 'ca-blueprint';

  var TREE_NODES = [
    { tab: 'topic', prefix: '├─', file: '01_topic.md', targets: ['n-topic'] },
    { tab: 'speaker', prefix: '├─', file: '02_speaker.json', targets: ['n-speaker'] },
    { tab: 'venue', prefix: '├─', file: '03_venue.map', targets: ['n-venue'] },
    { tab: 'plan', prefix: '├─', file: '04_runsheet.ics', targets: ['n-plan'] },
    { tab: 'reach', prefix: '└─', file: '05_listing.seo', targets: ['n-seo', 'n-reach'] },
  ];

  function $(id) {
    return document.getElementById(id);
  }

  function isOpen() {
    try {
      var v = global.localStorage.getItem(STORAGE_KEY);
      return v === null ? true : v !== '0';
    } catch (_) {
      return true;
    }
  }

  function setOpen(open) {
    try {
      global.localStorage.setItem(STORAGE_KEY, open ? '1' : '0');
    } catch (_) {}
  }

  function clip(str, max) {
    var s = String(str == null ? '' : str).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    if (max <= 1) return s.slice(0, max);
    return s.slice(0, max - 1) + '…';
  }

  function pad(str, width) {
    var s = clip(str, width);
    while (s.length < width) s += ' ';
    return s;
  }

  function bar(pct, width) {
    var n = Math.max(0, Math.min(100, Number(pct) || 0));
    var filled = Math.round((n / 100) * width);
    var out = '';
    for (var i = 0; i < width; i++) out += i < filled ? '█' : '░';
    return out;
  }

  function activeTabKey() {
    for (var i = 0; i < TREE_NODES.length; i++) {
      var node = TREE_NODES[i];
      for (var j = 0; j < node.targets.length; j++) {
        var btn = $(node.targets[j]);
        if (btn && btn.getAttribute('aria-selected') === 'true') return node.tab;
      }
    }
    var h = String(global.location.hash || '').replace(/^#/, '');
    if (h) {
      for (var k = 0; k < TREE_NODES.length; k++) {
        if (TREE_NODES[k].tab === h) return h;
      }
    }
    return 'topic';
  }

  function injectStyles() {
    if ($(STYLE_ID)) return;
    var css = [
      '.ca-blueprint{margin-top:16px;border:1px solid var(--ca-border,var(--line,#2b2a27));border-radius:10px;background:var(--ca-surface,var(--card,#0e0e0e));color:var(--ink,#f5f2eb);overflow:hidden;font-family:var(--font-mono,"Geist Mono",ui-monospace,SFMono-Regular,Consolas,monospace)}',
      '.ca-blueprint-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 14px;background:var(--ca-surface-2,rgba(255,255,255,.04));border-bottom:1px solid var(--ca-border,var(--line,#2b2a27));font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}',
      '.ca-blueprint.is-collapsed .ca-blueprint-head{border-bottom:0}',
      '.ca-bp-title{display:inline-flex;align-items:center;gap:8px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ca-bp-dot{width:7px;height:7px;border-radius:50%;background:#ff9100;flex:none;box-shadow:0 0 8px rgba(255,145,0,.55)}',
      '.ca-bp-toggle{min-height:26px;padding:3px 9px;border:1px solid var(--ca-border,var(--line,#2b2a27));border-radius:6px;background:transparent;color:var(--ink,#f5f2eb);font:700 11px/1 var(--font-mono,"Geist Mono",ui-monospace,monospace);letter-spacing:.06em;cursor:pointer;flex:none}',
      '.ca-bp-toggle:hover,.ca-bp-toggle:focus-visible{border-color:#ff9100;color:#ff9100}',
      '.ca-bp-body{display:grid;grid-template-columns:236px minmax(0,1fr);align-items:stretch}',
      '.ca-blueprint.is-collapsed .ca-bp-body{display:none}',
      '.ca-bp-tree{padding:12px 10px;border-right:1px solid var(--ca-border,var(--line,#2b2a27));background:var(--ca-surface,var(--card,#0e0e0e));display:flex;flex-direction:column;gap:2px;font-family:var(--font-mono,"Geist Mono",ui-monospace,monospace);font-size:12px;line-height:1.4;text-transform:uppercase;letter-spacing:.04em}',
      '.ca-bp-root{padding:2px 8px 6px;font-weight:700;color:var(--soft,#a39d92);font-size:11px;letter-spacing:.07em}',
      '.ca-bp-node{display:flex;align-items:center;gap:6px;width:100%;min-height:30px;padding:4px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--ink,#f5f2eb);font:inherit;text-align:left;text-transform:uppercase;letter-spacing:.04em;cursor:pointer;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease,color .14s ease}',
      '.ca-bp-node:hover,.ca-bp-node:focus-visible{background:var(--ca-surface-2,rgba(255,255,255,.05));border-color:var(--ca-border,var(--line,#2b2a27))}',
      '.ca-bp-node.is-active{color:#ff9100;border-color:rgba(255,145,0,.42);background:rgba(255,145,0,.09);font-weight:700}',
      '.ca-bp-cur{display:inline-block;width:10px;color:#ff9100;font-weight:700;flex:none}',
      '.ca-bp-branch{color:var(--soft,#a39d92);flex:none}',
      '.ca-bp-node.is-active .ca-bp-branch{color:#ff9100}',
      '.ca-bp-file{overflow:hidden;text-overflow:ellipsis}',
      '.ca-bp-diagram{padding:12px 14px;background:var(--ca-bg,var(--bg,#000));overflow-x:auto;display:flex;align-items:center}',
      '.ca-bp-pre{margin:0;font-family:var(--font-mono,"Geist Mono",ui-monospace,SFMono-Regular,Consolas,monospace);font-size:11.5px;line-height:1.42;letter-spacing:0;color:var(--ink,#f5f2eb);white-space:pre;tab-size:2}',
      ':root[data-ca-theme="light"] .ca-bp-diagram{background:#f7f5ef}',
      ':root[data-ca-theme="light"] .ca-bp-node.is-active{color:#c96500;border-color:rgba(255,145,0,.55);background:rgba(255,145,0,.12)}',
      ':root[data-ca-theme="light"] .ca-bp-node.is-active .ca-bp-branch,:root[data-ca-theme="light"] .ca-bp-cur{color:#c96500}',
      '@media(max-width:820px){.ca-bp-body{grid-template-columns:minmax(0,1fr)}.ca-bp-tree{border-right:0;border-bottom:1px solid var(--ca-border,var(--line,#2b2a27))}}',
    ].join('\n');
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = css;
    document.head.appendChild(st);
  }

  function buildAscii() {
    var L = global.Planner;
    if (!L || typeof L.P !== 'function' || typeof L.topic !== 'function') {
      return [
        '┌─ SESSION_10 // INITIALIZING ──────────────────────────────────┐',
        '│ Waiting for Planner runtime state...                          │',
        '└───────────────────────────────────────────────────────────────┘',
      ].join('\n');
    }

    var p = L.P() || {};
    var t = L.topic() || { t: 'Untitled topic', s: 0, split: [20, 55, 25] };
    var score = typeof t.s === 'number' ? t.s : 0;
    var scoreTxt = String(score).padStart(3, ' ') + '/100';

    var spMap = typeof L.speakers === 'function' ? L.speakers() || {} : {};
    var sp = p.speaker ? spMap[p.speaker] : null;
    var spName = sp && sp.name ? sp.name : 'Unassigned';
    var spVerdict = 'Open slot';
    if (sp && typeof L.verdict === 'function') {
      var vRes = L.verdict(sp, t);
      spVerdict = Array.isArray(vRes) && vRes[0] ? vRes[0] : 'Checking';
    }

    var venues = typeof L.allV === 'function' ? L.allV() || [] : [];
    var venue = null;
    for (var i = 0; i < venues.length; i++) {
      if (venues[i].id === p.venue) {
        venue = venues[i];
        break;
      }
    }
    var statusList = Array.isArray(L.STATUS) ? L.STATUS : ['Not asked', 'Asked', 'Offered', 'Declined'];
    var roomName = venue && venue.n ? venue.n : 'No room picked';
    var roomStatus = venue ? statusList[venue.st || 0] || 'Not asked' : 'For ' + (p.seats || 40) + ' ppl';

    var dateLabel = 'TBD';
    if (p.date) {
      dateLabel = typeof L.fmt === 'function' ? L.fmt(p.date) : p.date;
    }
    var timeLabel = '--:--';
    if (p.time) {
      timeLabel = typeof L.clock === 'function' ? L.clock(p.time, 0) : p.time;
    }
    var seatsLabel = (p.seats || 40) + ' ppl';

    var split = Array.isArray(t.split) && t.split.length === 3 ? t.split : [20, 55, 25];
    var wPct = Number(split[0]) || 0;
    var bPct = Number(split[1]) || 0;
    var dPct = Number(split[2]) || 0;

    var W = 72; // inner width between │ and │ (total line width = 74)
    var hLine = function (n) {
      var s = '';
      for (var k = 0; k < n; k++) s += '─';
      return s;
    };

    var topicLine = 'TOPIC   : ' + pad(t.t, 50) + ' [' + scoreTxt + ']';
    var spLine = 'SPEAKER : ' + pad(spName, 28) + ' │ VERDICT : ' + pad(spVerdict, 19);
    var roomLine = 'ROOM    : ' + pad(roomName, 28) + ' │ STATUS  : ' + pad(roomStatus, 19);
    var whenLine = 'SCHEDULE: ' + pad(dateLabel + ' @ ' + timeLabel + ' (' + seatsLabel + ')', W - 12);
    var pipeStr =
      'WATCH ' +
      String(wPct).padStart(2, '0') +
      '% ' +
      bar(wPct, 6) +
      '  BUILD ' +
      String(bPct).padStart(2, '0') +
      '% ' +
      bar(bPct, 10) +
      '  TALK ' +
      String(dPct).padStart(2, '0') +
      '% ' +
      bar(dPct, 6);
    var pipeLine = 'PIPELINE: ' + pad(pipeStr, W - 12);
    var flowLine = 'FLOW    : [TOPIC] ──► [SPEAKER] ──► [ROOM] ──► [RUN SHEET]';

    return [
      '┌─ SESSION_10 // LIVE SCHEMATIC ' + hLine(W - 31) + '┐',
      '│ ' + pad(topicLine, W - 2) + ' │',
      '├─' + hLine(39) + '┬' + hLine(W - 41) + '┤',
      '│ ' + pad(spLine, W - 2) + ' │',
      '│ ' + pad(roomLine, W - 2) + ' │',
      '├─' + hLine(39) + '┴' + hLine(W - 41) + '┤',
      '│ ' + pad(whenLine, W - 2) + ' │',
      '│ ' + pad(pipeLine, W - 2) + ' │',
      '├' + hLine(W) + '┤',
      '│ ' + pad(flowLine, W - 2) + ' │',
      '└' + hLine(W) + '┘',
    ].join('\n');
  }

  function jumpTo(targets) {
    var btn = null;
    for (var i = 0; i < targets.length; i++) {
      btn = $(targets[i]);
      if (btn) break;
    }
    if (btn) {
      btn.click();
      var mainEl = $('main') || btn;
      if (typeof mainEl.scrollIntoView === 'function') {
        mainEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    var fallback = targets[0] === 'n-seo' ? 'reach' : targets[0].replace(/^n-/, '');
    if (fallback) global.location.hash = '#' + fallback;
  }

  function mount() {
    var board = $('board');
    if (!board || $(ROOT_ID)) return null;

    injectStyles();

    var wrap = document.createElement('section');
    wrap.id = ROOT_ID;
    wrap.className = 'ca-blueprint' + (isOpen() ? '' : ' is-collapsed');
    wrap.setAttribute('aria-label', 'Session architecture ASCII blueprint');

    var head = document.createElement('div');
    head.className = 'ca-blueprint-head';

    var title = document.createElement('div');
    title.className = 'ca-bp-title';
    var dot = document.createElement('i');
    dot.className = 'ca-bp-dot';
    dot.setAttribute('aria-hidden', 'true');
    var label = document.createElement('span');
    label.textContent = 'SESSION_10 // ASCII ARCHITECTURE';
    title.appendChild(dot);
    title.appendChild(label);

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ca-bp-toggle';
    toggle.setAttribute('aria-expanded', isOpen() ? 'true' : 'false');
    toggle.textContent = isOpen() ? '[COLLAPSE]' : '[EXPAND]';

    head.appendChild(title);
    head.appendChild(toggle);

    var body = document.createElement('div');
    body.className = 'ca-bp-body';

    var tree = document.createElement('nav');
    tree.className = 'ca-bp-tree';
    tree.setAttribute('aria-label', 'Session repository explorer');

    var rootLabel = document.createElement('div');
    rootLabel.className = 'ca-bp-root';
    rootLabel.textContent = 'session-10/';
    tree.appendChild(rootLabel);

    var nodeButtons = {};
    for (var i = 0; i < TREE_NODES.length; i++) {
      (function (node) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ca-bp-node';
        btn.setAttribute('data-bp-tab', node.tab);

        var cur = document.createElement('span');
        cur.className = 'ca-bp-cur';
        cur.setAttribute('aria-hidden', 'true');
        cur.textContent = ' ';

        var br = document.createElement('span');
        br.className = 'ca-bp-branch';
        br.setAttribute('aria-hidden', 'true');
        br.textContent = node.prefix;

        var fn = document.createElement('span');
        fn.className = 'ca-bp-file';
        fn.textContent = node.file;

        btn.appendChild(cur);
        btn.appendChild(br);
        btn.appendChild(fn);

        btn.addEventListener('click', function () {
          jumpTo(node.targets);
          update();
        });

        tree.appendChild(btn);
        nodeButtons[node.tab] = { btn: btn, cur: cur };
      })(TREE_NODES[i]);
    }

    var diagram = document.createElement('div');
    diagram.className = 'ca-bp-diagram';

    var pre = document.createElement('pre');
    pre.className = 'ca-bp-pre';
    pre.setAttribute('aria-live', 'polite');
    diagram.appendChild(pre);

    body.appendChild(tree);
    body.appendChild(diagram);
    wrap.appendChild(head);
    wrap.appendChild(body);

    board.insertAdjacentElement('afterend', wrap);

    toggle.addEventListener('click', function () {
      var next = wrap.classList.contains('is-collapsed');
      setOpen(next);
      wrap.classList.toggle('is-collapsed', !next);
      toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
      toggle.textContent = next ? '[COLLAPSE]' : '[EXPAND]';
    });

    return { wrap: wrap, pre: pre, nodeButtons: nodeButtons };
  }

  var refs = null;

  function update() {
    if (!refs) refs = mount();
    if (!refs) return;

    var active = activeTabKey();
    for (var i = 0; i < TREE_NODES.length; i++) {
      var tab = TREE_NODES[i].tab;
      var entry = refs.nodeButtons[tab];
      if (!entry) continue;
      var on = tab === active;
      entry.btn.classList.toggle('is-active', on);
      entry.btn.setAttribute('aria-current', on ? 'page' : 'false');
      entry.cur.textContent = on ? '▸' : ' ';
    }

    refs.pre.textContent = buildAscii();
  }

  function init() {
    refs = mount();
    if (global.Planner && Array.isArray(global.Planner.views)) {
      global.Planner.views.push(update);
    }
    global.addEventListener('hashchange', update);
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
