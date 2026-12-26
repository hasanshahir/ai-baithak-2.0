/* ContentArchitecture ASCII Curtain Transition
   Faithful <canvas data-ascii-curtain="idle"> 2-phase diagonal glyph dissolve.
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  if (global.__CA_ASCII_CURTAIN_LOADED__) return;
  global.__CA_ASCII_CURTAIN_LOADED__ = true;

  var STORAGE_KEY = 'ca-ascii-fx';
  var GLYPHS = '01ABCDEF#$%&*+=-:./\\|[]';
  var ALPHA_LEVELS = 12;
  var COVER_MS = 140;
  var REVEAL_MS = 220;
  var CELL_W = 14;
  var CELL_H = 20;
  var FONT_STACK = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  var canvas = null;
  var ctx = null;
  var rafId = 0;
  var runToken = 0;
  var pendingMidpoint = null;

  var grid = {
    cols: 0,
    rows: 0,
    width: 0,
    height: 0,
    dpr: 1,
    seeds: null,
    flickers: null,
    coverOffsets: null,
    revealOffsets: null
  };

  var atlases = {
    dpr: 0,
    dark: null,
    light: null,
    accent: null
  };

  function isLightTheme() {
    try {
      return document.documentElement.dataset.caTheme === 'light';
    } catch (_) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return Boolean(
        global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch (_) {
      return false;
    }
  }

  function isEnabled() {
    try {
      var val = global.localStorage.getItem(STORAGE_KEY);
      if (val === null || val === undefined || val === '') return true;
      return val !== '0' && val !== 'false';
    } catch (_) {
      return true;
    }
  }

  function setEnabled(flag) {
    var next = Boolean(flag);
    try {
      global.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch (_) {}
    if (!next) {
      cancelAnimation(true);
    }
    return next;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function hash2D(x, y) {
    var h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return canvas;
    var existing = document.querySelector('canvas[data-ascii-curtain]');
    if (existing) {
      canvas = existing;
    } else {
      if (!document.body) return null;
      canvas = document.createElement('canvas');
      canvas.setAttribute('data-ascii-curtain', 'idle');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText =
        'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9990;';
      document.body.appendChild(canvas);
    }
    ctx = canvas.getContext('2d', { alpha: true });
    return canvas;
  }

  function buildAtlas(color, dpr) {
    var off = document.createElement('canvas');
    var cw = Math.round(CELL_W * dpr);
    var ch = Math.round(CELL_H * dpr);
    off.width = cw * GLYPHS.length;
    off.height = ch * ALPHA_LEVELS;
    var octx = off.getContext('2d');
    if (!octx) return off;

    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.font = '500 ' + Math.round(13 * dpr) + 'px ' + FONT_STACK;
    octx.fillStyle = color;

    for (var lvl = 0; lvl < ALPHA_LEVELS; lvl++) {
      var alpha = (lvl + 1) / ALPHA_LEVELS;
      octx.globalAlpha = alpha;
      var cy = lvl * ch + ch * 0.52;
      for (var gi = 0; gi < GLYPHS.length; gi++) {
        var cx = gi * cw + cw * 0.5;
        octx.fillText(GLYPHS.charAt(gi), cx, cy);
      }
    }
    octx.globalAlpha = 1;
    return off;
  }

  function ensureAtlases(dpr) {
    if (atlases.dpr === dpr && atlases.dark && atlases.light && atlases.accent) {
      return;
    }
    atlases.dpr = dpr;
    atlases.dark = buildAtlas('#ffffff', dpr);
    atlases.light = buildAtlas('#232323', dpr);
    atlases.accent = buildAtlas('#ff9100', dpr);
  }

  function syncGrid() {
    var el = ensureCanvas();
    if (!el) return false;

    var w = Math.max(1, global.innerWidth || document.documentElement.clientWidth || 1024);
    var h = Math.max(1, global.innerHeight || document.documentElement.clientHeight || 768);
    var dpr = Math.min(2, global.devicePixelRatio || 1);

    var cols = Math.ceil(w / CELL_W);
    var rows = Math.ceil(h / CELL_H);
    var pxW = Math.round(w * dpr);
    var pxH = Math.round(h * dpr);

    if (el.width !== pxW || el.height !== pxH) {
      el.width = pxW;
      el.height = pxH;
    }

    ensureAtlases(dpr);

    if (grid.cols === cols && grid.rows === rows && grid.dpr === dpr) {
      grid.width = w;
      grid.height = h;
      return true;
    }

    var total = cols * rows;
    var seeds = new Float32Array(total);
    var flickers = new Uint16Array(total);
    var coverOffsets = new Float32Array(total);
    var revealOffsets = new Float32Array(total);

    var denom = Math.max(1, (cols - 1) + (rows - 1));
    var idx = 0;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var s1 = hash2D(c, r);
        var s2 = hash2D(c + 97, r + 193);
        var diag = (c + r) / denom; // 0 top-left -> 1 bottom-right
        var jitter = (s1 - 0.5) * 0.16;
        var coverOff = clamp(diag * 0.84 + 0.08 + jitter, 0, 1);
        var revealOff = clamp((1 - diag) * 0.84 + 0.08 - jitter, 0, 1);

        seeds[idx] = s1;
        flickers[idx] = 24 + Math.floor(s2 * 44); // 24..67 ms flicker interval
        coverOffsets[idx] = coverOff;
        revealOffsets[idx] = revealOff;
        idx++;
      }
    }

    grid.cols = cols;
    grid.rows = rows;
    grid.width = w;
    grid.height = h;
    grid.dpr = dpr;
    grid.seeds = seeds;
    grid.flickers = flickers;
    grid.coverOffsets = coverOffsets;
    grid.revealOffsets = revealOffsets;
    return true;
  }

  function clearCanvas() {
    if (!canvas || !ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.opacity = '';
    canvas.dataset.asciiCurtain = 'idle';
  }

  function invokeSafe(fn) {
    if (typeof fn !== 'function') return;
    try {
      fn();
    } catch (_) {}
  }

  function cancelAnimation(flushPending) {
    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    runToken++;
    if (flushPending && pendingMidpoint) {
      var cb = pendingMidpoint;
      pendingMidpoint = null;
      invokeSafe(cb);
    } else {
      pendingMidpoint = null;
    }
    clearCanvas();
  }

  function drawReducedFrame(phase, progress) {
    if (!ctx || !canvas) return;
    var bg = isLightTheme() ? '#f1eee7' : '#000000';
    var alpha = phase === 'cover' ? progress : 1 - progress;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (alpha <= 0.001) return;

    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }

  function drawAsciiFrame(phase, progress, now) {
    if (!ctx || !canvas) return;

    var light = isLightTheme();
    var bg = light ? '#f1eee7' : '#000000';
    var baseAtlas = light ? atlases.light : atlases.dark;
    var accentAtlas = atlases.accent;

    var dpr = grid.dpr;
    var cw = Math.round(CELL_W * dpr);
    var ch = Math.round(CELL_H * dpr);
    var cols = grid.cols;
    var rows = grid.rows;
    var seeds = grid.seeds;
    var flickers = grid.flickers;
    var offsets = phase === 'cover' ? grid.coverOffsets : grid.revealOffsets;

    var band = 0.34;
    var glyphCount = GLYPHS.length;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var idx = 0;
    for (var r = 0; r < rows; r++) {
      var dy = r * ch;
      for (var c = 0; c < cols; c++) {
        var off = offsets[idx];
        var local = (progress * (1 + band) - off) / band;
        var dx = c * cw;

        if (phase === 'cover') {
          if (local > 0) {
            if (local >= 1) {
              ctx.fillStyle = bg;
              ctx.fillRect(dx, dy, cw, ch);
              // Subtle settled matrix texture on covered curtain
              if (seeds[idx] > 0.72) {
                var settledGlyph = Math.floor(seeds[idx] * glyphCount) % glyphCount;
                ctx.drawImage(baseAtlas, settledGlyph * cw, 2 * ch, cw, ch, dx, dy, cw, ch);
              }
            } else {
              // Active wave edge
              var covAlpha = clamp(local * 1.15, 0, 1);
              ctx.globalAlpha = covAlpha;
              ctx.fillStyle = bg;
              ctx.fillRect(dx, dy, cw, ch);
              ctx.globalAlpha = 1;

              var stepC = Math.floor(now / flickers[idx]);
              var gIdxC = Math.floor(hash2D(c + stepC, r + stepC * 3) * glyphCount) % glyphCount;
              var lvlC = clamp(Math.floor((1 - Math.abs(local - 0.5) * 1.3) * (ALPHA_LEVELS - 1)), 2, ALPHA_LEVELS - 1);
              var useAccentC = local < 0.62 && seeds[idx] > 0.18;
              ctx.drawImage(
                useAccentC ? accentAtlas : baseAtlas,
                gIdxC * cw,
                lvlC * ch,
                cw,
                ch,
                dx,
                dy,
                cw,
                ch
              );
            }
          }
        } else {
          // Reveal phase
          if (local < 1) {
            if (local <= 0) {
              ctx.fillStyle = bg;
              ctx.fillRect(dx, dy, cw, ch);
              if (seeds[idx] > 0.72) {
                var holdGlyph = Math.floor(seeds[idx] * glyphCount) % glyphCount;
                ctx.drawImage(baseAtlas, holdGlyph * cw, 2 * ch, cw, ch, dx, dy, cw, ch);
              }
            } else {
              var revAlpha = clamp(1 - local, 0, 1);
              ctx.globalAlpha = revAlpha;
              ctx.fillStyle = bg;
              ctx.fillRect(dx, dy, cw, ch);
              ctx.globalAlpha = 1;

              var stepR = Math.floor(now / flickers[idx]);
              var gIdxR = Math.floor(hash2D(c + stepR * 5, r + stepR) * glyphCount) % glyphCount;
              var lvlR = clamp(Math.floor(revAlpha * (ALPHA_LEVELS - 1)), 1, ALPHA_LEVELS - 1);
              var useAccentR = local > 0.25 && local < 0.78 && seeds[idx] > 0.22;
              ctx.drawImage(
                useAccentR ? accentAtlas : baseAtlas,
                gIdxR * cw,
                lvlR * ch,
                cw,
                ch,
                dx,
                dy,
                cw,
                ch
              );
            }
          }
        }
        idx++;
      }
    }
  }

  function pulse(onMidpoint) {
    if (!isEnabled()) {
      invokeSafe(onMidpoint);
      return;
    }

    if (!syncGrid()) {
      invokeSafe(onMidpoint);
      return;
    }

    // Flush any prior pending midpoint before starting a new pulse
    cancelAnimation(true);

    var myToken = ++runToken;
    var reduced = prefersReducedMotion();
    var phase = 'cover';
    var start = (global.performance && global.performance.now()) || Date.now();
    pendingMidpoint = typeof onMidpoint === 'function' ? onMidpoint : null;

    canvas.dataset.asciiCurtain = 'cover';

    function tick(now) {
      if (myToken !== runToken) return;
      var t = now || ((global.performance && global.performance.now()) || Date.now());

      if (phase === 'cover') {
        var pCover = clamp((t - start) / COVER_MS, 0, 1);
        if (reduced) {
          drawReducedFrame('cover', pCover);
        } else {
          drawAsciiFrame('cover', pCover, t);
        }

        if (pCover >= 1) {
          var cb = pendingMidpoint;
          pendingMidpoint = null;
          invokeSafe(cb);

          if (myToken !== runToken) return;
          phase = 'reveal';
          start = t;
          canvas.dataset.asciiCurtain = 'reveal';
        }
      } else {
        var pReveal = clamp((t - start) / REVEAL_MS, 0, 1);
        if (reduced) {
          drawReducedFrame('reveal', pReveal);
        } else {
          drawAsciiFrame('reveal', pReveal, t);
        }

        if (pReveal >= 1) {
          rafId = 0;
          clearCanvas();
          return;
        }
      }

      rafId = global.requestAnimationFrame(tick);
    }

    rafId = global.requestAnimationFrame(tick);
  }

  function handleNavOrThemeClick(e) {
    try {
      var target = e && e.target && e.target.closest
        ? e.target.closest('[data-go], [data-ca-theme-toggle]')
        : null;
      if (!target) return;
      // Non-blocking: let native/app click handlers execute immediately while curtain pulses
      pulse();
    } catch (_) {}
  }

  function init() {
    ensureCanvas();
    document.addEventListener('click', handleNavOrThemeClick, false);
    global.addEventListener('resize', function () {
      if (canvas && canvas.dataset.asciiCurtain !== 'idle') {
        syncGrid();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  global.CAAsciiCurtain = {
    pulse: pulse,
    setEnabled: setEnabled,
    isEnabled: isEnabled
  };
})(window);
