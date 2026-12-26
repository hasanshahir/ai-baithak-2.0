/* ContentArchitecture-inspired ASCII visual indicators for Planner cards.
   Plain browser IIFE — zero build step, zero external dependencies. */
(function (global) {
  'use strict';

  if (!global || !global.document) return;
  if (global.__CA_ASCII_CARDS_LOADED__) return;
  global.__CA_ASCII_CARDS_LOADED__ = true;

  var doc = global.document;

  function esc(s) {
    if (global.Planner && typeof global.Planner.esc === 'function') {
      return global.Planner.esc(s);
    }
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return '&#' + c.charCodeAt(0) + ';';
    });
  }

  function injectStyles() {
    if (doc.getElementById('ca-ascii-cards-styles') || !doc.head) return;
    var css = [
      '.ca-ascii-gauge{',
      '  font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);',
      '  font-size:12px;',
      '  line-height:1.35;',
      '  letter-spacing:.04em;',
      '  font-variant-numeric:tabular-nums;',
      '  color:var(--soft,#a39d92);',
      '  margin:-4px 0 10px;',
      '  white-space:nowrap;',
      '  overflow:hidden;',
      '  text-overflow:ellipsis;',
      '}',
      '.ca-item-idx{',
      '  display:inline-block;',
      '  font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);',
      '  font-size:11px;',
      '  font-weight:600;',
      '  line-height:1;',
      '  letter-spacing:.08em;',
      '  font-variant-numeric:tabular-nums;',
      '  color:var(--ca-accent,#ff9100);',
      '  margin:0 0 4px;',
      '  opacity:.9;',
      '}',
      '.ca-ascii-timeline{',
      '  border:1px solid var(--line,rgba(255,255,255,.12));',
      '  border-radius:4px;',
      '  background:var(--card,#141414);',
      '  padding:10px 12px;',
      '  margin:16px 0 12px;',
      '  font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);',
      '  font-size:12px;',
      '  line-height:1.45;',
      '}',
      '.ca-tl-head{',
      '  display:flex;',
      '  flex-wrap:wrap;',
      '  justify-content:space-between;',
      '  gap:6px 12px;',
      '  font-size:11px;',
      '  letter-spacing:.06em;',
      '  text-transform:uppercase;',
      '  color:var(--soft,#a39d92);',
      '  margin-bottom:6px;',
      '}',
      '.ca-tl-bar{',
      '  letter-spacing:.04em;',
      '  word-break:break-all;',
      '  font-variant-numeric:tabular-nums;',
      '}',
      '.ca-tl-watch{color:var(--ca-blue,#61afef);}',
      '.ca-tl-build{color:var(--ca-accent,#ff9100);}',
      '.ca-tl-talk{color:var(--ca-green,#98c379);}',
      '.ca-tl-legend{',
      '  display:flex;',
      '  flex-wrap:wrap;',
      '  gap:6px 14px;',
      '  margin-top:6px;',
      '  font-size:11px;',
      '  color:var(--soft,#a39d92);',
      '  font-variant-numeric:tabular-nums;',
      '}',
      '#speakers .tag[data-ca-verdict="ready"]{',
      '  background:#ff9100;',
      '  border-color:#ff9100;',
      '  color:#0d0d0d;',
      '}',
      '#speakers .tag[data-ca-verdict="blocked"]{',
      '  background:rgba(220,38,38,.14);',
      '  border-color:#dc2626;',
      '  color:#dc2626;',
      '}',
      '#speakers .tag[data-ca-verdict="warn"]{',
      '  background:rgba(229,192,123,.14);',
      '  border-color:#e5c07b;',
      '  color:#e5c07b;',
      '}',
      ':root[data-ca-theme="light"] #speakers .tag[data-ca-verdict="warn"]{',
      '  background:rgba(229,192,123,.26);',
      '  color:#7a5812;',
      '}'
    ].join('\n');
    var style = doc.createElement('style');
    style.id = 'ca-ascii-cards-styles';
    style.textContent = css;
    doc.head.appendChild(style);
  }

  function allocateCells(weights, total) {
    var sum = 0;
    var i;
    for (i = 0; i < weights.length; i++) {
      sum += weights[i];
    }
    if (!isFinite(sum) || sum <= 0) {
      return [6, 17, 7];
    }
    var exact = [];
    var floors = [];
    var remainders = [];
    var used = 0;
    for (i = 0; i < weights.length; i++) {
      exact[i] = (weights[i] / sum) * total;
      floors[i] = Math.floor(exact[i]);
      used += floors[i];
      remainders.push({ idx: i, rem: exact[i] - floors[i] });
    }
    remainders.sort(function (a, b) {
      return b.rem - a.rem;
    });
    var left = total - used;
    for (i = 0; i < remainders.length && left > 0; i++) {
      floors[remainders[i].idx] += 1;
      left -= 1;
    }
    return floors;
  }

  function enhanceTopics() {
    var root = doc.getElementById('topics');
    if (!root) return;
    var items = root.querySelectorAll('.item');
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var numEl = item.querySelector('.num');
      var barEl = item.querySelector('.bar');
      if (!numEl || !barEl) continue;

      var raw = parseInt(String(numEl.textContent || '').trim(), 10);
      if (!isFinite(raw)) raw = 0;
      var score = Math.max(0, Math.min(100, raw));
      var filled = Math.max(0, Math.min(12, Math.round((score / 100) * 12)));
      var gaugeText = '[' + '█'.repeat(filled) + '░'.repeat(12 - filled) + '] ' + score + '%';

      var gauge = item.querySelector('.ca-ascii-gauge');
      if (!gauge) {
        gauge = doc.createElement('div');
        gauge.className = 'ca-ascii-gauge';
        gauge.setAttribute('aria-hidden', 'true');
        barEl.parentNode.insertBefore(gauge, barEl.nextSibling);
      }
      if (gauge.textContent !== gaugeText) {
        gauge.textContent = gaugeText;
      }
    }
  }

  function enhanceIndexes() {
    var ids = ['topics', 'venues'];
    for (var c = 0; c < ids.length; c++) {
      var root = doc.getElementById(ids[c]);
      if (!root) continue;
      var items = root.querySelectorAll('.item');
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var h3 = item.querySelector('h3');
        if (!h3) continue;
        var label = String(i + 1).padStart(2, '0');
        var idxEl = item.querySelector('.ca-item-idx');
        if (!idxEl) {
          idxEl = doc.createElement('span');
          idxEl.className = 'ca-item-idx';
          idxEl.setAttribute('aria-hidden', 'true');
          h3.parentNode.insertBefore(idxEl, h3);
        }
        if (idxEl.textContent !== label) {
          idxEl.textContent = label;
        }
      }
    }
  }

  function enhancePlanTimeline() {
    var planEl = doc.getElementById('plan');
    if (!planEl) return;
    var firstRun = planEl.querySelector('.run');
    if (!firstRun) return;

    var activeTopic =
      global.Planner && typeof global.Planner.topic === 'function'
        ? global.Planner.topic()
        : null;
    var split =
      activeTopic && Array.isArray(activeTopic.split) && activeTopic.split.length >= 3
        ? activeTopic.split
        : [20, 55, 25];

    var w = Math.max(0, Number(split[0]));
    var b = Math.max(0, Number(split[1]));
    var t = Math.max(0, Number(split[2]));
    if (!isFinite(w) || !isFinite(b) || !isFinite(t) || w + b + t <= 0) {
      w = 20;
      b = 55;
      t = 25;
    }

    var pcts = allocateCells([w, b, t], 100);
    var cells = allocateCells([w, b, t], 30);
    var watchSeg = '▓'.repeat(cells[0]);
    var buildSeg = '█'.repeat(cells[1]);
    var talkSeg = '▒'.repeat(cells[2]);

    var html =
      '<div class="ca-tl-head">' +
        '<span>RUN-SHEET SPLIT</span>' +
        '<span>' + esc(pcts[0] + ' / ' + pcts[1] + ' / ' + pcts[2]) + '</span>' +
      '</div>' +
      '<div class="ca-tl-bar">' +
        '[<span class="ca-tl-watch">' + esc(watchSeg) + '</span>' +
        '<span class="ca-tl-build">' + esc(buildSeg) + '</span>' +
        '<span class="ca-tl-talk">' + esc(talkSeg) + '</span>]' +
      '</div>' +
      '<div class="ca-tl-legend">' +
        '<span class="ca-tl-watch">▓ WATCH ' + esc(pcts[0]) + '%</span>' +
        '<span class="ca-tl-build">█ BUILD ' + esc(pcts[1]) + '%</span>' +
        '<span class="ca-tl-talk">▒ TALK ' + esc(pcts[2]) + '%</span>' +
      '</div>';

    var timeline = planEl.querySelector('.ca-ascii-timeline');
    if (!timeline) {
      timeline = doc.createElement('div');
      timeline.className = 'ca-ascii-timeline';
      timeline.setAttribute('aria-hidden', 'true');
      var runContainer =
        firstRun.parentElement && firstRun.parentElement !== planEl
          ? firstRun.parentElement
          : firstRun;
      runContainer.parentNode.insertBefore(timeline, runContainer);
    }
    if (timeline.innerHTML !== html) {
      timeline.innerHTML = html;
    }
  }

  function classifyVerdict(text) {
    var v = String(text || '').trim().toLowerCase();
    if (v === 'ready to invite') return 'ready';
    if (v.indexOf('not suitable') === 0 || v.indexOf('not available') === 0 || v === 'try another topic') {
      return 'blocked';
    }
    return 'warn';
  }

  function enhanceSpeakerVerdicts() {
    var root = doc.getElementById('speakers');
    if (!root) return;
    var tags = root.querySelectorAll('.tag');
    for (var i = 0; i < tags.length; i++) {
      var tag = tags[i];
      var key = classifyVerdict(tag.textContent);
      if (tag.getAttribute('data-ca-verdict') !== key) {
        tag.setAttribute('data-ca-verdict', key);
      }
    }
  }

  function enhance() {
    injectStyles();
    enhanceTopics();
    enhanceIndexes();
    enhancePlanTimeline();
    enhanceSpeakerVerdicts();
  }

  if (global.Planner && Array.isArray(global.Planner.views)) {
    global.Planner.views.push(enhance);
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', enhance);
  } else {
    enhance();
  }
})(typeof window !== 'undefined' ? window : this);
