/* 발굴단 GOTY 2026 — Lean 60fps GPU Compositor Transition, Kinetic Typography & Slot Odometer Engine */
(() => {
  'use strict';

  // Explicit ?rm=1 gates full reduced motion; Windows OS perf flags will never freeze OBS odometers or slide cuts
  const RM = new URLSearchParams(window.location.search).get('rm') === '1';
  if (RM) document.documentElement.classList.add('reduced-motion');

  /* 1. Word-by-word kinetic entrance wrapper (preserves explicit \n breaks) */
  function kineticWords(text, baseDelay = 48, step = 34) {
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
  function createSlotOdometer(numValue, { baseDelay = 75, step = 32 } = {}) {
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
        strip.style.transform = `translate3d(0, calc(-${steps} * var(--slot-h, 1.14em)), 0)`;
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

  /* 3. Single pre-allocated 6px gold sweep line for chapter cuts (zero DOM allocation) */
  let goldSweepEl = null;
  function getGoldSweep() {
    if (goldSweepEl && goldSweepEl.isConnected) return goldSweepEl;
    const shutter = document.getElementById('cutShutter');
    if (!shutter) return null;
    goldSweepEl = document.createElement('div');
    goldSweepEl.className = 'cut-gold-sweep';
    shutter.appendChild(goldSweepEl);
    return goldSweepEl;
  }

  /* 4. Interruptible Pure-GPU Broadcast Transition Engine */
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

    const vertical = mode === 'curtain-up' || mode === 'shutter-vertical';
    const isChapterGold = mode === 'slash-gold';
    const shiftOut = vertical
      ? `translate3d(0, ${dir > 0 ? '-44px' : '44px'}, 0)`
      : `translate3d(${dir > 0 ? '-64px' : '64px'}, 0, 0)`;
    const shiftIn = vertical
      ? `translate3d(0, ${dir > 0 ? '48px' : '-48px'}, 0)`
      : `translate3d(${dir > 0 ? '64px' : '-64px'}, 0, 0)`;

    const aOut = fromSlide.animate(
      [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: shiftOut, opacity: 0 },
      ],
      { duration: 220, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
    );

    const aIn = toSlide.animate(
      [
        { transform: shiftIn, opacity: 0 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ],
      { duration: 290, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
    );
    activeAnims.push(aOut, aIn);

    if (isChapterGold) {
      const sweep = getGoldSweep();
      if (sweep) {
        const startX = dir > 0 ? '-12px' : '1932px';
        const endX = dir > 0 ? '1932px' : '-12px';
        const aSweep = sweep.animate(
          [
            { transform: `translate3d(${startX}, 0, 0)`, opacity: 0.9 },
            { transform: `translate3d(${endX}, 0, 0)`, opacity: 0 },
          ],
          { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
        );
        activeAnims.push(aSweep);
      }
    }

    if (onEnterContent) {
      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        onEnterContent();
      }, 80);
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
