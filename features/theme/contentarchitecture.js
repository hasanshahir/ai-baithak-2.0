/* AI Baithak 2.0 — ContentArchitecture + Framer Motion + ASCII UI Loader.
   Loads all 9 modular feature scripts sequentially (zero build step). */
(function () {
  'use strict';
  if (window.__CA_ORCHESTRATOR_LOADED__) return;
  window.__CA_ORCHESTRATOR_LOADED__ = true;

  var MODULES = [
    'features/ui/motion-engine.js',
    'features/ui/ascii-curtain.js',
    'features/ui/ascii-hero.js',
    'features/ui/tickets-and-nav.js',
    'features/ui/ascii-blueprint.js',
    'features/ui/ascii-cards.js',
    'features/ui/minimap.js',
    'features/ui/ops-studio.js',
    'features/ui/command-palette.js',
  ];
  if (!window.BaithakAPI) MODULES.unshift('public/baithak-sdk.js');

  function loadAt(i) {
    if (i >= MODULES.length) return;
    var s = document.createElement('script');
    s.src = MODULES[i];
    s.async = false;
    s.onload = function () { loadAt(i + 1); };
    s.onerror = function () {
      console.warn('[CA] failed to load', MODULES[i]);
      loadAt(i + 1);
    };
    document.body.appendChild(s);
  }

  if (document.body) loadAt(0);
  else document.addEventListener('DOMContentLoaded', function () { loadAt(0); }, { once: true });
})();
