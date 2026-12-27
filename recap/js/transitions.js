/* 발굴단 GOTY 2026 — Apple Keynote-Grade 60fps GPU Compositor Transition, Kinetic Typography & Slot Odometer Engine
   Zero Gold Sweep Line · Silky Scale+Glide Depth Choreography · Instant Interrupt Safety */
(() => {
  'use strict';

  // Explicit ?rm=1 gates full reduced motion; Windows OS perf flags will never freeze OBS odometers or slide transitions
  const RM = new URLSearchParams(window.location.search).get('rm') === '1';
  if (RM) document.documentElement.classList.add('reduced-motion');

  /* 1. Word-by-word kinetic entrance wrapper (preserves explicit \n breaks) */
  function kineticWords(text, baseDelay = 75, step = 42) {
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

  function cancelActiveTransition(slides) {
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

  function runCutTransition({ slides, fromIdx, toIdx, dir, mode, onMidpoint, onEnterContent, onComplete }) {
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
    fromSlide.classList.add('is-exiting', 'is-transitioning');
    toSlide.classList.add('is-transitioning');
    onMidpoint();

    const isVertical = mode === 'curtain-up' || mode === 'shutter-vertical';
    const isIris = mode === 'iris-frame';

    let outKeyframes;
    let inKeyframes;
    let outDuration = 460;
    let inDuration = 660;
    let enterDelay = 115;

    if (isIris) {
      // Ceremonial Keynote breath-dissolve (Opening, Tension, Closing)
      outDuration = 500;
      inDuration = 720;
      enterDelay = 135;
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: 'translate3d(0, 0, 0) scale(0.972)', opacity: 0 },
      ];
      inKeyframes = [
        { transform: 'translate3d(0, 10px, 0) scale(1.018)', opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ];
    } else if (isVertical) {
      // Silky vertical depth lift (Charts, Q&A, Archival)
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(0, ${dir > 0 ? '-22px' : '22px'}, 0) scale(0.982)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(0, ${dir > 0 ? '28px' : '-28px'}, 0) scale(0.992)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ];
    } else {
      // Default Apple-style horizontal silky glide with subtle z-depth recess
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(${dir > 0 ? '-28px' : '28px'}, 0, 0) scale(0.98)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(${dir > 0 ? '36px' : '-36px'}, 0, 0) scale(0.992)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ];
    }

    const aOut = fromSlide.animate(outKeyframes, {
      duration: outDuration,
      easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      fill: 'forwards',
    });

    const aIn = toSlide.animate(inKeyframes, {
      duration: inDuration,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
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
      try {
        aOut.cancel();
      } catch (_) {}
      fromSlide.classList.remove('is-exiting', 'is-transitioning');
      toSlide.classList.remove('is-transitioning');
      fromSlide.style.transform = '';
      fromSlide.style.opacity = '';
      toSlide.style.transform = '';
      toSlide.style.opacity = '';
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
