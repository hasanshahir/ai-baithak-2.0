/* Architectural Hero Stage + Interactive ASCII Topographic Matrix
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  if (global.__CA_ASCII_HERO_LOADED__) return;
  global.__CA_ASCII_HERO_LOADED__ = true;

  var RAMP = ' .:-=+*#%@';
  var BASE_LAT = 24.86;
  var BASE_LON = 67.0;
  var DEFAULT_COORDS = '24.86\u00b0N 67.00\u00b0E';

  /* 7-row pixel-art monogram: "AI//B" */
  var MONOGRAM = [
    '.###..###....#...#..####.',
    '#...#..#....#...#...#...#',
    '#...#..#....#...#...#...#',
    '#####..#...#...#....####.',
    '#...#..#...#...#....#...#',
    '#...#..#..#...#.....#...#',
    '#...#.###.#...#.....####.'
  ];
  var MONO_H = MONOGRAM.length;
  var MONO_W = MONOGRAM[0].length;
  var SLASH_START = 10;
  var SLASH_END = 18;

  function injectStyles() {
    if (document.getElementById('ca-ascii-hero-styles')) return;
    var style = document.createElement('style');
    style.id = 'ca-ascii-hero-styles';
    style.textContent = [
      '.ca-hero-stage{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,0.85fr);gap:24px;align-items:stretch;margin-bottom:20px}',
      '.ca-hero-left{display:flex;flex-direction:column;justify-content:center;gap:10px;min-width:0}',
      '.ca-hero-eyebrow{display:inline-flex;align-items:center;gap:8px;font-family:var(--font-mono,"Geist Mono",ui-monospace,monospace);font-size:11px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:var(--soft)}',
      '.ca-cursor{display:inline-block;margin-left:2px;color:var(--ca-accent,#ff9100);font-weight:600;animation:cursorBlink 1s steps(2,start) infinite}',
      '.ca-hero-meta{font-family:var(--font-mono,"Geist Mono",ui-monospace,monospace);font-size:11px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--soft);padding-top:8px;margin-top:2px;border-top:1px dashed var(--line)}',
      '.ca-hero-right{display:flex;min-width:0}',
      '.ca-ascii-hero-box{width:100%;display:flex;flex-direction:column;padding:4px;border:1px solid var(--line);border-radius:6px;background-color:var(--ca-dither-base,#111111);background-image:repeating-conic-gradient(var(--ca-dither-dot,rgba(255,255,255,.22)) 0% 25%,transparent 0% 50%);background-size:4px 4px}',
      '.ca-ascii-hero-frame{display:flex;flex-direction:column;flex:1 1 auto;border:1px solid var(--line);border-radius:4px;overflow:hidden;background:var(--bg)}',
      '.ca-ascii-hero-canvas{display:block;width:100%;height:196px;flex:1 1 auto;cursor:crosshair;touch-action:none}',
      '.ca-ascii-telemetry{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-top:1px solid var(--line);background:var(--ca-card-bg,var(--card));color:var(--soft);font-family:var(--font-mono,"Geist Mono",ui-monospace,monospace);font-size:10px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;font-variant-numeric:tabular-nums}',
      '@media(max-width:860px){.ca-hero-stage{grid-template-columns:minmax(0,1fr);gap:16px}.ca-ascii-hero-canvas{height:172px}}',
      '@media(prefers-reduced-motion:reduce){.ca-cursor{animation:none}}'
    ].join('');
    document.head.appendChild(style);
  }

  function isLightTheme() {
    var root = document.documentElement;
    var caTheme = root.dataset.caTheme || root.dataset.theme;
    return caTheme === 'light';
  }

  function buildHeroDOM() {
    var header = document.querySelector('header');
    if (!header) return null;

    var existingStage = header.querySelector('.ca-hero-stage');
    if (existingStage) {
      return {
        canvas: existingStage.querySelector('.ca-ascii-hero-canvas'),
        coords: document.getElementById('ca-hero-coords')
      };
    }

    var h1 = header.querySelector('h1');
    var softP = null;
    for (var i = 0; i < header.children.length; i++) {
      var child = header.children[i];
      if (child.tagName === 'P' && child.classList.contains('soft')) {
        softP = child;
        break;
      }
    }

    var stage = document.createElement('div');
    stage.className = 'ca-hero-stage';

    var left = document.createElement('div');
    left.className = 'ca-hero-left';

    var eyebrow = document.createElement('div');
    eyebrow.className = 'ca-hero-eyebrow';
    eyebrow.innerHTML =
      '<span class="ca-status-dot"><i class="ca-ping-ring"></i></span>' +
      'KARACHI // AI BAITHAK // SESSION PLANNER 2.0';
    left.appendChild(eyebrow);

    if (h1) {
      left.appendChild(h1);
      if (!h1.querySelector('.ca-cursor')) {
        var cursor = document.createElement('span');
        cursor.className = 'ca-cursor';
        cursor.setAttribute('aria-hidden', 'true');
        cursor.textContent = '_';
        h1.appendChild(cursor);
      }
    }

    if (softP) {
      left.appendChild(softP);
    }

    var meta = document.createElement('div');
    meta.className = 'ca-hero-meta';
    meta.textContent = 'FREE \u00b7 IN-PERSON \u00b7 WATCH / BUILD / TALK \u00b7 ZERO SALES';
    left.appendChild(meta);

    var right = document.createElement('div');
    right.className = 'ca-hero-right';

    var box = document.createElement('div');
    box.className = 'ca-ascii-hero-box';

    var frame = document.createElement('div');
    frame.className = 'ca-ascii-hero-frame';

    var canvas = document.createElement('canvas');
    canvas.className = 'ca-ascii-hero-canvas';
    canvas.setAttribute('aria-label', 'Interactive ASCII topographic matrix with AI//B monogram');

    var telemetry = document.createElement('div');
    telemetry.className = 'ca-ascii-telemetry';

    var liveSpan = document.createElement('span');
    liveSpan.textContent = 'ASCII MATRIX // LIVE';

    var coordsSpan = document.createElement('span');
    coordsSpan.id = 'ca-hero-coords';
    coordsSpan.textContent = DEFAULT_COORDS;

    telemetry.appendChild(liveSpan);
    telemetry.appendChild(coordsSpan);

    frame.appendChild(canvas);
    frame.appendChild(telemetry);
    box.appendChild(frame);
    right.appendChild(box);

    stage.appendChild(left);
    stage.appendChild(right);

    var board = document.getElementById('board');
    if (board && board.parentNode === header) {
      header.insertBefore(stage, board);
    } else {
      header.insertBefore(stage, header.firstChild);
    }

    return {
      canvas: canvas,
      coords: coordsSpan
    };
  }

  function startMatrix(canvas, coordsEl) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var reducedMotionQuery = global.matchMedia
      ? global.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    var state = {
      width: 0,
      height: 0,
      dpr: 1,
      cols: 48,
      rows: 14,
      cellW: 8,
      cellH: 13,
      fontSize: 11,
      pointerActive: false,
      pointerX: 0.5,
      pointerY: 0.5,
      rippleEnergy: 0,
      rafId: 0,
      lastFrame: 0,
      simTime: 0
    };

    function measureGrid() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(200, Math.round(rect.width || canvas.clientWidth || 440));
      var h = Math.max(120, Math.round(rect.height || canvas.clientHeight || 196));
      var dpr = Math.min(global.devicePixelRatio || 1, 2);

      state.width = w;
      state.height = h;
      state.dpr = dpr;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      var fontSize = w < 360 ? 10 : 11.5;
      state.fontSize = fontSize;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '600 ' + fontSize + 'px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      var glyphW = ctx.measureText('@').width || fontSize * 0.62;
      state.cellW = Math.max(6.5, glyphW * 1.12);
      state.cellH = Math.max(11.5, fontSize * 1.24);
      state.cols = Math.max(30, Math.floor(w / state.cellW));
      state.rows = Math.max(10, Math.floor(h / state.cellH));
    }

    function updateCoords(nx, ny, active) {
      if (!coordsEl) return;
      if (!active) {
        coordsEl.textContent = DEFAULT_COORDS;
        return;
      }
      var lat = (BASE_LAT + (0.5 - ny) * 0.12).toFixed(2);
      var lon = (BASE_LON + (nx - 0.5) * 0.12).toFixed(2);
      coordsEl.textContent = lat + '\u00b0N ' + lon + '\u00b0E';
    }

    function drawFrame(t) {
      var light = isLightTheme();
      var bg = light ? '#f1eee7' : '#000000';
      var fg = light ? '#232323' : '#ffffff';
      var accent = '#ff9100';

      var w = state.width;
      var h = state.height;
      var cols = state.cols;
      var rows = state.rows;
      var cellW = state.cellW;
      var cellH = state.cellH;

      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.font = '600 ' + state.fontSize + 'px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      var offsetX = (w - cols * cellW) * 0.5 + cellW * 0.5;
      var offsetY = (h - rows * cellH) * 0.5 + cellH * 0.5;

      var monoCol0 = Math.floor((cols - MONO_W) * 0.5);
      var monoRow0 = Math.floor((rows - MONO_H) * 0.5);

      var pxCol = state.pointerX * cols;
      var pxRow = state.pointerY * rows;
      var energy = state.rippleEnergy;

      for (var r = 0; r < rows; r++) {
        var ny = r / Math.max(1, rows - 1);
        for (var c = 0; c < cols; c++) {
          var nx = c / Math.max(1, cols - 1);

          /* Layered topographic sine-wave interference */
          var w1 = Math.sin(nx * 7.5 + t * 0.9) * Math.cos(ny * 5.2 - t * 0.65);
          var w2 = Math.sin((nx * 1.4 + ny * 1.1) * 9.0 - t * 1.25);
          var w3 = Math.cos(Math.hypot(nx - 0.5, (ny - 0.5) * 0.7) * 14.0 - t * 1.35);
          var field = (w1 * 0.45 + w2 * 0.35 + w3 * 0.2) * 0.5 + 0.5;
          var contour = Math.pow(Math.abs(Math.sin(field * Math.PI * 4.5)), 2.2);

          var val = field * 0.28 + contour * 0.26;
          var isAccent = false;

          /* Centered AI//B geometric monogram */
          var mc = c - monoCol0;
          var mr = r - monoRow0;
          if (mc >= 0 && mc < MONO_W && mr >= 0 && mr < MONO_H) {
            if (MONOGRAM[mr].charAt(mc) === '#') {
              val = Math.max(val, 0.84 + 0.14 * Math.sin(t * 2.2 + c * 0.35));
              if (mc >= SLASH_START && mc < SLASH_END) {
                isAccent = true;
              }
            }
          }

          /* Live radial pointer ripple + electric orange highlight */
          if (energy > 0.01) {
            var dx = c + 0.5 - pxCol;
            var dy = (r + 0.5 - pxRow) * (cellH / cellW);
            var dist = Math.hypot(dx, dy);
            var glow = Math.exp(-dist * 0.17) * energy;
            var ripple = Math.exp(-dist * 0.11) * Math.sin(dist * 0.95 - t * 7.5) * energy;
            val += glow * 0.55 + Math.max(0, ripple) * 0.42;
            if (glow > 0.22 || ripple > 0.28) {
              isAccent = true;
            }
          }

          var idx = Math.max(0, Math.min(RAMP.length - 1, Math.floor(val * (RAMP.length - 0.01))));
          var ch = RAMP.charAt(idx);
          if (ch === ' ') continue;

          if (isAccent) {
            ctx.fillStyle = accent;
            ctx.globalAlpha = 0.96;
          } else {
            ctx.fillStyle = fg;
            ctx.globalAlpha = idx >= 7 ? 0.95 : 0.22 + (idx / RAMP.length) * 0.52;
          }

          ctx.fillText(ch, offsetX + c * cellW, offsetY + r * cellH);
        }
      }
      ctx.globalAlpha = 1;
    }

    function shouldAnimate() {
      if (document.hidden) return false;
      if (reducedMotionQuery && reducedMotionQuery.matches) return false;
      return true;
    }

    function tick(now) {
      state.rafId = 0;
      if (!shouldAnimate()) return;

      /* Target smooth ~30-60fps cadence */
      if (!state.lastFrame || now - state.lastFrame >= 24) {
        var dt = state.lastFrame ? Math.min(0.05, (now - state.lastFrame) / 1000) : 0.016;
        state.lastFrame = now;
        state.simTime += dt;

        var targetEnergy = state.pointerActive ? 1 : 0;
        state.rippleEnergy += (targetEnergy - state.rippleEnergy) * Math.min(1, dt * 7);

        drawFrame(state.simTime);
      }

      state.rafId = global.requestAnimationFrame(tick);
    }

    function syncAnimation() {
      if (shouldAnimate()) {
        if (!state.rafId) {
          state.lastFrame = 0;
          state.rafId = global.requestAnimationFrame(tick);
        }
      } else {
        if (state.rafId) {
          global.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
        drawFrame(state.simTime);
      }
    }

    function handlePointerMove(ev) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var clientX = ev.clientX;
      var clientY = ev.clientY;
      if (clientX == null && ev.touches && ev.touches[0]) {
        clientX = ev.touches[0].clientX;
        clientY = ev.touches[0].clientY;
      }
      if (clientX == null) return;
      var nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      var ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      state.pointerX = nx;
      state.pointerY = ny;
      state.pointerActive = true;
      updateCoords(nx, ny, true);
      if (!shouldAnimate()) {
        state.rippleEnergy = 1;
        drawFrame(state.simTime);
      }
    }

    function handlePointerLeave() {
      state.pointerActive = false;
      updateCoords(0.5, 0.5, false);
      if (!shouldAnimate()) {
        state.rippleEnergy = 0;
        drawFrame(state.simTime);
      }
    }

    canvas.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerdown', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('pointercancel', handlePointerLeave);

    document.addEventListener('visibilitychange', syncAnimation);
    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', syncAnimation);
    }

    if (typeof global.ResizeObserver === 'function') {
      var ro = new global.ResizeObserver(function () {
        measureGrid();
        drawFrame(state.simTime);
      });
      ro.observe(canvas);
    } else {
      global.addEventListener('resize', function () {
        measureGrid();
        drawFrame(state.simTime);
      });
    }

    if (typeof global.MutationObserver === 'function') {
      var mo = new global.MutationObserver(function () {
        drawFrame(state.simTime);
      });
      mo.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-ca-theme', 'data-theme']
      });
    }

    measureGrid();
    drawFrame(0);
    syncAnimation();
  }

  function init() {
    injectStyles();
    var els = buildHeroDOM();
    if (els && els.canvas) {
      startMatrix(els.canvas, els.coords);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
