/* 발굴단 GOTY 2026 — 통합 본방송 37장 초저지연 GPU 스테이지 컨트롤러 (F11 전체화면 · 2-Layer 60/120fps 전환) */
(function (W) {
  'use strict';

  const K = W.RecapKinetic;
  const R = W.LiveShowRenderer;
  const stage = document.getElementById('stage');
  const operatorChrome = document.getElementById('operatorChrome');
  const stageCanvas = document.getElementById('stageCanvas');
  const deckEl = document.getElementById('slidesDeck');
  const railEl = document.getElementById('storyRail');
  const actTabsEl = document.getElementById('actTabs');
  const counterEl = document.getElementById('slideCounter');
  const demoBadgeEl = document.getElementById('demoBadge');
  const ribbonWrap = stage.querySelector('.bg-kinetic-ribbon');
  const overviewDrawer = document.getElementById('overviewDrawer');
  const overviewGrid = document.getElementById('overviewGrid');
  const overviewFilters = document.getElementById('overviewFilters');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const sfxToggleBtn = document.getElementById('sfxToggleBtn');

  /* ===== Broadcast Reveal SFX Engine (Drumroll loop + Winner Fanfare) ===== */
  let sfxEnabled = true;
  const drumrollAudio = new Audio('assets/sfx/drumroll_tension.mp3');
  drumrollAudio.loop = true;
  drumrollAudio.preload = 'auto';
  drumrollAudio.volume = 0.85;
  const fanfareAudio = new Audio('assets/sfx/winner_reveal_fanfare.mp3');
  fanfareAudio.preload = 'auto';
  fanfareAudio.volume = 0.92;

  function stopAllSfx() {
    try {
      drumrollAudio.pause();
      drumrollAudio.currentTime = 0;
    } catch (_) {}
    try {
      fanfareAudio.pause();
      fanfareAudio.currentTime = 0;
    } catch (_) {}
  }

  function triggerSlideSfx(slide) {
    stopAllSfx();
    if (!sfxEnabled || !slide) return;
    const cue = slide.dataset.sfx;
    if (cue === 'drumroll') {
      drumrollAudio.play().catch(() => {});
    } else if (cue === 'fanfare') {
      fanfareAudio.play().catch(() => {});
    }
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    if (sfxToggleBtn) {
      sfxToggleBtn.textContent = sfxEnabled ? '효과음 ON' : '효과음 OFF';
    }
    if (!sfxEnabled) stopAllSfx();
    else if (slides[currentIdx]) triggerSlideSfx(slides[currentIdx]);
  }

  const params = new URLSearchParams(W.location.search);
  if (params.get('obs') === '1' || params.get('clean') === '1') {
    document.body.classList.add('obs-clean');
  }
  const RM = Boolean(K && K.RM);
  let demoMode = params.get('demo') === '1';

  let slides = [];
  let segs = [];
  let actTabs = [];
  let actFirstIdx = {};
  let currentIdx = -1;
  let overviewOpen = false;
  let overviewFilter = 'all';
  let activeCutAnims = [];
  let activeExitingSlide = null;
  let exitCleanupTimer = 0;
  let idleWarmTimer = 0;
  let neighborTimer = 0;
  const readySet = new Set();

  function syncReadyWindow(centerIdx) {
    const prevN = centerIdx - 1 >= 0 ? centerIdx - 1 : -1;
    const next1 = centerIdx + 1 < slides.length ? centerIdx + 1 : -1;
    const next2 = centerIdx + 2 < slides.length ? centerIdx + 2 : -1;

    readySet.forEach((idx) => {
      if (idx !== prevN && idx !== next1 && idx !== next2 && slides[idx]) {
        slides[idx].classList.remove('is-ready-prev', 'is-ready-next');
        readySet.delete(idx);
      }
    });

    if (prevN >= 0 && slides[prevN] && slides[prevN] !== activeExitingSlide) {
      slides[prevN].classList.remove('is-ready-next');
      slides[prevN].classList.add('is-ready-prev');
      readySet.add(prevN);
    }
    for (const nIdx of [next1, next2]) {
      if (nIdx >= 0 && slides[nIdx] && slides[nIdx] !== activeExitingSlide) {
        slides[nIdx].classList.remove('is-ready-prev');
        slides[nIdx].classList.add('is-ready-next');
        readySet.add(nIdx);
      }
    }
  }

  function scheduleReadyWindow(centerIdx, delayMs = 175) {
    clearTimeout(neighborTimer);
    neighborTimer = W.setTimeout(() => {
      syncReadyWindow(centerIdx);
    }, delayMs);
  }

  /* 1. 1920x1080 Viewport Auto-Scale + Fullscreen (F11 / F) */
  let stageScale = 1;
  function fitStage() {
    stageScale = Math.min(W.innerWidth / 1920, W.innerHeight / 1080);
    stage.style.transform = `translate3d(-50%, -50%, 0) scale(${stageScale.toFixed(6)})`;
  }
  W.addEventListener('resize', fitStage, { passive: true });
  fitStage();

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncFullscreenUi() {
    fitStage();
    W.setTimeout(fitStage, 60);
    if (fullscreenBtn) {
      fullscreenBtn.textContent = isFullscreenActive() ? '창모드' : '전체화면';
    }
  }
  document.addEventListener('fullscreenchange', syncFullscreenUi);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUi);

  function toggleFullscreen() {
    if (!isFullscreenActive()) {
      const root = document.documentElement;
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (req) req.call(root).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(() => {});
    }
  }

  /* 2. Auto-hide cursor after 1.8s idle */
  let cursorTimer = 0;
  function pokeCursor() {
    document.body.classList.remove('cursor-idle');
    clearTimeout(cursorTimer);
    cursorTimer = W.setTimeout(() => {
      if (!overviewOpen) document.body.classList.add('cursor-idle');
    }, 1800);
  }
  W.addEventListener('pointermove', pokeCursor, { passive: true });
  W.addEventListener('pointerdown', pokeCursor, { passive: true });
  pokeCursor();

  /* 3. Background Idle Image & Iframe Pre-Warmer (Zero decode/load hitch on slide turn) */
  function startIdlePrewarm() {
    clearTimeout(idleWarmTimer);
    // Warm single shared Roulette + Q&A iframes right away at boot
    let rouletteWarmed = false;
    slides.forEach((s) => {
      if (!s.dataset.embedKind || typeof R.activateSlideEmbeds !== 'function') return;
      if (s.dataset.embedKind === 'roulette') {
        if (!rouletteWarmed) {
          R.activateSlideEmbeds(s, { prewarmOnly: true });
          rouletteWarmed = true;
        }
      } else {
        R.activateSlideEmbeds(s, { prewarmOnly: true });
      }
    });

    let cursor = 0;
    function step() {
      if (cursor >= slides.length) return;
      const s = slides[cursor++];
      if (s) {
        s.querySelectorAll('img').forEach((img) => {
          if (img.loading === 'lazy') img.loading = 'eager';
          if (typeof img.decode === 'function') img.decode().catch(() => {});
        });
      }
      idleWarmTimer = W.setTimeout(step, 25);
    }
    idleWarmTimer = W.setTimeout(step, 80);
  }

  /* 4. Build / Rebuild Deck */
  let enterRaf1 = 0;
  let enterRaf2 = 0;

  let enterTimer = 0;

  function cancelPendingEnter() {
    if (enterRaf1) {
      cancelAnimationFrame(enterRaf1);
      enterRaf1 = 0;
    }
    if (enterRaf2) {
      cancelAnimationFrame(enterRaf2);
      enterRaf2 = 0;
    }
    if (enterTimer) {
      clearTimeout(enterTimer);
      enterTimer = 0;
    }
  }

  function enterSlideContent(slide) {
    if (!slide) return;
    cancelPendingEnter();
    slide.classList.remove('is-entered');
    if (K) K.resetSlotOdometers(slide);

    const waveSvg = slide.querySelector('#s04WaveSvg');
    if (waveSvg && typeof waveSvg._replayWave === 'function') {
      waveSvg._replayWave();
    }

    const commit = () => {
      cancelPendingEnter();
      slide.classList.add('is-entered');
      if (K) K.fireSlotOdometers(slide);
    };

    enterRaf1 = requestAnimationFrame(() => {
      enterRaf1 = 0;
      enterRaf2 = requestAnimationFrame(commit);
    });
    // Guarantee .is-entered even if background tab / OBS throttles rAF
    enterTimer = W.setTimeout(commit, 120);
  }

  function mountDeck(targetIdx = 0) {
    cancelCut();
    clearTimeout(neighborTimer);
    readySet.clear();
    if (typeof R.resetEmbedPool === 'function') R.resetEmbedPool();
    R.buildFullShow(deckEl, { useDemo: demoMode });
    slides = [...deckEl.querySelectorAll('.slide')];
    const COUNT = slides.length;
    railEl.style.setProperty('--slide-count', String(COUNT));
    if (demoBadgeEl) demoBadgeEl.hidden = !demoMode;

    actFirstIdx = {};
    slides.forEach((s, idx) => {
      s.classList.remove('is-entered');
      const act = s.dataset.act || 'opening';
      if (actFirstIdx[act] === undefined) actFirstIdx[act] = idx;
    });

    railEl.innerHTML = slides
      .map(
        (s, i) => `
        <button type="button" class="story-seg" data-go="${i}" title="${i + 1}. ${s.getAttribute('aria-label') || ''}" aria-label="${i + 1}. ${s.getAttribute('aria-label') || ''}">
          <span class="story-seg__track"><span class="story-seg__fill"></span></span>
        </button>`
      )
      .join('');
    segs = [...railEl.querySelectorAll('.story-seg')];

    actTabsEl.innerHTML = R.ACTS.map(
      (a) => `<button type="button" class="act-tab" data-act-jump="${a.id}">${a.label}</button>`
    ).join('');
    actTabs = [...actTabsEl.querySelectorAll('.act-tab')];

    bindTrophyParallax();
    renderOverviewCards();
    currentIdx = -1;
    goTo(Math.max(0, Math.min(COUNT - 1, targetIdx)), { instant: true });
    startIdlePrewarm();
  }

  function cancelCut() {
    clearTimeout(exitCleanupTimer);
    exitCleanupTimer = 0;
    if (activeExitingSlide) {
      activeExitingSlide.classList.remove('is-active', 'is-exiting-left', 'is-exiting-right');
      activeExitingSlide = null;
    }
  }

  function pauseSlideVideos(slide) {
    if (!slide) return;
    slide.querySelectorAll('video').forEach((v) => {
      try {
        v.pause();
      } catch (_) {}
    });
  }

  function updateChromeFast(prevIdx, nextIdx) {
    const slide = slides[nextIdx];
    if (!slide) return;

    const nextSurface = slide.dataset.surface || 'obsidian';
    if (operatorChrome && operatorChrome.dataset.surface !== nextSurface) {
      operatorChrome.dataset.surface = nextSurface;
    }
    if (stageCanvas) {
      stageCanvas.classList.toggle('is-light-surface', nextSurface === 'gold' || nextSurface === 'cream');
    }
    if (ribbonWrap) {
      if (ribbonWrap.dataset.surface !== nextSurface) ribbonWrap.dataset.surface = nextSurface;
      ribbonWrap.classList.toggle('is-hidden', slide.dataset.ribbon === '');
    }

    if (prevIdx < 0 || Math.abs(nextIdx - prevIdx) > 1) {
      for (let i = 0; i < segs.length; i++) {
        segs[i].classList.toggle('is-past', i < nextIdx);
        segs[i].classList.toggle('is-active', i === nextIdx);
      }
    } else if (nextIdx > prevIdx) {
      if (segs[prevIdx]) {
        segs[prevIdx].classList.remove('is-active');
        segs[prevIdx].classList.add('is-past');
      }
      if (segs[nextIdx]) {
        segs[nextIdx].classList.remove('is-past');
        segs[nextIdx].classList.add('is-active');
      }
    } else {
      if (segs[prevIdx]) segs[prevIdx].classList.remove('is-active', 'is-past');
      if (segs[nextIdx]) {
        segs[nextIdx].classList.remove('is-past');
        segs[nextIdx].classList.add('is-active');
      }
    }

    const curAct = slide.dataset.act || 'opening';
    for (let i = 0; i < actTabs.length; i++) {
      actTabs[i].classList.toggle('is-active', actTabs[i].dataset.actJump === curAct);
    }

    if (counterEl) {
      counterEl.textContent = `${String(nextIdx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    }
  }

  /* 5. Restored Luxury Broadcast Transition + Recap Kinetic Choreography */
  function goTo(targetIdx, { instant = false } = {}) {
    const COUNT = slides.length;
    if (!COUNT) return;
    const nextIdx = Math.max(0, Math.min(COUNT - 1, targetIdx));
    if (nextIdx === currentIdx && !instant) return;

    cancelCut();
    cancelPendingEnter();

    const prevIdx = currentIdx;
    // Remove legacy .is-ready-* window styles so slides cleanly hand off to RecapKinetic WAAPI transitions
    const prevSlide = prevIdx >= 0 ? slides[prevIdx] : null;
    const nextSlide = slides[nextIdx];
    const dir = nextIdx >= prevIdx ? 1 : -1;

    currentIdx = nextIdx;
    if (prevSlide && prevSlide !== nextSlide) pauseSlideVideos(prevSlide);

    if (typeof R.activateSlideEmbeds === 'function') {
      R.activateSlideEmbeds(nextSlide);
    }

    updateChromeFast(prevIdx, nextIdx);
    triggerSlideSfx(nextSlide);

    slides.forEach((s) => {
      s.classList.remove('is-ready-prev', 'is-ready-next', 'is-exiting-left', 'is-exiting-right');
    });

    if (instant || RM || !prevSlide || prevSlide === nextSlide || !K || typeof K.runCutTransition !== 'function') {
      if (prevSlide && prevSlide !== nextSlide) {
        prevSlide.classList.remove('is-active', 'is-entered');
      }
      nextSlide.classList.add('no-cut-anim', 'is-active');
      nextSlide.style.opacity = '';
      nextSlide.style.transform = '';
      requestAnimationFrame(() => nextSlide.classList.remove('no-cut-anim'));
      enterSlideContent(nextSlide);
      return;
    }

    const mode = nextSlide.dataset.cut || 'split-shear';
    K.runCutTransition({
      slides,
      fromIdx: prevIdx,
      toIdx: nextIdx,
      dir,
      mode,
      onMidpoint: () => {
        cancelPendingEnter();
        nextSlide.classList.remove('is-entered');
        K.resetSlotOdometers(nextSlide);
        slides.forEach((s, i) => {
          if (i === nextIdx) {
            s.classList.add('is-active');
            s.style.opacity = '1';
          } else {
            s.classList.remove('is-active');
            if (i !== prevIdx) s.classList.remove('is-entered');
          }
        });
      },
      onEnterContent: () => {
        enterSlideContent(nextSlide);
      },
      onComplete: () => {
        slides.forEach((s, i) => {
          if (i !== currentIdx) {
            s.classList.remove('is-active', 'is-entered', 'is-exiting', 'is-transitioning');
            s.style.opacity = '';
            s.style.transform = '';
          } else {
            s.style.opacity = '';
            s.style.transform = '';
          }
        });
      },
    });
  }

  function next() {
    if (currentIdx < slides.length - 1) goTo(currentIdx + 1);
  }
  function prev() {
    if (currentIdx > 0) goTo(currentIdx - 1);
  }
  function replay() {
    const s = slides[currentIdx];
    if (!s || !K) return;
    K.resetSlotOdometers(s);
    const waveSvg = s.querySelector('#s04WaveSvg');
    if (waveSvg && typeof waveSvg._replayWave === 'function') waveSvg._replayWave();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => K.fireSlotOdometers(s));
    });
  }

  function settleAll(idx) {
    if (typeof idx === 'number') goTo(idx, { instant: true });
    cancelCut();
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

  /* 6. Overview Drawer (O Key) */
  function renderOverviewFilters() {
    if (!overviewFilters) return;
    const tbdCount = slides.filter((s) => s.dataset.slot === 'tbd').length;
    const items = [
      { id: 'all', label: `전체 (${slides.length})` },
      { id: 'tbd', label: `추후 채울 슬롯 (${tbdCount})` },
      ...R.ACTS.map((a) => ({ id: a.id, label: a.label })),
    ];
    overviewFilters.innerHTML = items
      .map((f) => `<button type="button" class="ov-filter-btn ${overviewFilter === f.id ? 'is-active' : ''}" data-ov-filter="${f.id}">${f.label}</button>`)
      .join('');
  }

  function renderOverviewCards() {
    renderOverviewFilters();
    if (!overviewGrid) return;
    const cards = slides
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => {
        if (overviewFilter === 'all') return true;
        if (overviewFilter === 'tbd') return s.dataset.slot === 'tbd';
        return s.dataset.act === overviewFilter;
      })
      .map(({ s, idx }) => {
        const isTbd = s.dataset.slot === 'tbd';
        const time = s.dataset.time || '';
        const label = s.getAttribute('aria-label') || `슬라이드 ${idx + 1}`;
        return `
          <button type="button" class="ov-card ${idx === currentIdx ? 'is-current' : ''}" data-ov-go="${idx}">
            <div class="ov-card__top">
              <span>#${String(idx + 1).padStart(2, '0')} · ${time}</span>
              ${isTbd ? `<span class="ov-card__slot">슬롯 대기</span>` : ''}
            </div>
            <div class="ov-card__title">${label}</div>
          </button>`;
      })
      .join('');
    overviewGrid.innerHTML = cards;
  }

  function toggleOverview(force) {
    overviewOpen = typeof force === 'boolean' ? force : !overviewOpen;
    if (!overviewDrawer) return;
    if (overviewOpen) renderOverviewCards();
    overviewDrawer.classList.toggle('is-open', overviewOpen);
    overviewDrawer.setAttribute('aria-hidden', overviewOpen ? 'false' : 'true');
  }

  function toggleDemo(force) {
    demoMode = typeof force === 'boolean' ? force : !demoMode;
    const keepIdx = Math.max(0, currentIdx);
    mountDeck(keepIdx);
  }

  /* 7. Event Listeners */
  railEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-go]');
    if (btn) goTo(Number(btn.dataset.go));
  });

  actTabsEl.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-act-jump]');
    if (!tab) return;
    const idx = actFirstIdx[tab.dataset.actJump];
    if (typeof idx === 'number') goTo(idx);
  });

  document.getElementById('prevZone').addEventListener('click', prev);
  document.getElementById('nextZone').addEventListener('click', next);
  document.getElementById('overviewBtn')?.addEventListener('click', () => toggleOverview());
  document.getElementById('closeOverviewBtn')?.addEventListener('click', () => toggleOverview(false));
  document.getElementById('obsToggleBtn')?.addEventListener('click', () => document.body.classList.toggle('obs-clean'));
  sfxToggleBtn?.addEventListener('click', toggleSfx);
  fullscreenBtn?.addEventListener('click', toggleFullscreen);

  overviewFilters?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ov-filter]');
    if (!btn) return;
    overviewFilter = btn.dataset.ovFilter || 'all';
    renderOverviewCards();
  });

  overviewGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-ov-go]');
    if (!card) return;
    const target = Number(card.dataset.ovGo);
    toggleOverview(false);
    goTo(target);
  });

  W.addEventListener('keydown', (e) => {
    if (e.key === 'F11') {
      e.preventDefault();
      toggleFullscreen();
      return;
    }

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === 'Escape') document.activeElement.blur();
      return;
    }

    if (overviewOpen) {
      if (e.key === 'Escape' || e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        toggleOverview(false);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
      return;
    }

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
      goTo(slides.length - 1);
    } else if (e.key === 'o' || e.key === 'O') {
      e.preventDefault();
      toggleOverview();
    } else if (e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      document.body.classList.toggle('obs-clean');
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      replay();
    } else if (e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      toggleDemo();
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      toggleSfx();
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key >= '1' && e.key <= '5') {
      const actObj = R.ACTS[Number(e.key) - 1];
      if (actObj && typeof actFirstIdx[actObj.id] === 'number') {
        e.preventDefault();
        goTo(actFirstIdx[actObj.id]);
      }
    }
  });

  let lastWheelAt = 0;
  W.addEventListener(
    'wheel',
    (e) => {
      if (overviewOpen || e.target.closest('.overview-grid')) return;
      const now = performance.now();
      if (now - lastWheelAt < 260) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 28) return;
      lastWheelAt = now;
      if (delta > 0) next();
      else prev();
    },
    { passive: true }
  );

  function bindTrophyParallax() {
    const coverTrophyStage = document.getElementById('coverTrophyStage');
    if (coverTrophyStage && !RM) {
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
  }

  /* 8. Static 1-Shot Ambient Gold Dust on 960x540 Canvas */
  const canvas = document.getElementById('stageCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const CW = 960;
    const CH = 540;
    ctx.clearRect(0, 0, CW, CH);
    for (let i = 0; i < 28; i++) {
      const x = (i * 97 + 31) % CW;
      const y = (i * 149 + 23) % CH;
      const r = 0.9 + (i % 4) * 0.45;
      const a = 0.16 + (i % 5) * 0.05;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? `rgba(245, 214, 123, ${a})` : `rgba(229, 184, 75, ${a})`;
      ctx.fill();
    }
  }

  /* 9. Initial Slide Boot (?slide=1..37 or #sN) */
  let startSlide = 0;
  const qSlide = Number(params.get('slide'));
  if (qSlide >= 1) startSlide = qSlide - 1;
  else if (/^#s(\d+)$/i.test(W.location.hash)) {
    startSlide = Math.max(0, Number(W.location.hash.slice(2)) - 1);
  }
  mountDeck(startSlide);

  W.LiveOBS = {
    goTo,
    next,
    prev,
    replay,
    settleAll,
    toggleDemo,
    toggleOverview,
    toggleFullscreen,
    getIndex: () => currentIdx,
    getCount: () => slides.length,
  };
  W.__DECK__ = { goTo: (i) => settleAll(i) };
})(window);
