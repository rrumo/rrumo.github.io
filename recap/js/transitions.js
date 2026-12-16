/* 발굴단 GOTY 2026 리캡 — Alive GPU Compositor Cut Engine, Kinetic Typography & Zero-Clip Slot Odometers */
(() => {
  'use strict';

  // Honor explicit ?rm=1 for reduced motion; do not let Windows RDP/perf OS flag kill OBS broadcast motion
  const RM = new URLSearchParams(window.location.search).get('rm') === '1';
  if (RM) document.documentElement.classList.add('reduced-motion');

  /* 1. Word-by-word kinetic spring wrapper (preserves intentional \n line breaks!) */
  function kineticWords(text, baseDelay = 55, step = 38) {
    const lines = String(text).split('\n');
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

  /* 2. Mechanical vertical digit-wheel slot odometer */
  function createSlotOdometer(numValue, { baseDelay = 85, step = 34 } = {}) {
    const formatted = Number(numValue).toLocaleString('ko-KR');
    let col = 0;
    const parts = [...formatted].map((ch) => {
      if (ch < '0' || ch > '9') {
        return `<span class="slot-sep">${ch}</span>`;
      }
      const target = Number(ch);
      // Put final target digit at index 0 (translateY(0) = resting state!), spin up from -totalSteps -> 0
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

  /* 3. Pre-allocated GPU Shutter & Broadcast Flash Pool (0 DOM allocations during transitions) */
  let slashBands = null;
  let blindBands = null;
  let irisRing = null;

  function ensureShutterPool(shutter) {
    if (!shutter || (slashBands && blindBands && irisRing)) return;
    const slashColors = ['#e5b84b', '#0b0a08', '#f5d67b', '#070709'];
    slashBands = [];
    for (let i = 0; i < 4; i++) {
      const band = document.createElement('div');
      band.className = 'cut-band';
      band.style.cssText = `left:-240px;top:${i * 270}px;width:2400px;height:276px;background:${slashColors[i]};`;
      shutter.appendChild(band);
      slashBands.push(band);
    }
    blindBands = [];
    const cols = 5;
    const w = Math.ceil(1920 / cols) + 4;
    for (let i = 0; i < cols; i++) {
      const blind = document.createElement('div');
      blind.className = 'cut-band';
      const bg = i % 2 === 0 ? '#e5b84b' : '#0c0b09';
      blind.style.cssText = `left:${i * 384 - 2}px;top:0;width:${w}px;height:1080px;background:${bg};`;
      shutter.appendChild(blind);
      blindBands.push(blind);
    }
    irisRing = document.createElement('div');
    irisRing.className = 'cut-iris-ring';
    shutter.appendChild(irisRing);
  }

  function hideAllBands() {
    if (slashBands) slashBands.forEach((b) => b.classList.remove('is-running'));
    if (blindBands) blindBands.forEach((b) => b.classList.remove('is-running'));
    if (irisRing) irisRing.classList.remove('is-running');
  }

  /* 4. Interruptible 5-Mode High-Energy GPU-Compositor Transition Engine */
  let activeAnims = [];
  let pendingSwapTimer = 0;
  let pendingCleanupTimer = 0;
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
    if (pendingCleanupTimer) {
      clearTimeout(pendingCleanupTimer);
      pendingCleanupTimer = 0;
    }
    activeAnims.forEach((a) => {
      try {
        a.cancel();
      } catch (_) {}
    });
    activeAnims = [];
    setCuttingState(false);
    hideAllBands();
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

    // Pure GPU compositor translate3d + opacity glide (zero scale/skew re-rasterization, zero shutter jank)
    const vertical = mode === 'curtain-up' || mode === 'shutter-vertical';
    const shiftOut = vertical
      ? `translate3d(0, ${dir > 0 ? '-48px' : '48px'}, 0)`
      : `translate3d(${dir > 0 ? '-72px' : '72px'}, 0, 0)`;
    const shiftIn = vertical
      ? `translate3d(0, ${dir > 0 ? '56px' : '-56px'}, 0)`
      : `translate3d(${dir > 0 ? '72px' : '-72px'}, 0, 0)`;

    const aOut = fromSlide.animate(
      [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: shiftOut, opacity: 0 },
      ],
      { duration: 240, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
    );

    const aIn = toSlide.animate(
      [
        { transform: shiftIn, opacity: 0 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
      ],
      { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
    );
    activeAnims.push(aOut, aIn);

    if (onEnterContent) {
      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        onEnterContent();
      }, 90);
    }

    const myAnims = [aOut, aIn];
    Promise.allSettled(myAnims.map((a) => a.finished)).then(() => {
      if (activeAnims.length === 0 || activeAnims[0] !== aOut) return;
      activeAnims = [];
      try {
        aOut.cancel();
      } catch (_) {}
      hideAllBands();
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
