/* Interactive Architectural Page Minimap (ContentArchitecture style)
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  if (global.__CA_MINIMAP_LOADED__) return;
  global.__CA_MINIMAP_LOADED__ = true;

  var doc = global.document;
  if (!doc) return;

  var STYLES_ID = 'ca-minimap-styles';

  function injectStyles() {
    if (doc.getElementById(STYLES_ID)) return;
    var css = [
      '.ca-minimap{',
      '  position:fixed;right:14px;top:92px;z-index:840;width:96px;',
      '  padding:7px;border-radius:10px;',
      '  border:1px solid var(--ca-border,var(--line,rgba(255,255,255,.14)));',
      '  background:var(--ca-surface,var(--card,#141414));',
      '  color:var(--ink,#f5f2eb);',
      '  box-shadow:0 10px 26px rgba(0,0,0,.28);',
      '  backdrop-filter:blur(8px);',
      '  font-family:var(--font-mono,ui-monospace,SFMono-Regular,Consolas,monospace);',
      '  user-select:none;',
      '}',
      ':root[data-ca-theme="light"] .ca-minimap{',
      '  box-shadow:0 8px 22px rgba(13,13,13,.12);',
      '}',
      '.ca-minimap-head{',
      '  display:flex;align-items:center;justify-content:space-between;gap:4px;',
      '  margin-bottom:6px;padding:0 2px;',
      '  font-size:10px;font-weight:700;letter-spacing:.08em;line-height:1;text-transform:uppercase;',
      '}',
      '.ca-minimap-head span:first-child{opacity:.68;}',
      '#ca-minimap-pct{color:#ff9100;font-variant-numeric:tabular-nums;}',
      '.ca-minimap-track{',
      '  position:relative;width:100%;height:220px;overflow:hidden;border-radius:6px;',
      '  border:1px solid var(--ca-hairline,var(--thin,rgba(255,255,255,.12)));',
      '  background:linear-gradient(to bottom,rgba(255,255,255,.02),rgba(255,255,255,.04));',
      '  cursor:ns-resize;touch-action:none;',
      '}',
      ':root[data-ca-theme="light"] .ca-minimap-track{',
      '  background:linear-gradient(to bottom,rgba(13,13,13,.02),rgba(13,13,13,.05));',
      '}',
      '.ca-minimap-canvas{display:block;width:100%;height:100%;pointer-events:none;}',
      '.ca-minimap-scan{',
      '  position:absolute;top:0;bottom:0;left:0;width:30%;pointer-events:none;',
      '  background:linear-gradient(90deg,transparent,rgba(255,145,0,.24),transparent);',
      '  animation:minimapScan 3.2s linear infinite;',
      '}',
      '.ca-minimap-viewport{',
      '  position:absolute;left:2px;right:2px;top:0;height:24px;pointer-events:none;',
      '  border:1.5px solid #ff9100;border-radius:3px;',
      '  background:rgba(255,145,0,.14);',
      '  box-shadow:0 0 0 1px rgba(255,145,0,.16),inset 0 0 8px rgba(255,145,0,.12);',
      '}',
      '@media (max-width:1180px){.ca-minimap{display:none;}}',
      '@media (prefers-reduced-motion:reduce){.ca-minimap-scan{animation:none;display:none;}}',
    ].join('\n');

    var style = doc.createElement('style');
    style.id = STYLES_ID;
    style.textContent = css;
    (doc.head || doc.documentElement).appendChild(style);
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function isLightTheme() {
    var root = doc.documentElement;
    return root && root.dataset && root.dataset.caTheme === 'light';
  }

  function getDocMetrics() {
    var root = doc.documentElement;
    var body = doc.body;
    var scrollHeight = Math.max(
      root ? root.scrollHeight : 0,
      body ? body.scrollHeight : 0,
      global.innerHeight || 1
    );
    var clientWidth = Math.max(
      root ? root.clientWidth : 0,
      global.innerWidth || 1
    );
    var viewHeight = Math.max(global.innerHeight || 1, 1);
    var scrollY = global.scrollY != null ? global.scrollY : root ? root.scrollTop : 0;
    return {
      docHeight: scrollHeight,
      docWidth: clientWidth,
      viewHeight: viewHeight,
      scrollY: Math.max(0, scrollY),
    };
  }

  function isVisibleElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden) return false;
    if (el.closest && el.closest('[hidden]')) return false;
    var rect = el.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  }

  function findTopScoringItem() {
    var items = doc.querySelectorAll('[role="tabpanel"]:not([hidden]) .item');
    var bestEl = null;
    var bestScore = -Infinity;
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      if (!isVisibleElement(el)) continue;
      var numEl = el.querySelector('.num');
      if (numEl) {
        var val = parseFloat(numEl.textContent);
        if (!isNaN(val) && val > bestScore) {
          bestScore = val;
          bestEl = el;
        }
      } else if (!bestEl && el.querySelector('.tag.on, .main')) {
        bestEl = el;
      }
    }
    if (!bestEl) {
      for (var j = 0; j < items.length; j++) {
        if (isVisibleElement(items[j])) {
          bestEl = items[j];
          break;
        }
      }
    }
    return bestEl;
  }

  function init() {
    if (!doc.body) return;
    if (doc.querySelector('.ca-minimap')) return;

    injectStyles();

    var aside = doc.createElement('aside');
    aside.className = 'ca-minimap';
    aside.setAttribute('aria-label', 'Page minimap');

    var head = doc.createElement('div');
    head.className = 'ca-minimap-head';
    var mapLabel = doc.createElement('span');
    mapLabel.textContent = 'MAP';
    var pctEl = doc.createElement('span');
    pctEl.id = 'ca-minimap-pct';
    pctEl.textContent = '00%';
    head.appendChild(mapLabel);
    head.appendChild(pctEl);

    var track = doc.createElement('div');
    track.className = 'ca-minimap-track';

    var canvas = doc.createElement('canvas');
    canvas.className = 'ca-minimap-canvas';

    var scan = doc.createElement('div');
    scan.className = 'ca-minimap-scan';
    scan.setAttribute('aria-hidden', 'true');

    var viewportBox = doc.createElement('div');
    viewportBox.className = 'ca-minimap-viewport';
    viewportBox.setAttribute('aria-hidden', 'true');

    track.appendChild(canvas);
    track.appendChild(scan);
    track.appendChild(viewportBox);
    aside.appendChild(head);
    aside.appendChild(track);
    doc.body.appendChild(aside);

    var scrollRaf = 0;
    var drawRaf = 0;
    var dragging = false;
    var activePointerId = null;

    function updateViewport() {
      scrollRaf = 0;
      var m = getDocMetrics();
      var trackH = track.clientHeight || 220;
      var maxScroll = Math.max(0, m.docHeight - m.viewHeight);
      var ratio = maxScroll > 0 ? clamp(m.scrollY / maxScroll, 0, 1) : 0;
      var pct = Math.round(ratio * 100);
      pctEl.textContent = (pct < 10 ? '0' : '') + pct + '%';

      var boxH = clamp((m.viewHeight / m.docHeight) * trackH, 14, trackH);
      var maxTop = Math.max(0, trackH - boxH);
      var boxTop = ratio * maxTop;

      viewportBox.style.height = boxH.toFixed(1) + 'px';
      viewportBox.style.transform = 'translateY(' + boxTop.toFixed(1) + 'px)';
    }

    function scheduleViewport() {
      if (scrollRaf) return;
      scrollRaf = global.requestAnimationFrame(updateViewport);
    }

    function drawWireframe() {
      drawRaf = 0;
      var w = track.clientWidth || 80;
      var h = track.clientHeight || 220;
      var dpr = Math.min(global.devicePixelRatio || 1, 2);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      var ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var m = getDocMetrics();
      var light = isLightTheme();
      var strokeMono = light ? 'rgba(13, 13, 13, 0.28)' : 'rgba(255, 255, 255, 0.26)';
      var fillMono = light ? 'rgba(13, 13, 13, 0.05)' : 'rgba(255, 255, 255, 0.05)';
      var accent = '#ff9100';
      var accentFill = 'rgba(255, 145, 0, 0.18)';

      var padX = 4;
      var innerW = Math.max(8, w - padX * 2);
      var scaleY = h / m.docHeight;
      var topItem = findTopScoringItem();

      function drawRect(rect, highlight) {
        var x = padX + clamp(rect.left / m.docWidth, 0, 0.9) * innerW;
        var rw = clamp((rect.width / m.docWidth) * innerW, 6, innerW - (x - padX));
        var ry = (rect.top + m.scrollY) * scaleY;
        var rh = Math.max(2.5, rect.height * scaleY);

        ctx.fillStyle = highlight ? accentFill : fillMono;
        ctx.strokeStyle = highlight ? accent : strokeMono;
        ctx.lineWidth = highlight ? 1.25 : 0.85;
        ctx.fillRect(x, ry, rw, rh);
        ctx.strokeRect(x + 0.5, ry + 0.5, Math.max(1, rw - 1), Math.max(1, rh - 1));
      }

      var selectors = [
        'header',
        '.board',
        '.ca-blueprint',
        '[role="tabpanel"]:not([hidden]) .item',
        '.run',
        'footer',
      ];
      var nodes = doc.querySelectorAll(selectors.join(','));
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (!isVisibleElement(el)) continue;
        var isHighlight = el === topItem || el.getAttribute('aria-selected') === 'true';
        drawRect(el.getBoundingClientRect(), isHighlight);
      }

      var activeTab = doc.querySelector('.board [aria-selected="true"], [role="tab"][aria-selected="true"]');
      if (activeTab && isVisibleElement(activeTab)) {
        drawRect(activeTab.getBoundingClientRect(), true);
      }

      updateViewport();
    }

    function scheduleDraw() {
      if (drawRaf) return;
      drawRaf = global.requestAnimationFrame(drawWireframe);
    }

    function scrubTo(clientY, behavior) {
      var rect = track.getBoundingClientRect();
      if (!rect.height) return;
      var m = getDocMetrics();
      var maxScroll = Math.max(0, m.docHeight - m.viewHeight);
      var trackH = rect.height;
      var boxH = clamp((m.viewHeight / m.docHeight) * trackH, 14, trackH);
      var usable = Math.max(1, trackH - boxH);
      var pos = clamp(clientY - rect.top - boxH * 0.5, 0, usable);
      var ratio = pos / usable;
      global.scrollTo({
        top: ratio * maxScroll,
        behavior: behavior || 'auto',
      });
    }

    track.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      activePointerId = e.pointerId;
      try {
        track.setPointerCapture(e.pointerId);
      } catch (_) {}
      scrubTo(e.clientY, 'smooth');
    });

    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      scrubTo(e.clientY, 'auto');
    });

    function stopDrag(e) {
      if (!dragging) return;
      dragging = false;
      if (activePointerId !== null) {
        try {
          track.releasePointerCapture(activePointerId);
        } catch (_) {}
        activePointerId = null;
      }
      if (e && e.type === 'pointerup') scheduleViewport();
    }

    track.addEventListener('pointerup', stopDrag);
    track.addEventListener('pointercancel', stopDrag);

    global.addEventListener('scroll', scheduleViewport, { passive: true });
    global.addEventListener('resize', scheduleDraw, { passive: true });
    global.addEventListener('hashchange', scheduleDraw);

    doc.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('[role="tab"], [data-go], summary')) {
        global.setTimeout(scheduleDraw, 20);
      }
    });

    if (typeof global.MutationObserver === 'function' && doc.documentElement) {
      var themeObserver = new global.MutationObserver(function () {
        scheduleDraw();
      });
      themeObserver.observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ['data-ca-theme', 'data-theme'],
      });
    }

    function hookPlannerViews() {
      var views = global.Planner && global.Planner.views;
      if (Array.isArray(views) && views.indexOf(scheduleDraw) === -1) {
        views.push(scheduleDraw);
      }
    }

    hookPlannerViews();
    if (!global.Planner || !Array.isArray(global.Planner.views)) {
      global.addEventListener('load', function () {
        hookPlannerViews();
        scheduleDraw();
      });
    }

    drawWireframe();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
