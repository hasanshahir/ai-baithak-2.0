(function (global) {
  'use strict';

  var CDN_URL = 'https://cdn.jsdelivr.net/npm/motion@12/+esm';
  var MAX_STAGGER_ITEMS = 12;
  var DEFAULT_EASE = [0.23, 1, 0.32, 1];
  var DEFAULT_SPRING = { stiffness: 320, damping: 28, mass: 1 };

  var state = {
    engine: 'waapi-fallback',
    lib: null,
    lastTabKey: null,
    hasBootRun: false,
    plannerHooked: false,
    dialogObserved: false,
    hoverBound: new WeakSet(),
    revealBound: new WeakSet(),
    counterFrames: new WeakMap(),
    revealObserver: null
  };

  function prefersReducedMotion() {
    try {
      return Boolean(
        global.matchMedia &&
        global.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch (_) {
      return false;
    }
  }

  function toElements(target) {
    if (!target) return [];
    if (typeof target === 'string') {
      return Array.prototype.slice.call(document.querySelectorAll(target));
    }
    if (target instanceof Element) return [target];
    if (typeof target.length === 'number') {
      return Array.prototype.slice.call(target).filter(function (el) {
        return el instanceof Element;
      });
    }
    return [];
  }

  function formatEasing(ease) {
    if (!ease) return 'cubic-bezier(0.23, 1, 0.32, 1)';
    if (Array.isArray(ease) && ease.length === 4) {
      return 'cubic-bezier(' + ease.join(', ') + ')';
    }
    if (typeof ease === 'string') return ease;
    return 'cubic-bezier(0.23, 1, 0.32, 1)';
  }

  function stripTransforms(keyframes) {
    if (Array.isArray(keyframes)) {
      return keyframes.map(function (frame) {
        var copy = {};
        if (frame && typeof frame === 'object') {
          Object.keys(frame).forEach(function (k) {
            if (k !== 'transform' && k !== 'x' && k !== 'y' && k !== 'scale' && k !== 'rotate') {
              copy[k] = frame[k];
            }
          });
        }
        return copy;
      });
    }
    if (keyframes && typeof keyframes === 'object') {
      var out = {};
      Object.keys(keyframes).forEach(function (k) {
        if (k !== 'transform' && k !== 'x' && k !== 'y' && k !== 'scale' && k !== 'rotate') {
          out[k] = keyframes[k];
        }
      });
      return out;
    }
    return {};
  }

  function toWaapiKeyframes(keyframes) {
    if (Array.isArray(keyframes)) return keyframes;
    if (!keyframes || typeof keyframes !== 'object') return [{}];

    var keys = Object.keys(keyframes);
    if (!keys.length) return [{}];

    var maxLen = 1;
    keys.forEach(function (k) {
      var v = keyframes[k];
      if (Array.isArray(v) && v.length > maxLen) maxLen = v.length;
    });

    if (maxLen === 1) {
      var single = {};
      keys.forEach(function (k) {
        single[k] = keyframes[k];
      });
      return [single];
    }

    var frames = [];
    for (var i = 0; i < maxLen; i++) {
      var frame = {};
      for (var j = 0; j < keys.length; j++) {
        var key = keys[j];
        var val = keyframes[key];
        frame[key] = Array.isArray(val)
          ? val[Math.min(i, val.length - 1)]
          : val;
      }
      frames.push(frame);
    }
    return frames;
  }

  function makeStubPlayback() {
    return {
      finished: Promise.resolve(),
      cancel: function () {},
      stop: function () {},
      finish: function () {}
    };
  }

  function resolveDelaySeconds(delayOpt, index, total) {
    if (typeof delayOpt === 'function') {
      return Number(delayOpt(index, total)) || 0;
    }
    return Number(delayOpt) || 0;
  }

  function waapiSpringFallback(opts) {
    var cfg = Object.assign({}, DEFAULT_SPRING, opts || {});
    var stiffness = Math.max(40, Number(cfg.stiffness) || 320);
    var damping = Math.max(8, Number(cfg.damping) || 28);
    var mass = Math.max(0.2, Number(cfg.mass) || 1);
    // Estimate crisp spring duration and overshoot curve for WAAPI fallback
    var zeta = damping / (2 * Math.sqrt(stiffness * mass));
    var baseDuration = Math.min(0.65, Math.max(0.24, (2.2 * Math.sqrt(mass / stiffness)) * 2.4));
    var easing = zeta < 0.85
      ? 'cubic-bezier(0.22, 1.15, 0.36, 1)'
      : 'cubic-bezier(0.23, 1, 0.32, 1)';
    return {
      type: 'spring',
      stiffness: stiffness,
      damping: damping,
      mass: mass,
      duration: Number(cfg.duration) || Number(baseDuration.toFixed(3)),
      easing: easing
    };
  }

  function fallbackStagger(step, opts) {
    var stepSec = typeof step === 'number' ? step : 0.028;
    var startDelay = (opts && Number(opts.startDelay)) || 0;
    var from = (opts && opts.from) || 'first';
    return function (index, total) {
      var idx = index;
      if (from === 'last' && typeof total === 'number') {
        idx = Math.max(0, total - 1 - index);
      } else if (from === 'center' && typeof total === 'number') {
        idx = Math.abs(index - (total - 1) / 2);
      }
      return startDelay + idx * stepSec;
    };
  }

  function spring(opts) {
    if (state.lib && typeof state.lib.spring === 'function') {
      try {
        return state.lib.spring(opts);
      } catch (_) {
        // Fallback descriptor if motion@12 spring signature differs
      }
    }
    return waapiSpringFallback(opts);
  }

  function stagger(step, opts) {
    if (state.lib && typeof state.lib.stagger === 'function') {
      try {
        return state.lib.stagger(step, opts);
      } catch (_) {
        // Fallback stagger function
      }
    }
    return fallbackStagger(step, opts);
  }

  function animate(el, keyframes, opts) {
    var elements = toElements(el);
    if (!elements.length) return makeStubPlayback();

    var options = Object.assign({}, opts || {});
    var reduced = prefersReducedMotion();
    var effectiveKeyframes = reduced ? stripTransforms(keyframes) : keyframes;

    if (reduced && (!effectiveKeyframes || !Object.keys(effectiveKeyframes).length)) {
      elements.forEach(function (node) {
        node.style.opacity = '1';
      });
      return makeStubPlayback();
    }

    if (state.engine === 'framer-motion' && state.lib && typeof state.lib.animate === 'function') {
      try {
        var fmOpts = Object.assign({}, options);
        if (fmOpts.easing && !fmOpts.ease) {
          fmOpts.ease = fmOpts.easing;
          delete fmOpts.easing;
        }
        if (reduced) {
          fmOpts.duration = Math.min(Number(fmOpts.duration) || 0.12, 0.15);
          delete fmOpts.type;
        }
        return state.lib.animate(elements.length === 1 ? elements[0] : elements, effectiveKeyframes, fmOpts);
      } catch (_) {
        // Fall through to WAAPI fallback
      }
    }

    var waapiFrames = toWaapiKeyframes(effectiveKeyframes);
    var springInfo = options.type === 'spring' ? waapiSpringFallback(options) : null;
    var durationSec = reduced
      ? Math.min(Number(options.duration) || 0.12, 0.15)
      : (Number(options.duration) || (springInfo ? springInfo.duration : 0.34));
    var easingStr = springInfo
      ? springInfo.easing
      : formatEasing(options.ease || options.easing || DEFAULT_EASE);

    var animations = [];
    for (var i = 0; i < elements.length; i++) {
      var node = elements[i];
      if (typeof node.animate !== 'function') continue;
      var delaySec = reduced ? 0 : resolveDelaySeconds(options.delay, i, elements.length);
      var anim = node.animate(waapiFrames, {
        duration: Math.max(16, Math.round(durationSec * 1000)),
        delay: Math.max(0, Math.round(delaySec * 1000)),
        easing: easingStr,
        fill: options.fill || 'both'
      });
      animations.push(anim);
    }

    if (!animations.length) return makeStubPlayback();

    return {
      finished: Promise.all(
        animations.map(function (a) {
          return a.finished.catch(function () {});
        })
      ),
      cancel: function () {
        animations.forEach(function (a) {
          try { a.cancel(); } catch (_) {}
        });
      },
      stop: function () {
        animations.forEach(function (a) {
          try { a.cancel(); } catch (_) {}
        });
      },
      finish: function () {
        animations.forEach(function (a) {
          try { a.finish(); } catch (_) {}
        });
      }
    };
  }

  function springEntrance(elements, opts) {
    var list = toElements(elements);
    if (!list.length) return makeStubPlayback();

    var options = opts || {};
    var cap = typeof options.cap === 'number' ? options.cap : MAX_STAGGER_ITEMS;
    var animated = list.slice(0, cap);
    var rest = list.slice(cap);

    rest.forEach(function (el) {
      el.style.opacity = '1';
      el.style.transform = '';
    });

    if (prefersReducedMotion()) {
      animated.forEach(function (el) {
        el.style.opacity = '1';
        el.style.transform = '';
      });
      return makeStubPlayback();
    }

    var keyframes = {
      opacity: [0, 1],
      transform: ['translateY(14px)', 'translateY(0px)']
    };

    var useSpring = Boolean(options.spring);
    var animOpts = useSpring
      ? {
          type: 'spring',
          stiffness: options.stiffness || DEFAULT_SPRING.stiffness,
          damping: options.damping || DEFAULT_SPRING.damping,
          duration: options.duration || 0.38,
          delay: stagger(options.staggerStep || 0.028)
        }
      : {
          duration: options.duration || 0.38,
          ease: options.ease || DEFAULT_EASE,
          delay: stagger(options.staggerStep || 0.028)
        };

    var playback = animate(animated, keyframes, animOpts);
    if (playback && playback.finished && typeof playback.finished.then === 'function') {
      playback.finished.then(function () {
        animated.forEach(function (el) {
          el.style.opacity = '';
          el.style.transform = '';
        });
      });
    }
    return playback;
  }

  function tabTransition(panelEl) {
    var targets = toElements(panelEl);
    if (!targets.length) return makeStubPlayback();

    if (prefersReducedMotion()) {
      return animate(targets[0], { opacity: [0.85, 1] }, { duration: 0.14, ease: DEFAULT_EASE });
    }

    var playback = animate(
      targets[0],
      {
        opacity: [0, 1],
        transform: ['translateY(10px)', 'translateY(0px)']
      },
      {
        duration: 0.28,
        ease: DEFAULT_EASE
      }
    );
    if (playback && playback.finished && typeof playback.finished.then === 'function') {
      playback.finished.then(function () {
        targets[0].style.opacity = '';
        targets[0].style.transform = '';
      });
    }
    return playback;
  }

  function dialogTransition(dialogEl) {
    var targets = toElements(dialogEl);
    if (!targets.length) return makeStubPlayback();
    var dlg = targets[0];

    if (prefersReducedMotion()) {
      return animate(dlg, { opacity: [0, 1] }, { duration: 0.12, ease: DEFAULT_EASE });
    }

    var playback = animate(
      dlg,
      {
        opacity: [0, 1],
        transform: ['scale(0.96) translateY(8px)', 'scale(1) translateY(0px)']
      },
      {
        duration: 0.26,
        ease: DEFAULT_EASE
      }
    );
    if (playback && playback.finished && typeof playback.finished.then === 'function') {
      playback.finished.then(function () {
        dlg.style.opacity = '';
        dlg.style.transform = '';
      });
    }
    return playback;
  }

  function animateCounter(el, targetNum, durationMs) {
    var targets = toElements(el);
    if (!targets.length) return Promise.resolve();
    var node = targets[0];
    var target = Number(targetNum);
    if (!isFinite(target)) return Promise.resolve();

    var prevFrame = state.counterFrames.get(node);
    if (prevFrame) {
      cancelAnimationFrame(prevFrame);
      state.counterFrames.delete(node);
    }

    var dur = typeof durationMs === 'number' ? durationMs : 450;
    var decimals = (String(target).split('.')[1] || '').length;
    var formatNum = function (val) {
      return decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
    };

    if (prefersReducedMotion() || dur <= 0) {
      node.textContent = formatNum(target);
      node.dataset.motionVal = String(target);
      return Promise.resolve();
    }

    var rawStart = node.dataset.motionVal !== undefined
      ? Number(node.dataset.motionVal)
      : parseFloat(String(node.textContent || '').replace(/[^0-9.-]/g, ''));
    var start = isFinite(rawStart) ? rawStart : 0;

    if (start === target) {
      node.textContent = formatNum(target);
      node.dataset.motionVal = String(target);
      return Promise.resolve();
    }

    return new Promise(function (resolve) {
      var startTime = performance.now();
      function step(now) {
        var t = Math.min(1, (now - startTime) / dur);
        // Cubic-out matching [0.23, 1, 0.32, 1] feel
        var eased = 1 - Math.pow(1 - t, 3);
        var current = start + (target - start) * eased;
        node.textContent = formatNum(current);
        if (t < 1) {
          var id = requestAnimationFrame(step);
          state.counterFrames.set(node, id);
        } else {
          node.textContent = formatNum(target);
          node.dataset.motionVal = String(target);
          state.counterFrames.delete(node);
          resolve();
        }
      }
      var id = requestAnimationFrame(step);
      state.counterFrames.set(node, id);
    });
  }

  function hoverSpring(el) {
    var list = toElements(el);
    list.forEach(function (node) {
      if (state.hoverBound.has(node)) return;
      state.hoverBound.add(node);

      node.addEventListener('pointerenter', function () {
        if (prefersReducedMotion()) return;
        animate(
          node,
          { transform: ['translateY(0px) scale(1)', 'translateY(-2px) scale(1.008)'] },
          { type: 'spring', stiffness: 380, damping: 26, duration: 0.2 }
        );
      });

      node.addEventListener('pointerleave', function () {
        if (prefersReducedMotion()) return;
        var p = animate(
          node,
          { transform: ['translateY(-2px) scale(1.008)', 'translateY(0px) scale(1)'] },
          { type: 'spring', stiffness: 340, damping: 28, duration: 0.22 }
        );
        if (p && p.finished && typeof p.finished.then === 'function') {
          p.finished.then(function () {
            node.style.transform = '';
          });
        }
      });
    });
  }

  function ensureRevealObserver() {
    if (state.revealObserver || typeof IntersectionObserver !== 'function') {
      return state.revealObserver;
    }
    state.revealObserver = new IntersectionObserver(function (entries) {
      var batch = [];
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          batch.push(entry.target);
          state.revealObserver.unobserve(entry.target);
        }
      });
      if (batch.length) {
        springEntrance(batch);
      }
    }, {
      rootMargin: '0px 0px -32px 0px',
      threshold: 0.08
    });
    return state.revealObserver;
  }

  function observeReveal(target, opts) {
    var list = toElements(target);
    if (!list.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
      springEntrance(list, opts);
      return;
    }

    var observer = ensureRevealObserver();
    list.forEach(function (el) {
      if (state.revealBound.has(el)) return;
      state.revealBound.add(el);
      var rect = el.getBoundingClientRect();
      if (rect.top < global.innerHeight * 0.95 && rect.bottom > 0) {
        springEntrance([el], opts);
      } else {
        el.style.opacity = '0';
        observer.observe(el);
      }
    });
  }

  function getActiveTabKey() {
    var selected = document.querySelector('#board [aria-selected="true"]');
    if (!selected) return null;
    return (
      selected.getAttribute('aria-controls') ||
      selected.getAttribute('data-go') ||
      selected.id ||
      null
    );
  }

  function bindInteractiveCards(panel) {
    var notes = document.querySelectorAll('#board .note');
    if (notes.length) hoverSpring(notes);
    if (panel) {
      var items = panel.querySelectorAll('.item');
      if (items.length) hoverSpring(items);
    }
  }

  function onPlannerViewRun() {
    var tabKey = getActiveTabKey();
    var activePanel = document.querySelector('[role="tabpanel"]:not([hidden])');
    bindInteractiveCards(activePanel);

    if (state.hasBootRun && tabKey === state.lastTabKey) {
      return;
    }

    state.hasBootRun = true;
    state.lastTabKey = tabKey;

    if (activePanel) {
      tabTransition(activePanel);
      var cards = activePanel.querySelectorAll('.item');
      if (cards.length) {
        springEntrance(cards);
      }
    }

    var boardNotes = document.querySelectorAll('#board .note');
    if (boardNotes.length) {
      springEntrance(boardNotes);
    }

    var revealTargets = document.querySelectorAll('[data-motion-reveal], .ca-reveal');
    if (revealTargets.length) {
      observeReveal(revealTargets);
    }
  }

  function hookPlannerViews() {
    if (state.plannerHooked) return true;
    var planner = global.Planner;
    if (!planner || !Array.isArray(planner.views)) return false;
    state.plannerHooked = true;
    planner.views.push(onPlannerViewRun);
    onPlannerViewRun();
    return true;
  }

  function hookDialogObserver() {
    if (state.dialogObserved) return;
    var dlg = document.getElementById('dlg');
    if (!dlg || typeof MutationObserver !== 'function') return;
    state.dialogObserved = true;

    var wasOpen = dlg.hasAttribute('open');
    var mo = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        if (mutations[i].attributeName === 'open') {
          var isOpen = dlg.hasAttribute('open');
          if (isOpen && !wasOpen) {
            dialogTransition(dlg);
          }
          wasOpen = isOpen;
        }
      }
    });
    mo.observe(dlg, { attributes: true, attributeFilter: ['open'] });
  }

  function bootAutoHooks() {
    hookDialogObserver();
    if (!hookPlannerViews()) {
      var tries = 0;
      var poll = setInterval(function () {
        tries++;
        hookDialogObserver();
        if (hookPlannerViews() || tries > 40) {
          clearInterval(poll);
        }
      }, 50);
    }
  }

  var api = {
    engine: state.engine,
    ready: null,
    animate: animate,
    spring: spring,
    stagger: stagger,
    springEntrance: springEntrance,
    tabTransition: tabTransition,
    dialogTransition: dialogTransition,
    animateCounter: animateCounter,
    hoverSpring: hoverSpring,
    observeReveal: observeReveal
  };

  async function loadMotionEngine() {
    try {
      var mod = await import(CDN_URL);
      if (mod && typeof mod.animate === 'function') {
        state.lib = {
          animate: mod.animate,
          spring: typeof mod.spring === 'function' ? mod.spring : null,
          stagger: typeof mod.stagger === 'function' ? mod.stagger : null
        };
        state.engine = 'framer-motion';
        api.engine = 'framer-motion';
      }
    } catch (_) {
      state.engine = 'waapi-fallback';
      api.engine = 'waapi-fallback';
    }
    return api;
  }

  api.ready = loadMotionEngine();
  global.CAMotion = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAutoHooks, { once: true });
  } else {
    bootAutoHooks();
  }
})(window);
