/* 발굴단 GOTY 2026 — 통합 본방송 GPU 스테이지 컨트롤러 (F11 전체화면 · 60fps 전환 · Act 그룹 진행바) */
(function (W) {
  'use strict';

  const K = W.RecapKinetic;
  const R = W.LiveShowRenderer;
  const stage = document.getElementById('stage');
  const operatorChrome = document.getElementById('operatorChrome');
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

  const sfx = W.LiveSfx;
  const shutterEl = document.getElementById('cutShutter');
  const params = new URLSearchParams(W.location.search);
  const isMirror = params.get('mirror') === '1';
  let scheduleRemoteState = () => {};

  function setSfxMuted(muted) {
    const nextMuted = isMirror ? true : Boolean(muted);
    sfx.setMuted(nextMuted);
    if (sfxToggleBtn) {
      sfxToggleBtn.textContent = sfx.muted ? '효과음 OFF' : '효과음 ON';
      sfxToggleBtn.setAttribute('aria-pressed', String(!sfx.muted));
    }
    // Unmuting a held roll is useful; a missed transient must never fire late.
    if (!sfx.muted && slides[currentIdx]?.dataset.sfx === 'roll') sfx.play('roll');
    scheduleRemoteState();
  }
  function toggleSfx() {
    setSfxMuted(!sfx.muted);
  }

  if (isMirror || params.get('obs') === '1' || params.get('clean') === '1') {
    document.body.classList.add('obs-clean');
  }
  // 기본 적용: ?full=1 이나 ?studio=0 이 아니면 /live/ 자체를 캠+채팅창 통합 전체화면으로 송출
  if (!isMirror && params.get('full') !== '1' && params.get('studio') !== '0') {
    document.body.classList.add('studio-dock');
    if (params.get('guide') === '1') {
      document.body.classList.add('studio-guide');
    }
  }
  if (isMirror) {
    sfx.setMuted(true);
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
    if (!isMirror) {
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
    }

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
    cancelPendingEnter();
    sfx.stopAll();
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
    const nextTheme = slide.classList.contains('slide--obsidian-bronze')
      ? 'obsidian-bronze'
      : slide.classList.contains('slide--gold')
        ? 'gold'
        : slide.classList.contains('slide--cream')
          ? 'cream'
          : 'obsidian';
    if (stage.dataset.surface !== nextSurface) stage.dataset.surface = nextSurface;
    if (stage.dataset.slideTheme !== nextTheme) stage.dataset.slideTheme = nextTheme;
    if (operatorChrome && operatorChrome.dataset.surface !== nextSurface) {
      operatorChrome.dataset.surface = nextSurface;
    }
    const sActEl = document.getElementById('studioActLabel');
    const sSlideEl = document.getElementById('studioSlideLabel');
    if (sActEl || sSlideEl) {
      const actMeta = R.ACTS.find((a) => a.id === (slide.dataset.act || 'opening'));
      const actTxt = actMeta ? actMeta.label : '';
      const slideTxt = slide.getAttribute('aria-label') || '';
      const sameLbl = actTxt && slideTxt === actTxt;
      if (sActEl) sActEl.textContent = actTxt;
      if (sSlideEl) { sSlideEl.textContent = sameLbl ? '' : slideTxt; sSlideEl.hidden = sameLbl; }
      const sSep = document.querySelector('.studio-now__sep');
      if (sSep) sSep.hidden = sameLbl || !actTxt || !slideTxt;
      const num = nextIdx + 1;
      const rdStep = num <= 3 ? 1 : num <= 18 ? 2 : num <= 20 ? 3 : num <= 33 ? 4 : num <= 45 ? 5 : num === 46 ? 6 : 7;
      document.querySelectorAll('.studio-rd-step').forEach((el) => {
        const st = Number(el.dataset.rdStep);
        el.classList.toggle('is-active', st === rdStep);
        el.classList.toggle('is-past', st < rdStep);
      });
    }
    W.LiveLighting.setStageMood(slide.dataset.role || 'normal', slide);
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
    const interrupted = K?.isTransitioning();
    if (interrupted) {
      K.cancelActiveTransition(slides);
      deckEl.querySelector('.cut-skip-out')?.classList.remove('cut-skip-out');
    }

    const prevIdx = currentIdx;
    const prevSlide = prevIdx >= 0 ? slides[prevIdx] : null;
    const nextSlide = slides[nextIdx];
    const dir = nextIdx >= prevIdx ? 1 : -1;

    const mode = nextSlide.dataset.cut || 'split-shear';
    const climax = nextIdx === prevIdx + 1 && prevSlide?.dataset.role === 'tension' && nextSlide.dataset.role === 'winner';
    const tier = climax ? 3 : mode === 'slash-gold' && nextSlide.dataset.act !== 'recap' ? 2 : 1;
    const token = sfx.stopAll(climax && !instant && !RM);
    // A jump in the blackout must not expose the unannounced winner as an outgoing slide.
    if (interrupted && !prevSlide?.classList.contains('is-entered')) prevSlide?.classList.add('cut-skip-out');
    currentIdx = nextIdx;
    warmAround(nextIdx);
    if (prevSlide && prevSlide !== nextSlide) pauseSlideVideos(prevSlide);

    updateChromeFast(nextIdx);
    if (!instant && nextSlide.dataset.sfx === 'roll') sfx.play('roll', token);
    W.GotyEditor.visit(nextIdx);
    scheduleRemoteState();

    if (instant || RM || !prevSlide || prevSlide === nextSlide || !K || typeof K.runCutTransition !== 'function') {
      if (prevSlide && prevSlide !== nextSlide) {
        prevSlide.classList.remove('is-active', 'is-entered', 'cut-skip-out');
      }
      nextSlide.classList.remove('cut-skip-out');
      nextSlide.classList.add('no-cut-anim', 'is-active');
      if (!instant && climax) sfx.play('fanfare', token);
      nextSlide.style.opacity = '';
      nextSlide.style.transform = '';
      requestAnimationFrame(() => nextSlide.classList.remove('no-cut-anim'));
      if (!isMirror && typeof R.activateSlideEmbeds === 'function') R.activateSlideEmbeds(nextSlide);
      enterSlideContent(nextSlide);
      scheduleRemoteState();
      return;
    }

    if (tier === 2) sfx.play('sweep', token);
    if (tier === 3) sfx.play('choke', token);
    K.runCutTransition({
      tier,
      shutterEl,
      onClimaxBeat: () => sfx.play('fanfare', token),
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
        if (!isMirror && typeof R.activateSlideEmbeds === 'function') R.activateSlideEmbeds(nextSlide);
      },
      onEnterContent: () => {
        if (tier === 3) nextSlide.classList.add('is-entered');
        else enterSlideContent(nextSlide, { skipReset: true });
      },
      onComplete: () => {
        slides.forEach((s, i) => {
          if (i !== currentIdx) {
            s.classList.remove('is-active', 'is-entered', 'is-exiting', 'is-transitioning', 'cut-skip-out');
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
    if (!s || K?.isTransitioning()) return;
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

  /* 9. Initial Slide Boot (?slide=1..50 or #sN) */
  let startSlide = 0;
  const qSlide = Number(params.get('slide'));
  if (qSlide >= 1) startSlide = qSlide - 1;
  else if (/^#s(\d+)$/i.test(W.location.hash)) {
    startSlide = Math.max(0, Number(W.location.hash.slice(2)) - 1);
  }
  W.GotyEditor.setup({fitStage, stopAllSfx: () => sfx.stopAll(), closeOverview: () => toggleOverview(false),
    move: (idx) => { if (currentIdx !== idx) goTo(idx, {instant:true}); },
    getIndex: () => currentIdx});
  mountDeck(startSlide);
  if (params.get('edit') === '1' && !document.body.classList.contains('obs-clean')) W.GotyEditor.open();

  /* 10. Mirror Mode Receiver & Real-Time Remote Stage Bridge */
  let remoteChannel = null;
  let remoteTimer = 0;
  let lastVideoError = '';
  let userActivated = Boolean(navigator.userActivation?.hasBeenActive);

  function markUserActivated() {
    if (!userActivated) {
      userActivated = true;
      scheduleRemoteState();
    }
  }
  W.addEventListener('pointerdown', markUserActivated, { passive: true });
  W.addEventListener('keydown', markUserActivated, { passive: true });

  function getSlideType(slide) {
    if (!slide) return 'normal';
    if (slide.querySelector('video')) return 'video';
    if (slide.dataset.embedKind === 'roulette') return 'roulette';
    if (slide.dataset.embedKind === 'qna') return 'qna';
    if (slide.dataset.role === 'tension') return 'tension';
    if (slide.dataset.role === 'winner') return 'winner';
    return 'normal';
  }

  function getSlidesMeta() {
    const actLabels = Object.fromEntries(R.ACTS.map((a) => [a.id, a.label]));
    return slides.map((s, idx) => ({
      index: idx,
      num: idx + 1,
      label: s.getAttribute('aria-label') || `슬라이드 ${idx + 1}`,
      act: s.dataset.act || 'opening',
      actLabel: actLabels[s.dataset.act || 'opening'] || '',
      time: s.dataset.time || '',
      kind: getSlideType(s),
      rouletteRound: s.dataset.rouletteRound ? Number(s.dataset.rouletteRound) : null,
    }));
  }

  function getInteractiveState(slide) {
    if (!slide) return { items: [], active: -1 };
    const nodes = [...slide.querySelectorAll('[data-lidx],[data-fidx]')];
    if (!nodes.length) return { items: [], active: -1 };
    let active = -1;
    const items = nodes.map((el, i) => {
      if (el.classList.contains('is-active')) active = i;
      const txt = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 32);
      return { index: i, label: txt || `항목 ${i + 1}` };
    });
    return { items, active };
  }

  function getRouletteRuntime() {
    const iframe = document.querySelector('#sharedRouletteOverlay iframe');
    if (!iframe) return { spinning: false, activeRound: null };
    try {
      const app = iframe.contentWindow?.ROULETTE_APP;
      const doc = iframe.contentDocument;
      const activeTab = doc?.querySelector('.round-tab.active');
      const activeRound = activeTab ? Number(activeTab.dataset.round || activeTab.getAttribute('data-round')) : null;
      const spinning = Boolean(
        app?.isSpinning?.() ||
        doc?.body?.classList.contains('is-spinning') ||
        doc?.querySelector('.is-spinning')
      );
      return { spinning, activeRound };
    } catch (_) {
      return { spinning: false, activeRound: null };
    }
  }

  function getRemoteSnapshot() {
    const slide = slides[currentIdx];
    const vid = slide ? W.LiveVideoPlayer?.getStateForSlide(slide) : null;
    const inter = getInteractiveState(slide);
    const rt = slide?.dataset.embedKind === 'roulette' ? getRouletteRuntime() : { spinning: false, activeRound: null };
    const actObj = R.ACTS.find((a) => a.id === (slide?.dataset.act || 'opening'));
    return {
      index: currentIdx,
      count: slides.length,
      label: slide?.getAttribute('aria-label') || '',
      act: slide?.dataset.act || 'opening',
      actLabel: actObj ? actObj.label : '',
      time: slide?.dataset.time || '',
      kind: getSlideType(slide),
      sfxMuted: Boolean(sfx.muted),
      userActivated: Boolean(userActivated || navigator.userActivation?.hasBeenActive),
      hasVideo: Boolean(vid),
      video: vid,
      videoError: lastVideoError,
      interactiveItems: inter.items,
      interactiveActive: inter.active,
      embedKind: slide?.dataset.embedKind || '',
      rouletteRound: slide?.dataset.rouletteRound ? Number(slide.dataset.rouletteRound) : null,
      rouletteSpinning: rt.spinning,
      obsClean: document.body.classList.contains('obs-clean'),
      studioDock: document.body.classList.contains('studio-dock'),
      studioGuide: document.body.classList.contains('studio-guide'),
    };
  }

  function pushRemoteState(includeMeta = false) {
    if (!remoteChannel || isMirror) return;
    const payload = getRemoteSnapshot();
    if (includeMeta) payload.slidesMeta = getSlidesMeta();
    remoteChannel.send('state', payload);
  }

  scheduleRemoteState = function () {
    if (!remoteChannel || isMirror) return;
    clearTimeout(remoteTimer);
    remoteTimer = W.setTimeout(() => pushRemoteState(false), 90);
  };

  function bindVideoRemoteEvents() {
    deckEl.querySelectorAll('video.ls-video-el').forEach((v) => {
      if (v.__remoteBound) return;
      v.__remoteBound = true;
      for (const ev of ['play', 'pause', 'ended', 'loadedmetadata']) {
        v.addEventListener(ev, () => {
          if (ev === 'play') lastVideoError = '';
          scheduleRemoteState();
        });
      }
    });
  }
  bindVideoRemoteEvents();

  deckEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-lidx],[data-fidx]')) {
      W.setTimeout(() => scheduleRemoteState(), 60);
    }
  });

  function readRoomFromLocation() {
    const qRoom = params.get('room');
    if (qRoom) return W.LiveRemoteTransport?.sanitizeRoom(qRoom) || '';
    const hashMatch = W.location.hash.match(/(?:^|[#&])room=([a-zA-Z0-9_-]+)/);
    if (hashMatch) return W.LiveRemoteTransport?.sanitizeRoom(hashMatch[1]) || '';
    return '';
  }

  function updateRemoteBtnUi(statusObj) {
    const btn = document.getElementById('remoteBtn');
    if (!btn) return;
    if (!remoteChannel) {
      btn.textContent = '리모컨';
      btn.setAttribute('aria-pressed', 'false');
      return;
    }
    const open = statusObj ? statusObj.openCount : 0;
    btn.textContent = open > 0 ? '리모컨 연결됨' : '리모컨 대기';
    btn.setAttribute('aria-pressed', 'true');
  }

  function connectRemoteRoom(roomCode) {
    if (isMirror || !W.LiveRemoteTransport) return null;
    const clean = W.LiveRemoteTransport.sanitizeRoom(roomCode);
    if (!clean) return null;
    if (remoteChannel) {
      if (remoteChannel.room === clean) return remoteChannel;
      remoteChannel.destroy();
    }
    remoteChannel = W.LiveRemoteTransport.createChannel(clean, {
      role: 'stage',
      onStatus(st) {
        updateRemoteBtnUi(st);
        if (st.openCount > 0) pushRemoteState(true);
      },
      onMessage(msg) {
        if (msg.type !== 'cmd') return;
        const p = msg.payload || {};
        const action = p.action;
        if (action === 'hello' || action === 'sync') {
          pushRemoteState(true);
          return;
        }
        if (action === 'goto') {
          const curSlide = slides[currentIdx];
          if (curSlide?.dataset.embedKind === 'roulette' && getRouletteRuntime().spinning) {
            remoteChannel?.send('ack', { ok: false, reason: 'roulette-spinning', cmdId: msg.id });
            return;
          }
          lastVideoError = '';
          const idx = Number(p.index);
          if (Number.isInteger(idx)) goTo(idx);
          return;
        }
        if (action === 'replay') {
          replay();
          return;
        }
        if (action === 'sfx') {
          setSfxMuted(Boolean(p.muted));
          return;
        }
        if (action === 'studioGuide') {
          if (document.body.classList.contains('studio-dock')) {
            document.body.classList.toggle('studio-guide', Boolean(p.enabled));
            pushRemoteState(false);
          }
          return;
        }
        if (action === 'video') {
          const slide = slides[currentIdx];
          const op = p.op;
          if (op === 'pause') {
            W.LiveVideoPlayer?.pauseForSlide(slide);
            lastVideoError = '';
            pushRemoteState(false);
          } else if (op === 'play' || op === 'restart') {
            const fn = op === 'restart' ? W.LiveVideoPlayer?.restartForSlide : W.LiveVideoPlayer?.playForSlide;
            Promise.resolve(fn ? fn(slide) : { ok: false, reason: 'no-video' }).then((res) => {
              lastVideoError = res && !res.ok ? (res.reason || 'play-failed') : '';
              pushRemoteState(false);
            });
          } else if (op === 'seek' && typeof p.seconds === 'number') {
            W.LiveVideoPlayer?.seekForSlide(slide, p.seconds);
            pushRemoteState(false);
          }
          return;
        }
        if (action === 'recapSelect') {
          const slide = slides[currentIdx];
          const nodes = slide ? [...slide.querySelectorAll('[data-lidx],[data-fidx]')] : [];
          const btn = nodes[Number(p.itemIndex)];
          if (btn) {
            btn.click();
            W.setTimeout(() => pushRemoteState(false), 60);
          }
          return;
        }
        if (action === 'rouletteSpin') {
          const slide = slides[currentIdx];
          if (!slide || slide.dataset.embedKind !== 'roulette') return;
          const slideRound = Number(slide.dataset.rouletteRound) || 1;
          if (p.round && Number(p.round) !== slideRound) return;
          const iframe = document.querySelector('#sharedRouletteOverlay iframe');
          try {
            const app = iframe?.contentWindow?.ROULETTE_APP;
            if (app && typeof app.handleSpinOne === 'function') {
              app.switchRound?.(slideRound);
              app.handleSpinOne();
              W.setTimeout(() => pushRemoteState(false), 180);
            }
          } catch (_) {}
          return;
        }
        if (action === 'qnaDraw') {
          const slide = slides[currentIdx];
          if (!slide || slide.dataset.embedKind !== 'qna') return;
          const iframe = slide.querySelector('iframe');
          try {
            iframe?.contentDocument?.getElementById('drawBtn')?.click();
          } catch (_) {}
        }
      },
    });
    updateRemoteBtnUi();
    return remoteChannel;
  }

  if (isMirror) {
    W.addEventListener('message', (e) => {
      if (e.origin !== W.location.origin) return;
      const d = e.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'mirror-goto' && Number.isInteger(d.index)) {
        goTo(d.index, { instant: true });
      } else if (d.type === 'mirror-recap-select' && Number.isInteger(d.itemIndex)) {
        const nodes = slides[currentIdx] ? [...slides[currentIdx].querySelectorAll('[data-lidx],[data-fidx]')] : [];
        nodes[d.itemIndex]?.click();
      }
    });
  } else {
    const initialRoom = readRoomFromLocation();
    if (initialRoom) connectRemoteRoom(initialRoom);

    document.getElementById('remoteBtn')?.addEventListener('click', async () => {
      const room = remoteChannel?.room || W.LiveRemoteTransport.generateRoomCode();
      if (!remoteChannel) {
        connectRemoteRoom(room);
        const u = new URL(W.location.href);
        u.searchParams.set('room', room);
        W.history.replaceState(null, '', u.toString());
      }
      const remoteUrl = new URL('remote/', W.location.href);
      remoteUrl.searchParams.set('room', room);
      let copied = false;
      try {
        await navigator.clipboard.writeText(remoteUrl.toString());
        copied = true;
      } catch (_) {}
      W.prompt(
        copied
          ? '서피스 리모컨 링크를 클립보드에 복사했어. 서피스 브라우저에 붙여넣어 열어줘.'
          : '아래 링크를 서피스 브라우저에 열어줘.',
        remoteUrl.toString()
      );
    });
  }

  W.LiveOBS = {
    goTo,
    next,
    prev,
    replay,
    settleAll,
    toggleDemo,
    toggleOverview,
    toggleFullscreen,
    setSfxMuted,
    getIndex: () => currentIdx,
    getCount: () => slides.length,
    getRemoteSnapshot,
    getSlidesMeta,
    connectRemoteRoom,
  };
  W.__DECK__ = { goTo: (i) => settleAll(i) };
})(window);
