/* Shared classic-script Interactive Spotlight Tour Engine for Examination Studio.
   Works offline (file://), on localhost, and on GitHub Pages (no ES modules, no build step).
   Usage: window.EXAM_TOUR.start({ key: 'bookrank_tour_done', steps: [ { selector, title, body, waitForClick? } ] });
*/
(function () {
  var cssId = 'exam-tour-css';
  if (!document.getElementById(cssId)) {
    var st = document.createElement('style');
    st.id = cssId;
    st.textContent = [
      '.et-overlay{position:fixed;inset:0;z-index:99990;pointer-events:none;opacity:0;transition:opacity .22s ease;}',
      '.et-overlay.open{opacity:1;pointer-events:auto;}',
      '.et-dim{position:fixed;inset:0;background:rgba(4,6,14,.58);pointer-events:auto;}',
      '.et-spot{position:fixed;z-index:99991;border-radius:14px;border:2px solid #f3d266;box-shadow:0 0 0 9999px rgba(4,6,14,.62),0 0 28px rgba(243,210,102,.55);pointer-events:none;transition:top .28s cubic-bezier(.22,1,.36,1),left .28s cubic-bezier(.22,1,.36,1),width .28s cubic-bezier(.22,1,.36,1),height .28s cubic-bezier(.22,1,.36,1);animation:etPulse 1.8s ease-in-out infinite;}',
      '@keyframes etPulse{0%,100%{border-color:#f3d266}50%{border-color:#fff6c9}}',
      '.et-card{position:fixed;z-index:99995;width:min(360px,calc(100vw - 24px));background:#121624;color:#f8fafc;border:1px solid rgba(243,210,102,.48);border-radius:16px;padding:15px 16px;box-shadow:0 22px 60px rgba(0,0,0,.6);pointer-events:auto;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.45;transition:top .25s cubic-bezier(.22,1,.36,1),left .25s cubic-bezier(.22,1,.36,1),opacity .2s ease;}',
      '.et-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}',
      '.et-step{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#f3d266;}',
      '.et-x{background:none;border:0;color:#94a3b8;font-size:16px;cursor:pointer;padding:2px 6px;border-radius:6px;}',
      '.et-x:hover{color:#fff;background:rgba(255,255,255,.08);}',
      '.et-title{margin:0 0 5px;font-size:15.5px;font-weight:800;color:#fff6c9;}',
      '.et-body{margin:0;font-size:13px;color:#cbd5e1;}',
      '.et-hint{margin-top:8px;display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;color:#86efac;background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.35);padding:3px 9px;border-radius:999px;}',
      '.et-prog{height:3px;border-radius:999px;background:rgba(255,255,255,.12);margin:12px 0 10px;overflow:hidden;}',
      '.et-prog i{display:block;height:100%;background:linear-gradient(90deg,#c99a2e,#f3d266,#fff6c9);transition:width .25s ease;}',
      '.et-acts{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.et-btn{font:inherit;font-size:12.5px;font-weight:700;padding:7px 13px;border-radius:9px;border:1px solid rgba(255,255,255,.15);background:#1e293b;color:#f1f5f9;cursor:pointer;min-height:36px;}',
      '.et-btn:active{transform:scale(.96);}',
      '.et-btn-pri{background:#f3d266;color:#1b1605;border-color:#f3d266;}',
      '.et-btn-ghost{background:none;border-color:transparent;color:#94a3b8;padding:6px 8px;}',
      '.et-btn:disabled{opacity:.4;cursor:default;}',
      '@media(max-width:640px){.et-card{left:12px !important;right:12px !important;width:auto !important;bottom:max(14px,env(safe-area-inset-bottom)) !important;top:auto !important;}}',
      '@media print{.et-overlay,.et-spot,.et-card{display:none !important;}}'
    ].join('');
    document.head.appendChild(st);
  }

  var state = null;
  var ov = null, spot = null, card = null, clickCleanup = null, keyHandler = null, resizeHandler = null;

  function beep(f) {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      var ctx = new C(), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f || 620, ctx.currentTime);
      g.gain.setValueAtTime(0.035, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.07);
    } catch (_) {}
  }

  function cleanupTarget() {
    if (clickCleanup) { clickCleanup(); clickCleanup = null; }
  }

  function close(markDone) {
    cleanupTarget();
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
    if (resizeHandler) { window.removeEventListener('resize', resizeHandler); resizeHandler = null; }
    if (markDone && state && state.key) {
      try { localStorage.setItem(state.key, '1'); } catch (_) {}
    }
    if (ov) { ov.classList.remove('open'); }
    if (spot) spot.remove();
    if (card) card.remove();
    if (ov) setTimeout(function () { if (ov) { ov.remove(); ov = null; } }, 220);
    spot = null; card = null; state = null;
  }

  function findVisible(sel) {
    if (!sel) return null;
    try {
      var el = document.querySelector(sel);
      if (!el) return null;
      var r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null;
      return el;
    } catch (_) { return null; }
  }

  function positionCard(rect) {
    if (!card) return;
    if (window.innerWidth <= 640) return; // mobile CSS pins cleanly to bottom sheet
    var cw = Math.min(360, window.innerWidth - 24);
    var ch = card.offsetHeight || 190;
    if (!rect) {
      card.style.left = Math.max(12, (window.innerWidth - cw) / 2) + 'px';
      card.style.top = Math.max(12, (window.innerHeight - ch) / 2) + 'px';
      return;
    }
    var gap = 14;
    var left = Math.max(12, Math.min(window.innerWidth - cw - 12, rect.left + rect.width / 2 - cw / 2));
    var top = rect.bottom + gap;
    if (top + ch > window.innerHeight - 12) top = rect.top - ch - gap;
    if (top < 12) top = Math.max(12, (window.innerHeight - ch) / 2);
    card.style.left = left + 'px';
    card.style.top = top + 'px';
  }

  function renderStep() {
    if (!state) return;
    cleanupTarget();
    var step = state.steps[state.idx];
    if (!step) return close(true);

    if (typeof step.before === 'function') { try { step.before(); } catch (_) {} }
    var target = findVisible(step.selector);

    if (target) {
      try { target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); } catch (_) {}
    }

    var total = state.steps.length;
    var pct = Math.round(((state.idx + 1) / total) * 100);
    var hint = step.waitForClick && target ? '<div class="et-hint">👆 Click the highlighted control to continue</div>' : '';

    card.innerHTML = ''
      + '<div class="et-top"><span class="et-step">Step ' + (state.idx + 1) + ' of ' + total + '</span><button type="button" class="et-x" id="et-close" aria-label="Close tour">✕</button></div>'
      + '<h4 class="et-title">' + step.title + '</h4>'
      + '<p class="et-body">' + step.body + '</p>'
      + hint
      + '<div class="et-prog"><i style="width:' + pct + '%;"></i></div>'
      + '<div class="et-acts">'
      + '<button type="button" class="et-btn et-btn-ghost" id="et-skip">Skip</button>'
      + '<div style="display:flex;gap:6px;">'
      + '<button type="button" class="et-btn" id="et-prev"' + (state.idx === 0 ? ' disabled' : '') + '>Back</button>'
      + '<button type="button" class="et-btn et-btn-pri" id="et-next">' + (state.idx === total - 1 ? 'Done ✓' : 'Next ▸') + '</button>'
      + '</div></div>';

    card.querySelector('#et-close').onclick = function () { close(false); };
    card.querySelector('#et-skip').onclick = function () { close(true); };
    card.querySelector('#et-prev').onclick = function () { if (state.idx > 0) { state.idx--; beep(520); renderStep(); } };
    card.querySelector('#et-next').onclick = function () {
      if (state.idx >= total - 1) { beep(780); close(true); }
      else { state.idx++; beep(660); renderStep(); }
    };

    var place = function () {
      if (!spot || !card) return;
      var t = findVisible(step.selector);
      if (t) {
        var r = t.getBoundingClientRect();
        var pad = 6;
        spot.style.display = 'block';
        spot.style.top = Math.max(4, r.top - pad) + 'px';
        spot.style.left = Math.max(4, r.left - pad) + 'px';
        spot.style.width = Math.min(window.innerWidth - 8, r.width + pad * 2) + 'px';
        spot.style.height = Math.min(window.innerHeight - 8, r.height + pad * 2) + 'px';
        // Let real clicks hit the target button when waitForClick is true
        ov.style.pointerEvents = step.waitForClick ? 'none' : 'auto';
        positionCard(r);
      } else {
        spot.style.display = 'none';
        ov.style.pointerEvents = 'auto';
        positionCard(null);
      }
    };

    setTimeout(place, 60);
    setTimeout(place, 320);

    if (step.waitForClick && target) {
      var onHit = function () {
        cleanupTarget();
        beep(740);
        setTimeout(function () {
          if (state && state.idx < state.steps.length - 1) { state.idx++; renderStep(); }
          else close(true);
        }, 260);
      };
      target.addEventListener('click', onHit, { once: true });
      clickCleanup = function () { target.removeEventListener('click', onHit); };
    }
  }

  window.EXAM_TOUR = {
    start: function (opts) {
      if (!opts || !Array.isArray(opts.steps) || !opts.steps.length) return;
      close(false);
      state = { key: opts.key || 'exam_tour_done', steps: opts.steps, idx: 0 };
      ov = document.createElement('div'); ov.className = 'et-overlay';
      spot = document.createElement('div'); spot.className = 'et-spot';
      card = document.createElement('div'); card.className = 'et-card'; card.setAttribute('role', 'dialog');
      document.body.appendChild(ov);
      document.body.appendChild(spot);
      document.body.appendChild(card);
      requestAnimationFrame(function () { if (ov) ov.classList.add('open'); });
      keyHandler = function (e) {
        if (!state) return;
        if (e.key === 'Escape') close(false);
        else if (e.key === 'ArrowRight') { if (state.idx < state.steps.length - 1) { state.idx++; beep(660); renderStep(); } else close(true); }
        else if (e.key === 'ArrowLeft') { if (state.idx > 0) { state.idx--; beep(520); renderStep(); } }
      };
      resizeHandler = function () { renderStep(); };
      document.addEventListener('keydown', keyHandler);
      window.addEventListener('resize', resizeHandler);
      beep(600);
      renderStep();
    },
    autoIfParam: function (opts) {
      try {
        var sp = new URLSearchParams(location.search);
        if (sp.get('tour') === '1') {
          setTimeout(function () { window.EXAM_TOUR.start(opts); }, 900);
        }
      } catch (_) {}
    }
  };
})();
