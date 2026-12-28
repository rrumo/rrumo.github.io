/* 발굴단 GOTY 2026 — 통합 본방송 GPU 스테이지 컨트롤러 (F11 전체화면 · 60fps 전환 · Act 그룹 진행바) */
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
  const nowLabelEl = document.getElementById('slideNowLabel');
  const demoBadgeEl = document.getElementById('demoBadge');
  const ribbonWrap = stage.querySelector('.bg-kinetic-ribbon');
  const overviewDrawer = document.getElementById('overviewDrawer');
  const overviewGrid = document.getElementById('overviewGrid');
  const overviewFilters = document.getElementById('overviewFilters');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const sfxToggleBtn = document.getElementById('sfxToggleBtn');

  /* ===== Broadcast Reveal SFX Engine (Winner Fanfare) ===== */
  let sfxEnabled = true;
  const fanfareAudio = new Audio('assets/sfx/winner_reveal_fanfare.mp3');
  fanfareAudio.preload = 'auto';
  fanfareAudio.volume = 0.92;

  function stopAllSfx() {
    try {
      fanfareAudio.pause();
      fanfareAudio.currentTime = 0;
    } catch (_) {}
  }

  function triggerSlideSfx(slide) {
    stopAllSfx();
    if (!sfxEnabled || !slide) return;
    const cue = slide.dataset.sfx;
    if (cue === 'fanfare') {
      fanfareAudio.play().catch(() => {});
    }
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    if (sfxToggleBtn) {
      sfxToggleBtn.textContent = sfxEnabled ? '효과음 ON' : '효과음 OFF';
      sfxToggleBtn.setAttribute('aria-pressed', sfxEnabled ? 'true' : 'false');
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
  let actRanges = [];
  let actRailFills = [];
  let actTabs = [];
  let actPillEl = null;
  let actFirstIdx = {};
  let currentIdx = -1;
  let overviewOpen = false;
  let overviewFilter = 'all';
  let idleWarmTimer = 0;

  function syncActPill({ instant = false } = {}) {
    if (!actTabsEl || !actPillEl) return;
    const activeTab = actTabs.find((t) => t.classList.contains('is-active'));
    if (!activeTab || !activeTab.offsetWidth) return;
    if (instant) {
      actPillEl.style.transition = 'none';
      actPillEl.style.width = `${activeTab.offsetWidth}px`;
      actPillEl.style.transform = `translate3d(${activeTab.offsetLeft}px, 0, 0)`;
      void actPillEl.offsetWidth;
      actPillEl.style.transition = '';
    } else {
      actPillEl.style.width = `${activeTab.offsetWidth}px`;
      actPillEl.style.transform = `translate3d(${activeTab.offsetLeft}px, 0, 0)`;
    }
    actTabsEl.classList.add('has-pill');
  }

  /* 1. 1920x1080 Viewport Auto-Scale + Fullscreen (F11 / F) */
  let stageScale = 1;
  function fitStage() {
    const area = document.querySelector('.viewport');
    stageScale = Math.min(area.clientWidth / 1920, area.clientHeight / 1080);
    stage.style.transform = `translate3d(-50%, -50%, 0) scale(${stageScale.toFixed(6)})`;
    if (slides[currentIdx] && slides[currentIdx].dataset.embedKind === 'roulette') {
      R.syncSharedOverlayBounds?.(slides[currentIdx]);
    }
  }
  W.addEventListener('resize', fitStage, { passive: true });
  fitStage();

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncFullscreenUi() {
    fitStage();
    requestAnimationFrame(fitStage);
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
      if (!overviewOpen && !W.GotyEditor.active) document.body.classList.add('cursor-idle');
    }, 1800);
  }
  W.addEventListener('pointermove', pokeCursor, { passive: true });
  W.addEventListener('pointerdown', pokeCursor, { passive: true });
  pokeCursor();

  /* 3. Neighbor-First + Background Idle Image & Iframe Pre-Warmer (Zero Late Decode Jitter) */
  const warmedSlides = new Set();

  function warmSlideImages(idx) {
    if (idx < 0 || idx >= slides.length || warmedSlides.has(idx)) return;
    warmedSlides.add(idx);
    const s = slides[idx];
    if (!s) return;
    s.querySelectorAll('img').forEach((img) => {
      if (img.loading === 'lazy') img.loading = 'eager';
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    });
  }

  function warmAround(idx) {
    warmSlideImages(idx);
    warmSlideImages(idx + 1);
    warmSlideImages(idx + 2);
    warmSlideImages(idx + 3);
    warmSlideImages(idx - 1);
  }

  function startIdlePrewarm() {
    clearTimeout(idleWarmTimer);
    warmedSlides.clear();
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

    warmAround(Math.max(0, currentIdx));
    let cursor = 0;
    function step() {
      if (cursor >= slides.length) return;
      warmSlideImages(cursor++);
      idleWarmTimer = W.setTimeout(step, 18);
    }
    idleWarmTimer = W.setTimeout(step, 60);
  }

  /* 4. Slide Content Choreography Enter */
  let enterRaf1 = 0;
  let enterRaf2 = 0;
  let enterTimer = 0;

  function cancelPendingEnter() {
    if (enterRaf1) { cancelAnimationFrame(enterRaf1); enterRaf1 = 0; }
    if (enterRaf2) { cancelAnimationFrame(enterRaf2); enterRaf2 = 0; }
    if (enterTimer) { clearTimeout(enterTimer); enterTimer = 0; }
  }

  function prepareSlideContent(slide) {
    if (!slide) return;
    slide.classList.remove('is-entered');
    if (K) K.resetSlotOdometers(slide);
    const waveSvg = slide.querySelector('#s04WaveSvg');
    if (waveSvg && typeof waveSvg._replayWave === 'function') {
      waveSvg._replayWave();
      W.GotyEditor.rebind(slide);
    }
  }

  function enterSlideContent(slide, { skipReset = false } = {}) {
    if (!slide) return;
    cancelPendingEnter();
    if (!skipReset) prepareSlideContent(slide);

    const commit = () => {
      cancelPendingEnter();
      slide.classList.add('is-entered');
      if (K) K.fireSlotOdometers(slide);
    };

    if (skipReset) {
      enterRaf1 = requestAnimationFrame(commit);
    } else {
      enterRaf1 = requestAnimationFrame(() => {
        enterRaf1 = 0;
        enterRaf2 = requestAnimationFrame(commit);
      });
    }
    enterTimer = W.setTimeout(commit, 90);
  }

  /* 5. Build / Rebuild Deck & Act-Grouped Progress Rail */
  function mountDeck(targetIdx = 0) {
    if (K) K.cancelActiveTransition(slides);
    if (typeof R.resetEmbedPool === 'function') R.resetEmbedPool();
    R.buildFullShow(deckEl, { useDemo: demoMode });
    slides = [...deckEl.querySelectorAll('.slide')];
    W.LiveVideoPlayer?.mountAll(deckEl);
    W.GotyEditor.mount(slides, demoMode);
    document.getElementById('overviewCount').textContent = slides.length;
    const COUNT = slides.length;
    if (demoBadgeEl) demoBadgeEl.hidden = !demoMode;

    actFirstIdx = {};
    const actBuckets = {};
    slides.forEach((s, idx) => {
      s.classList.remove('is-entered');
      const act = s.dataset.act || 'opening';
      if (actFirstIdx[act] === undefined) actFirstIdx[act] = idx;
      if (!actBuckets[act]) actBuckets[act] = { start: idx, end: idx };
      actBuckets[act].end = idx;
    });

    actRanges = R.ACTS.map((a) => {
      const b = actBuckets[a.id] || { start: 0, end: 0 };
      return { id: a.id, label: a.label, start: b.start, end: b.end, count: b.end - b.start + 1 };
    });

    railEl.innerHTML = actRanges
      .map(
        (ar) => `
        <button type="button" class="act-prog-seg" style="flex:${ar.count}" data-act-jump="${ar.id}" title="${ar.label} (${ar.count}장)" aria-label="${ar.label}">
          <span class="act-prog-seg__track"><span class="act-prog-seg__fill"></span></span>
        </button>`
      )
      .join('');
    actRailFills = [...railEl.querySelectorAll('.act-prog-seg__fill')];

    actTabsEl.innerHTML =
      '<span class="act-tabs__pill" aria-hidden="true"></span>' +
      R.ACTS.map(
        (a) => `<button type="button" class="act-tab" data-act-jump="${a.id}">${a.label}</button>`
      ).join('');
    actPillEl = actTabsEl.querySelector('.act-tabs__pill');
    actTabs = [...actTabsEl.querySelectorAll('.act-tab')];
    actTabsEl.classList.remove('has-pill');

    bindTrophyParallax();
    renderOverviewCards();
    currentIdx = -1;
    goTo(Math.max(0, Math.min(COUNT - 1, targetIdx)), { instant: true });
    startIdlePrewarm();
  }

  function pauseSlideVideos(slide) {
    if (!slide) return;
    slide.querySelectorAll('video').forEach((v) => {
      try { v.pause(); } catch (_) {}
    });
  }

  function updateChromeFast(nextIdx) {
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

    actRanges.forEach((ar, i) => {
      const fill = actRailFills[i];
      if (!fill) return;
      let ratio = 0;
      if (nextIdx > ar.end) ratio = 1;
      else if (nextIdx >= ar.start) ratio = (nextIdx - ar.start + 1) / ar.count;
      fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    });

    const curAct = slide.dataset.act || 'opening';
    const isInitialPill = !actTabsEl.classList.contains('has-pill');
    for (let i = 0; i < actTabs.length; i++) {
      actTabs[i].classList.toggle('is-active', actTabs[i].dataset.actJump === curAct);
    }
    syncActPill({ instant: isInitialPill });

    if (nowLabelEl) {
      nowLabelEl.textContent = slide.getAttribute('aria-label') || '';
    }
    if (counterEl) {
      counterEl.textContent = `${String(nextIdx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    }
    W.LiveVideoPlayer?.onSlideChange(slide);
  }

  /* 6. Pure-GPU Broadcast Navigation */
  function goTo(targetIdx, { instant = false } = {}) {
    const COUNT = slides.length;
    if (!COUNT) return;
    const nextIdx = Math.max(0, Math.min(COUNT - 1, targetIdx));
    if (nextIdx === currentIdx && !instant) return;

    cancelPendingEnter();
    if (K) K.cancelActiveTransition(slides);

    const prevIdx = currentIdx;
    const prevSlide = prevIdx >= 0 ? slides[prevIdx] : null;
    const nextSlide = slides[nextIdx];
    const dir = nextIdx >= prevIdx ? 1 : -1;

    currentIdx = nextIdx;
    warmAround(nextIdx);
    if (prevSlide && prevSlide !== nextSlide) pauseSlideVideos(prevSlide);

    updateChromeFast(nextIdx);
    if (!W.GotyEditor.active) triggerSlideSfx(nextSlide);
    W.GotyEditor.visit(nextIdx);

    if (instant || RM || !prevSlide || prevSlide === nextSlide || !K || typeof K.runCutTransition !== 'function') {
      if (prevSlide && prevSlide !== nextSlide) {
        prevSlide.classList.remove('is-active', 'is-entered');
      }
      nextSlide.classList.add('no-cut-anim', 'is-active');
      nextSlide.style.opacity = '';
      nextSlide.style.transform = '';
      requestAnimationFrame(() => nextSlide.classList.remove('no-cut-anim'));
      if (typeof R.activateSlideEmbeds === 'function') R.activateSlideEmbeds(nextSlide);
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
        prepareSlideContent(nextSlide);
        slides.forEach((s, i) => {
          if (i === nextIdx) {
            s.classList.add('is-active');
          } else {
            s.classList.remove('is-active');
            if (i !== prevIdx) s.classList.remove('is-entered');
          }
        });
        if (typeof R.activateSlideEmbeds === 'function') R.activateSlideEmbeds(nextSlide);
      },
      onEnterContent: () => {
        enterSlideContent(nextSlide, { skipReset: true });
      },
      onComplete: () => {
        slides.forEach((s, i) => {
          if (i !== currentIdx) {
            s.classList.remove('is-active', 'is-entered', 'is-exiting', 'is-transitioning');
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
    if (!s) return;
    enterSlideContent(s);
  }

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
    if (s.dataset.embedKind === 'roulette') {
      R.syncSharedOverlayBounds?.(s);
    }
  }

  /* 7. Overview Drawer (O Key) */
  function renderOverviewFilters() {
    if (!overviewFilters) return;
    const tbdCount = slides.filter((s) => s.dataset.slot === 'tbd').length;
    if (overviewFilter === 'tbd' && tbdCount === 0) overviewFilter = 'all';
    const items = [
      { id: 'all', label: `전체 ${slides.length}` },
      ...(tbdCount > 0 ? [{ id: 'tbd', label: `대기 ${tbdCount}` }] : []),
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
        const safeLabel = document.createElement('span');
        safeLabel.textContent = s.getAttribute('aria-label') || `슬라이드 ${idx + 1}`;
        const label = safeLabel.innerHTML;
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

  let lastFocusBeforeOverview = null;
  function toggleOverview(force) {
    overviewOpen = typeof force === 'boolean' ? force : !overviewOpen;
    if (!overviewDrawer) return;
    if (overviewOpen) {
      lastFocusBeforeOverview = document.activeElement;
      renderOverviewCards();
    }
    overviewDrawer.classList.toggle('is-open', overviewOpen);
    overviewDrawer.setAttribute('aria-hidden', overviewOpen ? 'false' : 'true');
    if (overviewOpen) {
      requestAnimationFrame(() => {
        if (!overviewOpen) return;
        const curCard = overviewGrid?.querySelector('.ov-card.is-current') || document.getElementById('closeOverviewBtn');
        curCard?.focus({ preventScroll: true });
      });
    } else if (lastFocusBeforeOverview && typeof lastFocusBeforeOverview.focus === 'function') {
      lastFocusBeforeOverview.focus({ preventScroll: true });
      lastFocusBeforeOverview = null;
    }
  }

  function toggleDemo(force) {
    demoMode = typeof force === 'boolean' ? force : !demoMode;
    const keepIdx = Math.max(0, currentIdx);
    mountDeck(keepIdx);
  }

  function toggleObsClean() {
    const clean = document.body.classList.toggle('obs-clean');
    document.getElementById('obsToggleBtn')?.setAttribute('aria-pressed', clean ? 'true' : 'false');
    if (slides[currentIdx] && slides[currentIdx].dataset.embedKind === 'roulette') {
      requestAnimationFrame(() => R.syncSharedOverlayBounds?.(slides[currentIdx]));
    }
  }

  /* 8. Event Listeners */
  railEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act-jump]');
    if (!btn) return;
    const idx = actFirstIdx[btn.dataset.actJump];
    if (typeof idx === 'number') goTo(idx);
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
  document.getElementById('obsToggleBtn')?.addEventListener('click', toggleObsClean);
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
    if (W.GotyEditor.active || e.defaultPrevented) return;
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

    if (e.key.toLowerCase() === 'e' && !e.ctrlKey && !e.altKey && !e.metaKey && !document.body.classList.contains('obs-clean')) {
      e.preventDefault();
      W.GotyEditor.open();
      return;
    }
    const video = slides[currentIdx]?.querySelector('video');
    if (video && (e.key === ' ' || e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      if (!e.repeat) {
        if (!W.LiveVideoPlayer?.togglePlayForSlide(slides[currentIdx])) {
          video.paused ? video.play().catch(() => {}) : video.pause();
        }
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
      toggleObsClean();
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
      if (W.GotyEditor.active || overviewOpen || e.target.closest('.overview-grid')) return;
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

  /* 9. Static 1-Shot Ambient Gold Dust (Zero Per-Frame Canvas Repaints During Slide Transitions) */
  const canvas = document.getElementById('stageCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const CW = 960;
    const CH = 540;
    ctx.clearRect(0, 0, CW, CH);
    for (let i = 0; i < 28; i++) {
      const x = (i * 97 + 31) % CW;
      const y = (i * 149 + 23) % CH;
      const r = 0.9 + (i % 3) * 0.45;
      const a = 0.14 + (i % 4) * 0.05;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(243, 213, 152, ${a.toFixed(3)})`;
      ctx.fill();
    }
  }

  /* 10. Initial Slide Boot (?slide=1..50 or #sN) */
  let startSlide = 0;
  const qSlide = Number(params.get('slide'));
  if (qSlide >= 1) startSlide = qSlide - 1;
  else if (/^#s(\d+)$/i.test(W.location.hash)) {
    startSlide = Math.max(0, Number(W.location.hash.slice(2)) - 1);
  }
  W.GotyEditor.setup({fitStage, stopAllSfx, closeOverview: () => toggleOverview(false),
    move: (idx) => { if (currentIdx !== idx) goTo(idx, {instant:true}); },
    getIndex: () => currentIdx});
  mountDeck(startSlide);
  if (params.get('edit') === '1' && !document.body.classList.contains('obs-clean')) W.GotyEditor.open();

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
