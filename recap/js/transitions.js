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

  function runCutTransition({ slides, fromIdx, toIdx, dir, mode, onMidpoint, onComplete }) {
    cancelActiveTransition(slides);

    const fromSlide = fromIdx >= 0 ? slides[fromIdx] : null;
    const toSlide = slides[toIdx];
    const shutter = document.getElementById('cutShutter');

    if (RM || !fromSlide || fromIdx === toIdx) {
      onMidpoint();
      onComplete();
      return;
    }

    ensureShutterPool(shutter);
    setCuttingState(true);
    fromSlide.classList.add('is-exiting', 'is-transitioning');

    if (mode === 'slash-gold' && slashBands) {
      const aOut = fromSlide.animate(
        [
          { transform: 'scale(1)', opacity: 1 },
          { transform: `translate3d(${dir > 0 ? '-64px' : '64px'}, 0, 0) scale(0.95)`, opacity: 0.7 },
        ],
        { duration: 240, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
      );
      activeAnims.push(aOut);

      for (let i = 0; i < slashBands.length; i++) {
        const band = slashBands[i];
        band.classList.add('is-running');
        const anim = band.animate(
          [
            { transform: `skewX(-16deg) translate3d(${dir > 0 ? '-106%' : '106%'}, 0, 0)` },
            { transform: 'skewX(-16deg) translate3d(0%, 0, 0)', offset: 0.44 },
            { transform: 'skewX(-16deg) translate3d(0%, 0, 0)', offset: 0.56 },
            { transform: `skewX(-16deg) translate3d(${dir > 0 ? '106%' : '-106%'}, 0, 0)` },
          ],
          {
            duration: 460,
            delay: i * 24,
            easing: 'cubic-bezier(0.76, 0, 0.24, 1)',
            fill: 'forwards',
          }
        );
        activeAnims.push(anim);
      }

      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        toSlide.classList.add('is-transitioning');
        onMidpoint();
        const aIn = toSlide.animate(
          [
            { transform: `translate3d(${dir > 0 ? '48px' : '-48px'}, 0, 0) scale(1.045)`, opacity: 0.85 },
            { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          ],
          { duration: 360, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        );
        activeAnims.push(aIn);
      }, 215);

      pendingCleanupTimer = window.setTimeout(() => {
        pendingCleanupTimer = 0;
        activeAnims.forEach((a) => {
          try {
            a.cancel();
          } catch (_) {}
        });
        activeAnims = [];
        hideAllBands();
        fromSlide.classList.remove('is-exiting', 'is-transitioning');
        toSlide.classList.remove('is-transitioning');
        fromSlide.style.transform = '';
        fromSlide.style.opacity = '';
        toSlide.style.transform = '';
        toSlide.style.opacity = '';
        setCuttingState(false);
        onComplete();
      }, 590);
      return;
    }

    if (mode === 'shutter-vertical' && blindBands) {
      for (let i = 0; i < blindBands.length; i++) {
        const blind = blindBands[i];
        blind.classList.add('is-running');
        const anim = blind.animate(
          [
            { transform: `translate3d(0, ${dir > 0 ? '104%' : '-104%'}, 0)` },
            { transform: 'translate3d(0, 0%, 0)', offset: 0.44 },
            { transform: 'translate3d(0, 0%, 0)', offset: 0.56 },
            { transform: `translate3d(0, ${dir > 0 ? '-104%' : '104%'}, 0)` },
          ],
          {
            duration: 450,
            delay: i * 24,
            easing: 'cubic-bezier(0.72, 0, 0.24, 1)',
            fill: 'forwards',
          }
        );
        activeAnims.push(anim);
      }

      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        toSlide.classList.add('is-transitioning');
        onMidpoint();
        const aIn = toSlide.animate(
          [
            { transform: 'scale(1.038)', opacity: 0.9 },
            { transform: 'scale(1)', opacity: 1 },
          ],
          { duration: 350, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        );
        activeAnims.push(aIn);
      }, 210);

      pendingCleanupTimer = window.setTimeout(() => {
        pendingCleanupTimer = 0;
        activeAnims.forEach((a) => {
          try {
            a.cancel();
          } catch (_) {}
        });
        activeAnims = [];
        hideAllBands();
        fromSlide.classList.remove('is-exiting', 'is-transitioning');
        toSlide.classList.remove('is-transitioning');
        fromSlide.style.transform = '';
        fromSlide.style.opacity = '';
        toSlide.style.transform = '';
        toSlide.style.opacity = '';
        setCuttingState(false);
        onComplete();
      }, 575);
      return;
    }

    // Pure GPU transform + opacity kinetic cuts with depth & momentum
    toSlide.classList.add('is-transitioning');
    onMidpoint();

    let inKeyframes;
    let outKeyframes;
    let inDur = 440;
    let outDur = 340;

    if (mode === 'curtain-up') {
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(0, ${dir > 0 ? '-110px' : '110px'}, 0) scale(0.93)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(0, ${dir > 0 ? '130px' : '-130px'}, 0) scale(0.96)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ];
    } else if (mode === 'iris-frame') {
      outKeyframes = [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(0.89)', opacity: 0 },
      ];
      inKeyframes = [
        { transform: 'scale(1.09)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1 },
      ];
      if (irisRing) {
        irisRing.classList.add('is-running');
        const aRing = irisRing.animate(
          [
            { transform: 'translate3d(-50%, -50%, 0) scale(0.45)', opacity: 0.72 },
            { transform: 'translate3d(-50%, -50%, 0) scale(1.25)', opacity: 0 },
          ],
          { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }
        );
        activeAnims.push(aRing);
      }
    } else {
      // split-shear — energetic broadcast horizontal whip
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(${dir > 0 ? '-170px' : '170px'}, 0, 0) scale(0.935)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(${dir > 0 ? '180px' : '-180px'}, 0, 0) scale(1.025)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ];
    }

    const aOut = fromSlide.animate(outKeyframes, {
      duration: outDur,
      easing: 'cubic-bezier(0.36, 0, 0.2, 1)',
      fill: 'forwards',
    });
    const aIn = toSlide.animate(inKeyframes, {
      duration: inDur,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fill: 'forwards',
    });
    activeAnims.push(aOut, aIn);

    pendingCleanupTimer = window.setTimeout(() => {
      pendingCleanupTimer = 0;
      activeAnims.forEach((a) => {
        try {
          a.cancel();
        } catch (_) {}
      });
      activeAnims = [];
      hideAllBands();
      fromSlide.classList.remove('is-exiting', 'is-transitioning');
      toSlide.classList.remove('is-transitioning');
      fromSlide.style.transform = '';
      fromSlide.style.opacity = '';
      toSlide.style.transform = '';
      toSlide.style.opacity = '';
      transitioning = false;
      onComplete();
    }, 455);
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
