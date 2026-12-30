/* 발굴단 GOTY 2026 — Jitter-Free 60fps GPU Compositor Transition, Kinetic Typography & Slot Odometer Engine
   Zero Gold Sweep Line · Zero Scale Subpixel Snap · Pure Translate3d+Opacity Glide · Instant Interrupt Safety */
(() => {
  'use strict';

  // Explicit ?rm=1 gates full reduced motion; Windows OS perf flags will never freeze OBS odometers or slide transitions
  const RM = new URLSearchParams(window.location.search).get('rm') === '1';
  if (RM) document.documentElement.classList.add('reduced-motion');

  /* 1. Word-by-word kinetic entrance wrapper (preserves explicit \n breaks) */
  function kineticWords(text, baseDelay = 40, step = 28) {
    const lines = String(text || '').split('\n');
    let idx = 0;
    return lines
      .map((line) =>
        line
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((word) => {
            const d = baseDelay + idx * step;
            idx++;
            return `<span class="k-line"><span class="k-word" style="--d:${d}ms">${word}</span></span>`;
          })
          .join(' ')
      )
      .join('<br />');
  }

  /* 2. Mechanical vertical digit-wheel slot odometer (resting translate3d(0,0,0) = final value) */
  function createSlotOdometer(numValue, { baseDelay = 90, step = 36 } = {}) {
    const formatted = Number(numValue).toLocaleString('ko-KR');
    let col = 0;
    const parts = [...formatted].map((ch) => {
      if (ch < '0' || ch > '9') {
        return `<span class="slot-sep">${ch}</span>`;
      }
      const target = Number(ch);
      const totalSteps = 10 + target;
      const cells = [];
      for (let i = totalSteps; i >= 0; i--) {
        cells.push(`<i>${i % 10}</i>`);
      }
      const delay = baseDelay + col * step;
      col++;
      return `<span class="slot-digit" data-steps="${totalSteps}"><span class="slot-digit__strip" style="--d:${delay}ms">${cells.join('')}</span></span>`;
    });
    return `<span class="slot-odo" data-raw="${numValue}">${parts.join('')}</span>`;
  }

  function resetSlotOdometers(container) {
    if (RM || !container) return;
    container.querySelectorAll('.slot-digit').forEach((d) => {
      const steps = Number(d.dataset.steps || 0);
      const strip = d.querySelector('.slot-digit__strip');
      if (strip) {
        strip.style.transition = 'none';
        strip.style.transform = `translate3d(0, calc(-${steps} * var(--slot-h, 1.16em)), 0)`;
      }
    });
  }

  function fireSlotOdometers(container) {
    if (!container) return;
    if (RM) {
      container.querySelectorAll('.slot-digit__strip').forEach((strip) => {
        strip.style.transition = 'none';
        strip.style.transform = 'translate3d(0, 0, 0)';
      });
      return;
    }
    container.querySelectorAll('.slot-digit__strip').forEach((strip) => {
      strip.style.transition = '';
      strip.style.transform = 'translate3d(0, 0, 0)';
    });
  }

  /* 3. Interruptible Pure-GPU Apple Keynote-Grade Transition Engine (Zero Sweep Line) */
  let activeAnims = [];
  let pendingSwapTimer = 0;
  let transitioning = false;

  function isTransitioning() {
    return transitioning;
  }

  function setCuttingState(flag) {
    transitioning = flag;
    const st = document.getElementById('stage');
    if (st) st.classList.toggle('is-cutting', flag);
  }

  let cutGeneration = 0;
  function cancelActiveTransition(slides) {
    ++cutGeneration;
    if (pendingSwapTimer) {
      clearTimeout(pendingSwapTimer);
      pendingSwapTimer = 0;
    }
    activeAnims.forEach((a) => {
      try {
        a.cancel();
      } catch (_) {}
    });
    activeAnims = [];
    setCuttingState(false);
    slides.forEach((s) => {
      s.classList.remove('is-exiting', 'is-transitioning');
      s.style.transform = '';
      s.style.opacity = '';
    });
  }

  // Only /live/ supplies a tier. Keep the standalone recap's choreography below.
  function runLiveCut({ tier, shutterEl, onClimaxBeat, onEnterContent, onComplete, mode, dir }, from, to) {
    const token = ++cutGeneration;
    const animate = (el, frames, duration, easing = 'linear') => {
      const anim = el.animate(frames, { duration, easing, fill: 'both' });
      activeAnims.push(anim);
      return anim.finished;
    };
    const finish = () => {
      if (token !== cutGeneration) return;
      from.classList.remove('is-exiting');
      activeAnims.forEach((a) => a.cancel());
      activeAnims = [];
      setCuttingState(false);
      onComplete();
    };
    // Cancellation rejects finished. Never commit a stale reveal after a jump.
    const after = (promise, fn) => promise.then(() => {
      if (token === cutGeneration) fn();
    }, () => {});
    const vertical = mode === 'curtain-up' || mode === 'shutter-vertical';
    // Keep background steady and exit only content on left-safe vector (never positive X into OBS cam).
    const leave = (ms) => {
      const end = dir < 0 ? 'translate3d(0, 10px, 0)'
        : vertical ? 'translate3d(0, -12px, 0)' : 'translate3d(-14px, 0, 0)';
      [...from.children]
        .filter((el) => el.id !== 'stageCanvas' && el.id !== 'stageGrain')
        .forEach((el) => animate(el, [
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          { opacity: 0, transform: end },
        ], ms, 'cubic-bezier(0.4, 0, 1, 1)').catch(() => {}));
    };
    const enterAt = (ms) => {
      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        if (token === cutGeneration) onEnterContent?.();
      }, ms);
    };

    if (tier === 3) {
      from.classList.remove('is-exiting');
      const hold = animate(to, { opacity: [0, 0] }, 280);
      after(hold, () => {
        activeAnims.pop().cancel();
        const s = to.getBoundingClientRect();
        const m = (to.querySelector('.ls-winner-media') || to).getBoundingClientRect();
        const k = s.width / 1920 || 1;
        const t = (m.top - s.top) / k, r = (s.right - m.right) / k;
        const b = (s.bottom - m.bottom) / k, l = (m.left - m.left + (m.left - s.left)) / k;
        const hw = m.width / k / 2, hh = m.height / k / 2 - 1;
        const inset = (...v) => `inset(${v.map((n) => `${n.toFixed(1)}px`).join(' ')})`;
        // Center spark -> horizontal golden slit -> winner frame -> full broadcast stage
        const reveal = animate(to, [
          { clipPath: inset(t + hh, r + hw, b + hh, l + hw), easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
          { clipPath: inset(t + hh, r, b + hh, l), offset: 0.2, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
          { clipPath: inset(t, r, b, l), offset: 0.52, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { clipPath: inset(0, 0, 0, 0) },
        ], 1100);
        onClimaxBeat?.();
        onEnterContent?.();
        after(reveal, finish);
      });
      return;
    }

    if (tier === 2) {
      const ease = 'cubic-bezier(0.65, 0, 0.35, 1)';
      leave(360);
      const band = shutterEl?.querySelector('.cut-band');
      if (band) animate(band, [
        { transform: 'translateX(0) skewX(-14deg)' },
        { transform: 'translateX(480.67%) skewX(-14deg)' },
      ], 900, ease).catch(() => {});
      const wipe = animate(to, [
        { clipPath: 'polygon(0 0, -15% 0, -29.1% 100%, 0 100%)' },
        { clipPath: 'polygon(0 0, 129.1% 0, 115% 100%, 0 100%)' },
      ], 900, ease);
      enterAt(240);
      after(wipe, finish);
      return;
    }

    leave(200);
    const fade = animate(to, [
      { opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 },
    ], 480, 'ease-out');
    enterAt(140);
    after(fade, finish);
  }

  function runCutTransition(options) {
    const { slides, fromIdx, toIdx, dir, mode, onMidpoint, onEnterContent, onComplete, tier } = options;
    cancelActiveTransition(slides);

    const fromSlide = fromIdx >= 0 ? slides[fromIdx] : null;
    const toSlide = slides[toIdx];

    if (RM || !fromSlide || fromIdx === toIdx) {
      onMidpoint();
      if (onEnterContent) onEnterContent();
      onComplete();
      return;
    }

    setCuttingState(true);
    fromSlide.classList.add('is-exiting');
    onMidpoint();
    if (tier) return runLiveCut(options, fromSlide, toSlide);

    const isVertical = mode === 'curtain-up' || mode === 'shutter-vertical';
    const isIris = mode === 'iris-frame';

    let outKeyframes;
    let inKeyframes;
    let outDuration = 360;
    let inDuration = 480;
    let enterDelay = 45;

    if (isIris) {
      // Serene Keynote cross-dissolve (Opening, Tension, Closing — zero scale snap)
      outDuration = 400;
      inDuration = 520;
      enterDelay = 55;
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: 'translate3d(0, 0, 0)', opacity: 0 },
      ];
      inKeyframes = [
        { transform: 'translate3d(0, 10px, 0)', opacity: 0 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ];
    } else if (isVertical) {
      // Silky vertical lift (Charts, Q&A, Archival — pure integer translate3d + opacity)
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: `translate3d(0, ${dir > 0 ? '-18px' : '18px'}, 0)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(0, ${dir > 0 ? '22px' : '-22px'}, 0)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ];
    } else {
      // Default Apple-style horizontal silky glide (pure translate3d + opacity, zero scale jitter)
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: `translate3d(${dir > 0 ? '-22px' : '22px'}, 0, 0)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(${dir > 0 ? '28px' : '-28px'}, 0, 0)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ];
    }

    const aOut = fromSlide.animate(outKeyframes, {
      duration: outDuration,
      easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      fill: 'forwards',
    });

    const aIn = toSlide.animate(inKeyframes, {
      duration: inDuration,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'none',
    });
    activeAnims.push(aOut, aIn);

    if (onEnterContent) {
      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        onEnterContent();
      }, enterDelay);
    }

    const myAnims = [aOut, aIn];
    Promise.allSettled(myAnims.map((a) => a.finished)).then(() => {
      if (activeAnims.length === 0 || activeAnims[0] !== aOut) return;
      activeAnims = [];
      fromSlide.classList.remove('is-exiting', 'is-transitioning');
      toSlide.classList.remove('is-transitioning');
      try {
        aOut.cancel();
      } catch (_) {}
      fromSlide.style.transform = '';
      fromSlide.style.opacity = '';
      setCuttingState(false);
      onComplete();
    });
  }

  window.RecapKinetic = {
    RM,
    kineticWords,
    createSlotOdometer,
    resetSlotOdometers,
    fireSlotOdometers,
    runCutTransition,
    cancelActiveTransition,
    isTransitioning,
  };
})();
