/* 발굴단 GOTY 2026 리캡 — Alive 60fps OBS Stage Controller, Direct-Manipulation Swipe & Celebratory Ambient Engine */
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
  let stageScale = 1;
  function fitStage() {
    stageScale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = `translate3d(-50%, -50%, 0) scale(${stageScale.toFixed(6)})`;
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

  // 4. Smart Adjacent Slide Image Pre-decoder (zero synchronous JPEG/PNG decode jank on slide switch)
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
    const schedule = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 120));
    schedule(() => {
      warmSlideImages(idx + 1);
      warmSlideImages(idx + 2);
      warmSlideImages(idx - 1);
    });
  }

  // 5. Slide Navigation & Zero-Reflow Kinetic Choreography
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

  function enterSlideContent(slide, idx) {
    cancelPendingEnter();
    slide.classList.remove('is-entered');
    K.resetSlotOdometers(slide);

    // Replay Slide 04 SVG spline draw-in when entering Slide 04 (index 3)
    if (idx === 3) {
      const waveSvg = document.getElementById('s04WaveSvg');
      if (waveSvg && typeof waveSvg._replayWave === 'function') {
        waveSvg._replayWave();
      }
    }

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
      enterSlideContent(nextSlide, nextIdx);
      return;
    }

    K.runCutTransition({
      slides,
      fromIdx: prevIdx,
      toIdx: nextIdx,
      dir,
      mode: cutMode,
      onMidpoint: () => {
        cancelPendingEnter();
        nextSlide.classList.remove('is-entered');
        K.resetSlotOdometers(nextSlide);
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
      },
      onEnterContent: () => {
        enterSlideContent(nextSlide, nextIdx);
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
    if (currentIdx >= 0) enterSlideContent(slides[currentIdx], currentIdx);
  }

  // Deterministic QA helper: jump instantly & settle all CSS transitions / odometers / SVG line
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
    const waveLine = s.querySelector('#s04WaveLine');
    if (waveLine) {
      waveLine.style.transition = 'none';
      waveLine.style.strokeDashoffset = '0';
    }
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

  // Wheel navigation with cooldown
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

  // 6. Apple Fluid Direct-Manipulation Horizontal Swipe with Rubber-Banding & Velocity Projection
  function rubberband(overshoot, dimension, constant = 0.42) {
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
  }

  let dragActive = false;
  let dragStartX = 0;
  let dragLastX = 0;
  let dragLastT = 0;
  let dragVel = 0;
  let dragCommitted = false;

  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, .s04-bar') || K.isTransitioning()) return;
    dragActive = true;
    dragCommitted = false;
    dragStartX = e.clientX;
    dragLastX = e.clientX;
    dragLastT = performance.now();
    dragVel = 0;
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!dragActive || K.RM) return;
      const now = performance.now();
      const dt = Math.max(8, now - dragLastT);
      const vx = ((e.clientX - dragLastX) / dt) * 1000;
      dragVel = dragVel * 0.45 + vx * 0.55;
      dragLastX = e.clientX;
      dragLastT = now;

      const rawDx = (e.clientX - dragStartX) / Math.max(0.25, stageScale);
      if (!dragCommitted && Math.abs(rawDx) > 14) {
        dragCommitted = true;
      }
      if (!dragCommitted) return;

      const slide = slides[currentIdx];
      if (!slide) return;
      const atEdge = (currentIdx === 0 && rawDx > 0) || (currentIdx === COUNT - 1 && rawDx < 0);
      const offset = atEdge ? rubberband(rawDx, 320, 0.35) : rubberband(rawDx, 960, 0.52);
      slide.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
    },
    { passive: true }
  );

  function finishDrag(e) {
    if (!dragActive) return;
    dragActive = false;
    const rawDx = (e.clientX - dragStartX) / Math.max(0.25, stageScale);
    // Apple momentum projection: projected = current + (v / 1000) * d / (1 - d)
    const projected = rawDx + (dragVel / 1000) * 0.16;
    const slide = slides[currentIdx];

    if (projected < -140 && currentIdx < COUNT - 1) {
      if (slide) slide.style.transform = '';
      next();
      return;
    }
    if (projected > 140 && currentIdx > 0) {
      if (slide) slide.style.transform = '';
      prev();
      return;
    }

    // Spring-snap back cleanly if swipe did not cross threshold
    if (slide && dragCommitted && !K.RM) {
      const currentTransform = slide.style.transform || 'translate3d(0, 0, 0)';
      const snap = slide.animate(
        [
          { transform: currentTransform },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
      snap.onfinish = () => {
        slide.style.transform = '';
      };
    } else if (slide) {
      slide.style.transform = '';
    }
  }

  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  // 7. Subtle Damped Pointer Parallax for Slide 01 Static Front-Facing Trophy
  const coverTrophyStage = document.getElementById('coverTrophyStage');
  if (coverTrophyStage && !K.RM) {
    coverTrophyStage.addEventListener('pointermove', (e) => {
      const r = coverTrophyStage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      coverTrophyStage.style.setProperty('--tx', `${(nx * 14).toFixed(1)}px`);
      coverTrophyStage.style.setProperty('--ty', `${(ny * 10).toFixed(1)}px`);
    });
    coverTrophyStage.addEventListener('pointerleave', () => {
      coverTrophyStage.style.setProperty('--tx', '0px');
      coverTrophyStage.style.setProperty('--ty', '0px');
    });
  }

  // 8. Lightweight 960x540 Ambient Gold Dust & Finale Celebratory Embers (30fps, pauses during cuts & light slides)
  const canvas = document.getElementById('stageCanvas');
  const ctx = canvas.getContext('2d');
  const CW = 960;
  const CH = 540;
  const motes = Array.from({ length: 36 }, (_, i) => ({
    x: (i * 97) % CW,
    y: (i * 149) % CH,
    r: 0.9 + (i % 4) * 0.48,
    vx: 0.14 + (i % 5) * 0.05,
    vy: -0.18 - (i % 4) * 0.07,
    phase: i * 0.7,
    a: 0.18 + (i % 6) * 0.06,
    warm: i % 3 === 0,
  }));

  let lastDustTick = 0;
  let dustClearedOnLight = false;
  let rafId = 0;

  function tick(ts) {
    rafId = 0;
    if (document.hidden) return;

    if (!K.RM && !K.isTransitioning()) {
      const surface = stage.dataset.surface;
      if (surface === 'obsidian') {
        dustClearedOnLight = false;
        if (ts - lastDustTick > 33) {
          lastDustTick = ts;
          const isFinale = currentIdx === COUNT - 1;
          const activeCount = isFinale ? 36 : 24;
          const speedMul = isFinale ? 1.45 : 1;
          ctx.clearRect(0, 0, CW, CH);
          const tSec = ts * 0.001;
          for (let i = 0; i < activeCount; i++) {
            const m = motes[i];
            m.x = (m.x + (m.vx + Math.sin(tSec + m.phase) * 0.14) * speedMul + CW) % CW;
            m.y = (m.y + m.vy * speedMul + CH) % CH;
            const twinkle = 0.65 + 0.35 * Math.sin(tSec * 2.1 + m.phase);
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r * (isFinale ? 1.15 : 1), 0, Math.PI * 2);
            ctx.fillStyle = m.warm
              ? `rgba(245, 214, 123, ${(m.a * twinkle).toFixed(3)})`
              : `rgba(229, 184, 75, ${(m.a * twinkle).toFixed(3)})`;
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

  // Boot slide 0 immediately
  goTo(0, { instant: true });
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
