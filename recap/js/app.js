/* 발굴단 GOTY 2026 리캡 — Smooth 60fps OBS Stage Controller, Progressive Preloader & 3D Trophy Turntable */
(() => {
  'use strict';

  const K = window.RecapKinetic;
  const stage = document.getElementById('stage');
  const deckEl = document.getElementById('slidesDeck');
  const railEl = document.getElementById('storyRail');

  // 1. Build all 15 slides & segmented top rail
  window.RecapRenderer.buildAllSlides(deckEl);
  const slides = [...deckEl.querySelectorAll('.slide')];
  const COUNT = slides.length;

  railEl.innerHTML = slides
    .map(
      (s, i) => `
      <button type="button" class="story-seg" data-go="${i}" aria-label="${i + 1}. ${s.getAttribute('aria-label') || ''}">
        <span class="story-seg__track"><span class="story-seg__fill"></span></span>
      </button>
    `
    )
    .join('');
  const segs = [...railEl.querySelectorAll('.story-seg')];

  // Pure OBS clean mode via URL (?obs=1 or ?clean=1)
  const params = new URLSearchParams(window.location.search);
  if (params.get('obs') === '1' || params.get('clean') === '1') {
    document.body.classList.add('obs-clean');
  }

  // 2. Exact 1920x1080 centered viewport scaling (1:1 pixel-exact on 1080p OBS)
  function fitStage() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = `translate3d(-50%, -50%, 0) scale(${s.toFixed(6)})`;
  }
  window.addEventListener('resize', fitStage, { passive: true });
  fitStage();

  // 3. Auto-hide mouse cursor after 1.8s idle for clean OBS fullscreen capture
  let cursorTimer = 0;
  function pokeCursor() {
    document.body.classList.remove('cursor-idle');
    clearTimeout(cursorTimer);
    cursorTimer = window.setTimeout(() => {
      document.body.classList.add('cursor-idle');
    }, 1800);
  }
  window.addEventListener('pointermove', pokeCursor, { passive: true });
  window.addEventListener('pointerdown', pokeCursor, { passive: true });
  pokeCursor();

  // 4. Progressive 24-frame 3D Gold Trophy loader (frame 0 immediately, frames 1-23 after first paint!)
  const coverCanvas = document.getElementById('coverTrophyCanvas');
  const finaleCanvas = document.getElementById('finaleTrophyCanvas');
  const coverCtx = coverCanvas ? coverCanvas.getContext('2d') : null;
  const finaleCtx = finaleCanvas ? finaleCanvas.getContext('2d') : null;

  const trophyBitmaps = new Array(24).fill(null);

  function drawTrophySource(src, targetCtx) {
    if (!src || !targetCtx) return;
    targetCtx.clearRect(0, 0, 680, 680);
    targetCtx.drawImage(src, 0, 0, 680, 680);
  }

  function loadTrophyFrame(i, onReady) {
    const im = new Image();
    im.decoding = 'async';
    im.src = `assets/trophy/tt_${String(i).padStart(2, '0')}.webp`;
    const finish = () => {
      if (typeof createImageBitmap === 'function') {
        createImageBitmap(im)
          .then((bmp) => {
            trophyBitmaps[i] = bmp;
            if (onReady) onReady(bmp);
          })
          .catch(() => {
            trophyBitmaps[i] = im;
            if (onReady) onReady(im);
          });
      } else {
        trophyBitmaps[i] = im;
        if (onReady) onReady(im);
      }
    };
    im.addEventListener('load', finish, { once: true });
    if (im.complete && im.naturalWidth > 0) finish();
  }

  // Load frame 0 right away for instant crisp Cover trophy
  loadTrophyFrame(0, (src) => {
    drawTrophySource(src, coverCtx);
    drawTrophySource(src, finaleCtx);
  });

  // Stagger frames 1..23 after initial render so page boot has zero decode spike
  let trophyPreloadStarted = false;
  function startTrophyPreload() {
    if (trophyPreloadStarted || K.RM) return;
    trophyPreloadStarted = true;
    let idx = 1;
    function loadNextBatch() {
      const end = Math.min(24, idx + 4);
      for (; idx < end; idx++) {
        loadTrophyFrame(idx);
      }
      if (idx < 24) {
        window.setTimeout(loadNextBatch, 90);
      }
    }
    window.setTimeout(loadNextBatch, 220);
  }

  // 5. Smart Adjacent Slide Image Pre-decoder (zero synchronous JPEG decode jank on slide switch)
  const warmedSlides = new Set();
  function warmSlideImages(idx) {
    if (idx < 0 || idx >= COUNT || warmedSlides.has(idx)) return;
    warmedSlides.add(idx);
    const s = slides[idx];
    if (!s) return;
    s.querySelectorAll('img').forEach((img) => {
      img.loading = 'eager';
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }

  function warmAround(idx) {
    warmSlideImages(idx);
    const schedule = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 140));
    schedule(() => {
      warmSlideImages(idx + 1);
      warmSlideImages(idx + 2);
      warmSlideImages(idx - 1);
    });
  }

  // 6. Slide Navigation & Zero-Reflow Kinetic Choreography
  let currentIdx = -1;
  let enterRaf1 = 0;
  let enterRaf2 = 0;

  function cancelPendingEnter() {
    if (enterRaf1) {
      cancelAnimationFrame(enterRaf1);
      enterRaf1 = 0;
    }
    if (enterRaf2) {
      cancelAnimationFrame(enterRaf2);
      enterRaf2 = 0;
    }
  }

  function enterSlideContent(slide) {
    cancelPendingEnter();
    slide.classList.remove('is-entered');
    K.resetSlotOdometers(slide);
    // Double-rAF hands style state to compositor cleanly without a forced synchronous offsetHeight reflow
    enterRaf1 = requestAnimationFrame(() => {
      enterRaf1 = 0;
      enterRaf2 = requestAnimationFrame(() => {
        enterRaf2 = 0;
        slide.classList.add('is-entered');
        K.fireSlotOdometers(slide);
      });
    });
  }

  function updateRailAndSurface(idx) {
    const slide = slides[idx];
    stage.dataset.surface = slide.dataset.surface || 'obsidian';
    segs.forEach((seg, i) => {
      seg.classList.toggle('is-past', i < idx);
      seg.classList.toggle('is-active', i === idx);
    });
  }

  function goTo(targetIdx, { instant = false } = {}) {
    const nextIdx = Math.max(0, Math.min(COUNT - 1, targetIdx));
    if (nextIdx === currentIdx && !instant) return;

    const prevIdx = currentIdx;
    const dir = nextIdx >= prevIdx ? 1 : -1;
    const nextSlide = slides[nextIdx];
    const cutMode = instant ? 'none' : nextSlide.dataset.cut || 'split-shear';

    currentIdx = nextIdx;
    warmAround(nextIdx);

    if (instant || prevIdx < 0) {
      cancelPendingEnter();
      K.cancelActiveTransition(slides);
      slides.forEach((s, i) => {
        s.classList.toggle('is-active', i === nextIdx);
        if (i !== nextIdx) s.classList.remove('is-entered');
      });
      updateRailAndSurface(nextIdx);
      enterSlideContent(nextSlide);
      return;
    }

    K.runCutTransition({
      slides,
      fromIdx: prevIdx,
      toIdx: nextIdx,
      dir,
      mode: cutMode,
      onMidpoint: () => {
        slides.forEach((s, i) => {
          if (i === nextIdx) {
            s.classList.add('is-active');
          } else if (i !== prevIdx) {
            s.classList.remove('is-active', 'is-entered');
          } else {
            s.classList.remove('is-active');
          }
        });
        updateRailAndSurface(nextIdx);
        enterSlideContent(nextSlide);
      },
      onComplete: () => {
        slides.forEach((s, i) => {
          if (i !== currentIdx) s.classList.remove('is-active', 'is-entered', 'is-exiting', 'is-transitioning');
        });
      },
    });
  }

  function next() {
    if (currentIdx < COUNT - 1) goTo(currentIdx + 1);
  }
  function prev() {
    if (currentIdx > 0) goTo(currentIdx - 1);
  }
  function replay() {
    if (currentIdx >= 0) enterSlideContent(slides[currentIdx]);
  }

  // Deterministic QA helper: jump instantly & settle all CSS transitions / odometers
  function settleAll(idx) {
    if (typeof idx === 'number') goTo(idx, { instant: true });
    cancelPendingEnter();
    const s = slides[currentIdx];
    if (!s) return;
    s.classList.add('is-active', 'is-entered');
    s.querySelectorAll('.slot-digit__strip').forEach((strip) => {
      strip.style.transition = 'none';
      strip.style.transform = 'translate3d(0, 0, 0)';
    });
  }

  // Wire rail & invisible edge hotzones
  railEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-go]');
    if (btn) goTo(Number(btn.dataset.go));
  });
  document.getElementById('prevZone').addEventListener('click', prev);
  document.getElementById('nextZone').addEventListener('click', next);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      prev();
    } else if (e.key === 'Home') {
      e.preventDefault();
      goTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(COUNT - 1);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      replay();
    } else if (e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      document.body.classList.toggle('obs-clean');
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    }
  });

  // Wheel & pointer swipe navigation with cooldown / velocity threshold
  let lastWheelAt = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      const now = performance.now();
      if (now - lastWheelAt < 380) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 28) return;
      lastWheelAt = now;
      if (delta > 0) next();
      else prev();
    },
    { passive: true }
  );

  let dragStartX = null;
  let dragStartT = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, .s04-bar')) return;
    dragStartX = e.clientX;
    dragStartT = performance.now();
  });
  window.addEventListener('pointerup', (e) => {
    if (dragStartX === null) return;
    const dx = e.clientX - dragStartX;
    const dt = Math.max(16, performance.now() - dragStartT);
    const vx = (dx / dt) * 1000;
    dragStartX = null;
    if (dx < -70 || vx < -420) next();
    else if (dx > 70 || vx > 420) prev();
  });

  // 7. Lightweight 960x540 Ambient Gold Dust (30fps, pauses during transitions & light slides) + 3D Trophy Loop
  const canvas = document.getElementById('stageCanvas');
  const ctx = canvas.getContext('2d');
  const CW = 960;
  const CH = 540;
  const motes = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 107) % CW,
    y: (i * 151) % CH,
    r: 0.8 + (i % 3) * 0.45,
    vx: 0.16 + (i % 5) * 0.05,
    vy: -0.12 - (i % 4) * 0.04,
    a: 0.16 + (i % 6) * 0.05,
  }));

  let trophyFrame = 0;
  let lastTrophyTick = 0;
  let lastDustTick = 0;
  let dustClearedOnLight = false;
  let rafId = 0;

  function tick(ts) {
    rafId = 0;
    if (document.hidden) return;

    if (!K.RM && !K.isTransitioning()) {
      // Rotate 3D Trophy on Slide 1 or Slide 15 via decoded ImageBitmap blits
      if ((currentIdx === 0 || currentIdx === COUNT - 1) && ts - lastTrophyTick > 80) {
        lastTrophyTick = ts;
        trophyFrame = (trophyFrame + 1) % 24;
        const src = trophyBitmaps[trophyFrame];
        const tCtx = currentIdx === 0 ? coverCtx : finaleCtx;
        if (src && tCtx) {
          drawTrophySource(src, tCtx);
        }
      }

      // Draw subtle golden dust only on dark obsidian slides at ~30fps
      const surface = stage.dataset.surface;
      if (surface === 'obsidian') {
        dustClearedOnLight = false;
        if (ts - lastDustTick > 33) {
          lastDustTick = ts;
          ctx.clearRect(0, 0, CW, CH);
          for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            m.x = (m.x + m.vx + CW) % CW;
            m.y = (m.y + m.vy + CH) % CH;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(229, 184, 75, ${m.a})`;
            ctx.fill();
          }
        }
      } else if (!dustClearedOnLight) {
        ctx.clearRect(0, 0, CW, CH);
        dustClearedOnLight = true;
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  });

  // Boot slide 0 immediately, then stagger trophy frames + remaining thumbnails smoothly
  goTo(0, { instant: true });
  startTrophyPreload();
  rafId = requestAnimationFrame(tick);

  window.RecapOBS = {
    goTo,
    next,
    prev,
    replay,
    settleAll,
    getIndex: () => currentIdx,
    getCount: () => COUNT,
  };
})();
