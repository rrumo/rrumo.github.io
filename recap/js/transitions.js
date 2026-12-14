/* 발굴단 GOTY 2026 리캡 — GPU Compositor-Only Cut Engine, Elastic Type & Zero-Clip Slot Odometers */
(() => {
  'use strict';

  // Honor explicit ?rm=1 for reduced motion; do not let Windows RDP/perf OS flag kill OBS broadcast motion
  const RM = new URLSearchParams(window.location.search).get('rm') === '1';
  if (RM) document.documentElement.classList.add('reduced-motion');

  /* 1. Word-by-word kinetic spring wrapper */
  function kineticWords(text, baseDelay = 60, step = 42) {
    const tokens = String(text).trim().split(/\s+/);
    return tokens
      .map(
        (word, idx) =>
          `<span class="k-line"><span class="k-word" style="--d:${baseDelay + idx * step}ms">${word}</span></span>`
      )
      .join(' ');
  }

  /* 2. Mechanical vertical digit-wheel slot odometer */
  function createSlotOdometer(numValue, { baseDelay = 90, step = 36 } = {}) {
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

  /* 3. Pre-allocated GPU Shutter Pool (0 DOM allocations during transitions) */
  let slashBands = null;
  let blindBands = null;

  function ensureShutterPool(shutter) {
    if (!shutter || (slashBands && blindBands)) return;
    const slashColors = ['#e5b84b', '#0b0a08', '#f5d67b', '#070709'];
    slashBands = [];
    for (let i = 0; i < 4; i++) {
      const band = document.createElement('div');
      band.className = 'cut-band';
      band.style.cssText = `left:-220px;top:${i * 270}px;width:2360px;height:274px;background:${slashColors[i]};`;
      shutter.appendChild(band);
      slashBands.push(band);
    }
    blindBands = [];
    const cols = 5;
    const w = Math.ceil(1920 / cols) + 2;
    for (let i = 0; i < cols; i++) {
      const blind = document.createElement('div');
      blind.className = 'cut-band';
      const bg = i % 2 === 0 ? '#e5b84b' : '#0c0b09';
      blind.style.cssText = `left:${i * 384}px;top:0;width:${w}px;height:1080px;background:${bg};`;
      shutter.appendChild(blind);
      blindBands.push(blind);
    }
  }

  function hideAllBands() {
    if (slashBands) slashBands.forEach((b) => b.classList.remove('is-running'));
    if (blindBands) blindBands.forEach((b) => b.classList.remove('is-running'));
  }

  /* 4. Interruptible 5-Mode GPU-Compositor Transition Engine (Zero clip-path repaints!) */
  let activeAnims = [];
  let pendingSwapTimer = 0;
  let pendingCleanupTimer = 0;
  let transitioning = false;

  function isTransitioning() {
    return transitioning;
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
    transitioning = false;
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
    transitioning = true;
    fromSlide.classList.add('is-exiting', 'is-transitioning');

    if (mode === 'slash-gold' && slashBands) {
      for (let i = 0; i < slashBands.length; i++) {
        const band = slashBands[i];
        band.classList.add('is-running');
        const anim = band.animate(
          [
            { transform: `skewX(-16deg) translate3d(${dir > 0 ? '-105%' : '105%'}, 0, 0)` },
            { transform: 'skewX(-16deg) translate3d(0%, 0, 0)', offset: 0.45 },
            { transform: 'skewX(-16deg) translate3d(0%, 0, 0)', offset: 0.55 },
            { transform: `skewX(-16deg) translate3d(${dir > 0 ? '105%' : '-105%'}, 0, 0)` },
          ],
          {
            duration: 460,
            delay: i * 22,
            easing: 'cubic-bezier(0.76, 0, 0.24, 1)',
            fill: 'forwards',
          }
        );
        activeAnims.push(anim);
      }
      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        onMidpoint();
      }, 220);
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
        transitioning = false;
        onComplete();
      }, 550);
      return;
    }

    if (mode === 'shutter-vertical' && blindBands) {
      for (let i = 0; i < blindBands.length; i++) {
        const blind = blindBands[i];
        blind.classList.add('is-running');
        const anim = blind.animate(
          [
            { transform: 'translate3d(0, 102%, 0)' },
            { transform: 'translate3d(0, 0%, 0)', offset: 0.45 },
            { transform: 'translate3d(0, 0%, 0)', offset: 0.55 },
            { transform: 'translate3d(0, -102%, 0)' },
          ],
          {
            duration: 440,
            delay: i * 20,
            easing: 'cubic-bezier(0.72, 0, 0.24, 1)',
            fill: 'forwards',
          }
        );
        activeAnims.push(anim);
      }
      pendingSwapTimer = window.setTimeout(() => {
        pendingSwapTimer = 0;
        onMidpoint();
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
        transitioning = false;
        onComplete();
      }, 530);
      return;
    }

    // Pure GPU transform + opacity cross-cuts (curtain-up, iris-frame, split-shear)
    toSlide.classList.add('is-transitioning');
    onMidpoint();

    let inKeyframes;
    let outKeyframes;

    if (mode === 'curtain-up') {
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(0, ${dir > 0 ? '-52px' : '52px'}, 0) scale(0.965)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(0, ${dir > 0 ? '68px' : '-68px'}, 0) scale(0.985)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ];
    } else if (mode === 'iris-frame') {
      outKeyframes = [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(0.94)', opacity: 0 },
      ];
      inKeyframes = [
        { transform: 'scale(1.045)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1 },
      ];
    } else {
      // split-shear
      outKeyframes = [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(${dir > 0 ? '-84px' : '84px'}, 0, 0) scale(0.965)`, opacity: 0 },
      ];
      inKeyframes = [
        { transform: `translate3d(${dir > 0 ? '84px' : '-84px'}, 0, 0) scale(1.015)`, opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ];
    }

    const aOut = fromSlide.animate(outKeyframes, {
      duration: 340,
      easing: 'cubic-bezier(0.32, 0, 0.2, 1)',
      fill: 'forwards',
    });
    const aIn = toSlide.animate(inKeyframes, {
      duration: 380,
      easing: 'cubic-bezier(0.18, 1, 0.3, 1)',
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
      fromSlide.classList.remove('is-exiting', 'is-transitioning');
      toSlide.classList.remove('is-transitioning');
      fromSlide.style.transform = '';
      fromSlide.style.opacity = '';
      toSlide.style.transform = '';
      toSlide.style.opacity = '';
      transitioning = false;
      onComplete();
    }, 395);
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
