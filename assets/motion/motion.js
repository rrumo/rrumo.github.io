/* 발굴단 GOTY 2026 — shared motion layer (home + vote)
   1 section hand-off · 2 page/route transitions · 3 parallax · 4 scroll-scrubbed motion
   5 context cursor · 6 media showcase (tilt, glare, develop, spotlight) · 7 micro-interactions
   Uses individual transform properties (translate / rotate / scale) so existing hover transforms keep working. */
(() => {
  'use strict';
  const d = document, root = d.documentElement, W = window;
  if (W.Motion) return;

  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const IS_HOME = !!d.querySelector('.home-hero');
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  root.classList.add('mx');
  if (RM) root.classList.add('mx-rm');

  /* ---------- 2. PAGE TRANSITIONS ---------- */
  // Cross-document: CSS @view-transition handles it natively. Same-document: Motion.vt().
  const crossDoc = 'onpagereveal' in W;
  function vt(fn, { dir = 1, scope = 'cat' } = {}) {
    if (RM || !d.startViewTransition) { fn(); return; }
    root.dataset.vt = scope;
    root.dataset.vtDir = dir < 0 ? 'prev' : 'next';
    const t = d.startViewTransition(() => {
      W.__VT_ACTIVE__ = true;
      try { fn(); scan(); } finally { W.__VT_ACTIVE__ = false; }
    });
    t.finished.finally(() => { delete root.dataset.vt; delete root.dataset.vtDir; queueScan(); });
  }

  // Fallback curtain for browsers without cross-document view transitions.
  const curtain = d.createElement('div');
  curtain.className = 'mx-curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.innerHTML = '<span class="mx-curtain__rule"></span><span class="mx-curtain__mark">BALGULDAN GOTY 2026</span>';
  d.body.appendChild(curtain);
  try {
    if (sessionStorage.getItem('mx-nav')) {
      sessionStorage.removeItem('mx-nav');
      if (!RM && !crossDoc) { root.classList.add('mx-arrive'); setTimeout(() => root.classList.remove('mx-arrive'), 1100); }
    }
  } catch (_) {}
  d.addEventListener('click', (e) => {
    if (crossDoc || RM || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
    e.preventDefault();
    try { sessionStorage.setItem('mx-nav', '1'); } catch (_) {}
    root.classList.add('mx-leaving');
    setTimeout(() => { location.href = url.href; }, 480);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('mx-leaving'); });

  /* ---------- registry: sections / scrub / parallax ---------- */
  const live = new Set();
  const sections = [];
  const io = 'IntersectionObserver' in W
    ? new IntersectionObserver((es) => { es.forEach((en) => (en.isIntersecting ? live.add(en.target) : live.delete(en.target))); scrollDirty = true; }, { rootMargin: '25% 0px 25% 0px' })
    : null;
  function reg(el, type, extra) {
    if (!el || el.__mx) return;
    el.__mx = Object.assign({ type, last: -1 }, extra);
    if (type === 'section') { el.dataset.mxSection = ''; sections.push(el); }
    else if (type === 'px') el.dataset.mxPx = '';
    else if (type !== 'img') el.dataset.mxScrub = type;
    io ? io.observe(el) : live.add(el);
  }
  // [start, span] as fractions of viewport height: p = (vh*start - top) / (vh*span)
  const SCRUB = { title: [1, 0.5], kicker: [1, 0.42], row: [1.1, 0.32], cast: [1.04, 0.62], credit: [1, 0.36], rail: [1.1, 0.62], rule: [0.98, 0.5], card: [1.04, 0.24] };
  const setVar = (el, k, v) => {
    const r = Math.round(v * 1000) / 1000;
    if (el.__mx[k] === r) return;
    el.__mx[k] = r;
    el.style.setProperty('--' + k, r);
  };

  /* hero pointer depth */
  let hx = 0, hy = 0, thx = 0, thy = 0;

  function computeScroll() {
    const vh = innerHeight;
    // 1. section hand-off: next section rises over the previous one, previous recedes.
    const shift = innerWidth < 760 ? 36 : 64;
    sections.forEach((el) => {
      const r = el.getBoundingClientRect();
      const hero = el.classList.contains('home-hero');
      const top0 = hero ? r.top : r.top - (1 - (el.__mx.en ?? 1)) * shift; // undo own hand-off offset
      el.__mx.en = hero ? 1 : clamp((vh - top0) / (vh * 0.55));
    });
    sections.forEach((el, i) => {
      const next = sections[i + 1];
      const exit = next ? clamp((next.__mx.en - 0.3) / 0.7) : 0;
      setVar(el, 'enter', el.__mx.en);
      setVar(el, 'exit', exit);
    });
    live.forEach((el) => {
      const m = el.__mx; if (!m) return;
      if (m.type === 'section') return;
      const r = el.getBoundingClientRect();
      if (m.type === 'spine') { setVar(el, 'p', clamp((vh * 0.9 - r.top) / Math.max(1, r.height + vh * 0.25))); return; }
      if (m.type === 'px') {
        const off = (r.top - (parseFloat(el.style.getPropertyValue('--py')) || 0) + r.height / 2 - vh / 2) * -m.speed;
        el.style.setProperty('--py', off.toFixed(1) + 'px');
        return;
      }
      if (m.type === 'img') {
        const f = el.parentElement.getBoundingClientRect();
        const t = (f.top + f.height / 2 - vh / 2) / vh;
        el.style.translate = `0 ${(-t * f.height * 0.09).toFixed(1)}px`;
        return;
      }
      const cfg = SCRUB[m.type];
      if (cfg) setVar(el, 'p', clamp((vh * cfg[0] - r.top) / (vh * cfg[1])));
    });
  }

  /* ---------- 5. CURSOR ---------- */
  const SNAP = '.rail-btn, .cat-dot, .mode-tab, .site-header__nav-link, .home-link, .tga-btn, .social-tile, .mobile-nav__toggle, .vote-cta, .site-header__brand';
  let cur = null;
  if (FINE) {
    cur = { el: d.createElement('div'), x: -100, y: -100, rx: -100, ry: -100, w: 34, h: 34, tw: 34, th: 34, rad: 999, mode: 'default', label: '', snapEl: null, shown: false };
    cur.el.className = 'mx-cursor';
    cur.el.setAttribute('aria-hidden', 'true');
    cur.el.innerHTML = '<div class="mx-cursor__ring"><span class="mx-cursor__label"></span></div><div class="mx-cursor__dot"></div>';
    d.body.appendChild(cur.el);
    cur.ring = cur.el.firstChild; cur.lab = cur.ring.firstChild; cur.dot = cur.el.lastChild;
  }
  function resolveCursor(t) {
    if (!t || !t.closest) return { m: 'default' };
    let el;
    if ((el = t.closest('[data-cursor]'))) return { m: 'label', label: el.dataset.cursor };
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return { m: 'text' };
    if (t.closest('.clip-ext-link')) return { m: 'label', label: 'WATCH ↗' };
    if ((el = t.closest(SNAP))) return el.disabled ? { m: 'default' } : { m: 'snap', el };
    if (t.closest('.stage, .trophy-stage')) return { m: 'label', label: '‹ DRAG ›' };
    if ((el = t.closest('.nominee-card, .member-card'))) {
      return { m: 'label', label: el.classList.contains('selected') ? '✓ PICKED' : el.classList.contains('is-tbd') ? 'SOON' : 'VOTE' };
    }
    if (t.closest('.tga-card')) return { m: 'label', label: 'OPEN' };
    if (t.closest('.cast-member')) return { m: 'label', label: 'CAST' };
    if (t.closest('a, button, [role="tab"], label, summary')) return { m: 'hover' };
    return { m: 'default' };
  }
  function applyCursor(st) {
    if (!cur) return;
    cur.mode = st.m; cur.snapEl = st.el || null;
    cur.el.dataset.mode = st.m;
    const label = st.label || '';
    if (label !== cur.label) { cur.label = label; cur.lab.textContent = label; }
    if (st.m === 'label') { cur.tw = cur.th = Math.max(76, 22 + label.length * 8.2); cur.rad = 999; }
    else if (st.m === 'hover') { cur.tw = cur.th = 54; cur.rad = 999; }
    else if (st.m === 'default') { cur.tw = cur.th = 34; cur.rad = 999; }
    else if (st.m === 'snap') { const cs = getComputedStyle(st.el); cur.rad = (parseFloat(cs.borderTopLeftRadius) || 4) + 4; }
  }

  /* ---------- 6. MEDIA: tilt + glare ---------- */
  const TILT = '.nominee-card, .member-card, .tga-card, .cast-member';
  const tilts = new Map(); // el -> {x,y,tx,ty,gx,gy}
  let tiltEl = null;

  /* ---------- 7. MICRO: magnetic ---------- */
  const MAG = '.tga-btn, .rail-btn, .home-link, .social-tile, .cat-dot, .vote-cta, .site-header__brand';
  const mags = new Map(); // el -> {x,y,tx,ty}
  let magEl = null;

  let px = -100, py = -100, lastTarget = null, pointerDirty = false;
  if (FINE) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY; lastTarget = e.target; pointerDirty = true;
      if (cur && !cur.shown) { cur.shown = true; cur.rx = px; cur.ry = py; root.classList.add('mx-cursor-on'); }
      if (IS_HOME) { thx = px / innerWidth * 2 - 1; thy = py / innerHeight * 2 - 1; }
    }, { passive: true });
    d.documentElement.addEventListener('mouseleave', () => cur && cur.el.classList.add('is-out'));
    d.documentElement.addEventListener('mouseenter', () => cur && cur.el.classList.remove('is-out'));
    addEventListener('pointerdown', () => cur && cur.el.classList.add('is-press'));
    addEventListener('pointerup', () => { if (cur) cur.el.classList.remove('is-press'); setTimeout(() => { pointerDirty = true; }, 30); });
  }

  function pointerFrame() {
    const t = lastTarget;
    // cursor state
    if (cur) applyCursor(resolveCursor(t && t.isConnected ? t : d.elementFromPoint(px, py)));
    if (RM) return;
    // tilt target
    const te = t && t.closest ? t.closest(TILT) : null;
    if (te !== tiltEl) {
      if (tiltEl && tilts.has(tiltEl)) { const o = tilts.get(tiltEl); o.tx = o.ty = 0; o.go = 0; }
      tiltEl = te;
      if (te && !tilts.has(te)) tilts.set(te, { x: 0, y: 0, tx: 0, ty: 0, g: 0, go: 0 });
    }
    if (te) {
      const r = te.getBoundingClientRect(), o = tilts.get(te);
      const nx = clamp((px - r.left) / r.width), ny = clamp((py - r.top) / r.height);
      o.tx = (0.5 - ny) * 7; o.ty = (nx - 0.5) * 9; o.go = 1;
      te.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
      te.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
    }
    // magnetic target
    const me = t && t.closest ? t.closest(MAG) : null;
    if (me !== magEl) {
      if (magEl && mags.has(magEl)) { const o = mags.get(magEl); o.tx = o.ty = 0; }
      magEl = me && !me.disabled ? me : null;
      if (magEl && !mags.has(magEl)) mags.set(magEl, { x: 0, y: 0, tx: 0, ty: 0 });
    }
    if (magEl) {
      const r = magEl.getBoundingClientRect(), o = mags.get(magEl);
      o.tx = ((px - (r.left + r.width / 2)) / r.width) * Math.min(12, r.width * 0.2);
      o.ty = ((py - (r.top + r.height / 2)) / r.height) * Math.min(9, r.height * 0.32);
    }
  }

  /* ---------- main loop ---------- */
  let scrollDirty = true;
  addEventListener('scroll', () => { scrollDirty = true; }, { passive: true });
  addEventListener('resize', () => { scrollDirty = true; }, { passive: true });
  const near = (a, b) => Math.abs(a - b) < 0.02;

  function frame() {
    if (pointerDirty) { pointerDirty = false; pointerFrame(); }
    if (scrollDirty && !RM) { scrollDirty = false; computeScroll(); }

    // cursor
    if (cur && cur.shown) {
      let cx = px, cy = py;
      if (cur.mode === 'snap' && cur.snapEl && cur.snapEl.isConnected) {
        const r = cur.snapEl.getBoundingClientRect();
        cur.tw = r.width + 10; cur.th = r.height + 10;
        cx = r.left + r.width / 2 + (px - (r.left + r.width / 2)) * 0.14;
        cy = r.top + r.height / 2 + (py - (r.top + r.height / 2)) * 0.14;
      }
      const k = RM ? 1 : 0.22;
      cur.rx += (cx - cur.rx) * k; cur.ry += (cy - cur.ry) * k;
      cur.w += (cur.tw - cur.w) * k; cur.h += (cur.th - cur.h) * k;
      cur.ring.style.cssText = `width:${cur.w.toFixed(1)}px;height:${cur.h.toFixed(1)}px;border-radius:${cur.rad}px;transform:translate3d(${(cur.rx - cur.w / 2).toFixed(1)}px,${(cur.ry - cur.h / 2).toFixed(1)}px,0)`;
      cur.dot.style.transform = `translate3d(${px - 3}px,${py - 3}px,0)`;
    }

    if (!RM) {
      // tilt springs
      tilts.forEach((o, el) => {
        o.x += (o.tx - o.x) * 0.14; o.y += (o.ty - o.y) * 0.14; o.g += (o.go - o.g) * 0.12;
        const ang = Math.hypot(o.x, o.y);
        if (!el.isConnected || (ang < 0.03 && o.tx === 0 && o.ty === 0 && o.g < 0.02)) {
          el.style.rotate = ''; el.style.removeProperty('--go'); tilts.delete(el); return;
        }
        el.style.rotate = `${(o.x / (ang || 1)).toFixed(3)} ${(o.y / (ang || 1)).toFixed(3)} 0 ${ang.toFixed(2)}deg`;
        el.style.setProperty('--go', o.g.toFixed(3));
      });
      // magnetic springs
      mags.forEach((o, el) => {
        o.x += (o.tx - o.x) * 0.2; o.y += (o.ty - o.y) * 0.2;
        if (!el.isConnected || (o.tx === 0 && o.ty === 0 && near(o.x, 0) && near(o.y, 0))) { el.style.translate = ''; mags.delete(el); return; }
        el.style.translate = `${o.x.toFixed(2)}px ${o.y.toFixed(2)}px`;
      });
      // hero pointer depth
      if (IS_HOME && FINE) {
        hx += (thx - hx) * 0.06; hy += (thy - hy) * 0.06;
        root.style.setProperty('--hx', hx.toFixed(3));
        root.style.setProperty('--hy', hy.toFixed(3));
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 6. media develop (clip reveal) ---------- */
  const MEDIA = '.poster-media, .clip-media, .member-stage, .tga-card__media, .cast-member__frame';
  const mediaIO = !RM && 'IntersectionObserver' in W ? new IntersectionObserver((es) => {
    es.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target; mediaIO.unobserve(el);
      const i = el.__mxIdx || 0;
      el.classList.remove('mx-pre');
      el.animate(
        [{ clipPath: 'inset(9% 9% 9% 9% round 14px)', filter: 'brightness(.55) saturate(.6)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', filter: 'brightness(1) saturate(1)' }],
        { duration: 950, delay: Math.min(i * 70, 280), easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
      );
    });
  }, { threshold: 0.18 }) : null;

  /* ---------- scan (initial + after dynamic renders) ---------- */
  function splitTitle(el) {
    if (el.querySelector('.mx-ch')) return;
    const txt = el.textContent.trim();
    el.setAttribute('aria-label', txt);
    const n = Math.max(1, txt.length - 1);
    el.innerHTML = '<span class="mx-mask" aria-hidden="true">' +
      [...txt].map((c, i) => `<span class="mx-ch" style="--k:${((i / n) * 0.5).toFixed(3)}">${c === ' ' ? '&nbsp;' : c.replace(/[<&]/g, '')}</span>`).join('') + '</span>';
  }
  function scan() {
    if (!RM) {
      if (IS_HOME) {
        $$('.home-hero, main > section').forEach((el) => reg(el, 'section'));
        $$('.home-l-title').forEach((el) => { splitTitle(el); reg(el, 'title'); });
        $$('main .sec-kicker').forEach((el) => reg(el, 'kicker'));
        $$('.cue tbody tr').forEach((el) => reg(el, 'row'));
        $$('.cue-wrap').forEach((el) => {
          if (!el.querySelector('.mx-spine')) { const s = d.createElement('span'); s.className = 'mx-spine'; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); }
          reg(el, 'spine');
        });
        const cast = $$('.cast-member');
        cast.forEach((el, i) => { el.style.setProperty('--fan', (i - (cast.length - 1) / 2).toFixed(2)); reg(el, 'cast'); });
        $$('.credit-card').forEach((el) => reg(el, 'credit'));
        $$('.cat-rail').forEach((el) => reg(el, 'rail'));
        $$('.tga-rule').forEach((el) => reg(el, 'rule'));
        reg(d.getElementById('stage'), 'px', { speed: 0.22 });
        reg(d.querySelector('.hero-lockup'), 'px', { speed: 0.08 });
      }
      if (innerWidth < 760) $$('.nominee-card, .member-card').forEach((el) => reg(el, 'card'));
      $$('.poster-media:not(.poster-media--tbd) .poster-media__img, .clip-media__thumb').forEach((el) => { el.classList.add('mx-px-img'); reg(el, 'img'); });
      if (mediaIO) {
        let i = 0;
        $$(MEDIA).forEach((el) => {
          if (el.__mxMedia) return;
          el.__mxMedia = true; el.__mxIdx = i++;
          el.classList.add('mx-pre');
          mediaIO.observe(el);
        });
      }
    }
    if (FINE && !RM) {
      $$(TILT).forEach((el) => {
        if (el.querySelector(':scope > .mx-glare')) return;
        el.classList.add('mx-tilt');
        const g = d.createElement('span'); g.className = 'mx-glare'; g.setAttribute('aria-hidden', 'true');
        el.appendChild(g);
      });
    }
    scrollDirty = true;
  }
  let scanQueued = false;
  function queueScan() { if (scanQueued) return; scanQueued = true; requestAnimationFrame(() => { scanQueued = false; scan(); }); }

  ['ballotStage', 'catDetail', 'catRail', 'qaListContainer', 'qaMemberTabs'].forEach((id) => {
    const el = d.getElementById(id);
    if (el) new MutationObserver(queueScan).observe(el, { childList: true });
  });

  /* ---------- 7. micro: ripple, vote burst, badge bump ---------- */
  const RIPPLE = '.nominee-card, .member-card, .tga-card, .tga-btn, .rail-btn, .mode-tab, .cat-dot, .home-link, .social-tile, button';
  d.addEventListener('pointerdown', (e) => {
    if (RM || e.button !== 0) return;
    const el = e.target.closest && e.target.closest(RIPPLE);
    if (!el || el.disabled) return;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    let wrap = el.querySelector(':scope > .mx-rip');
    if (!wrap) { wrap = d.createElement('span'); wrap.className = 'mx-rip'; wrap.setAttribute('aria-hidden', 'true'); el.appendChild(wrap); }
    const r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
    const dot = d.createElement('span');
    dot.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    wrap.appendChild(dot);
    dot.animate([{ transform: 'scale(0)', opacity: 0.38 }, { transform: 'scale(1)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => dot.remove();
  }, { passive: true });

  function burst(x, y, card) {
    if (card) card.animate([{ boxShadow: '0 0 0 0 rgba(229,184,75,.6)' }, { boxShadow: '0 0 0 22px rgba(229,184,75,0)' }], { duration: 720, easing: 'cubic-bezier(.22,1,.36,1)' });
    if (RM) return;
    const colors = ['#f6dc8d', '#e5b84b', '#d49e2a', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      const p = d.createElement('span');
      p.className = 'mx-spark';
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.35, dist = 46 + Math.random() * 74, sz = 4 + Math.random() * 5;
      p.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${colors[i % 4]}`;
      d.body.appendChild(p);
      p.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist + 18}px)) scale(0)`, opacity: 0 }
      ], { duration: 640 + Math.random() * 260, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => p.remove();
    }
  }
  d.addEventListener('click', (e) => {
    const card = e.target.closest && e.target.closest('.nominee-card, .member-card');
    if (!card || e.target.closest('.clip-ext-link')) return;
    const x = e.clientX, y = e.clientY;
    requestAnimationFrame(() => { if (card.classList.contains('selected')) burst(x, y, card); });
  });

  ['voteProgressBadge', 'qaCountBadge', 'bottomProgressText'].forEach((id) => {
    const el = d.getElementById(id);
    if (!el || RM) return;
    let prev = el.textContent;
    new MutationObserver(() => {
      if (el.textContent === prev) return;
      prev = el.textContent;
      el.animate([{ scale: '1' }, { scale: '1.28' }, { scale: '1' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* ---------- boot ---------- */
  W.Motion = { vt, burst, rescan: queueScan, reduced: RM };
  scan();
  requestAnimationFrame(frame);
})();
