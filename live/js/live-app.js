/* 발굴단 GOTY 2026 — 통합 본방송 37장 OBS 스테이지 컨트롤러 (5-Act 점프 · 개요 O · 클린 H · DEMO D) */
(function (W) {
  'use strict';

  const K = W.RecapKinetic;
  const R = W.LiveShowRenderer;
  const stage = document.getElementById('stage');
  const deckEl = document.getElementById('slidesDeck');
  const railEl = document.getElementById('storyRail');
  const actTabsEl = document.getElementById('actTabs');
  const counterEl = document.getElementById('slideCounter');
  const demoBadgeEl = document.getElementById('demoBadge');
  const ribbonTop = document.getElementById('ribbonTrackTop');
  const ribbonBot = document.getElementById('ribbonTrackBot');
  const overviewDrawer = document.getElementById('overviewDrawer');
  const overviewGrid = document.getElementById('overviewGrid');
  const overviewFilters = document.getElementById('overviewFilters');

  const params = new URLSearchParams(W.location.search);
  if (params.get('obs') === '1' || params.get('clean') === '1') {
    document.body.classList.add('obs-clean');
  }
  let demoMode = params.get('demo') === '1';

  let slides = [];
  let segs = [];
  let actFirstIdx = {};
  let currentIdx = -1;
  let enterRaf1 = 0;
  let enterRaf2 = 0;
  let overviewOpen = false;
  let overviewFilter = 'all';
  const warmedSlides = new Set();

  /* 1. 1920x1080 Viewport Auto-Scale */
  let stageScale = 1;
  function fitStage() {
    stageScale = Math.min(W.innerWidth / 1920, W.innerHeight / 1080);
    stage.style.transform = `translate3d(-50%, -50%, 0) scale(${stageScale.toFixed(6)})`;
  }
  W.addEventListener('resize', fitStage, { passive: true });
  fitStage();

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

  /* 3. Build / Rebuild Deck (supports hot-toggling DEMO mode with D key) */
  function mountDeck(targetIdx = 0) {
    warmedSlides.clear();
    R.buildFullShow(deckEl, { useDemo: demoMode });
    slides = [...deckEl.querySelectorAll('.slide')];
    const COUNT = slides.length;
    railEl.style.setProperty('--slide-count', String(COUNT));
    if (demoBadgeEl) demoBadgeEl.hidden = !demoMode;

    actFirstIdx = {};
    slides.forEach((s, idx) => {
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

    bindTrophyParallax();
    renderOverviewCards();
    currentIdx = -1;
    goTo(Math.max(0, Math.min(COUNT - 1, targetIdx)), { instant: true });
  }

  function warmSlideImages(idx) {
    if (idx < 0 || idx >= slides.length || warmedSlides.has(idx)) return;
    warmedSlides.add(idx);
    const s = slides[idx];
    if (!s) return;
    s.querySelectorAll('img').forEach((img) => {
      img.loading = 'eager';
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    });
  }

  function warmAround(idx) {
    warmSlideImages(idx);
    const sched = W.requestIdleCallback || ((fn) => W.setTimeout(fn, 120));
    sched(() => {
      warmSlideImages(idx + 1);
      warmSlideImages(idx + 2);
      warmSlideImages(idx - 1);
    });
  }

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

  function pauseInactiveVideos(activeSlide) {
    deckEl.querySelectorAll('video').forEach((v) => {
      if (!activeSlide || !activeSlide.contains(v)) {
        try {
          v.pause();
        } catch (_) {}
      }
    });
  }

  function enterSlideContent(slide) {
    cancelPendingEnter();
    slide.classList.remove('is-entered');
    K.resetSlotOdometers(slide);

    const waveSvg = slide.querySelector('#s04WaveSvg');
    if (waveSvg && typeof waveSvg._replayWave === 'function') {
      waveSvg._replayWave();
    }

    enterRaf1 = requestAnimationFrame(() => {
      enterRaf1 = 0;
      enterRaf2 = requestAnimationFrame(() => {
        enterRaf2 = 0;
        slide.classList.add('is-entered');
        K.fireSlotOdometers(slide);
      });
    });
  }

  function updateChromeState(idx) {
    const slide = slides[idx];
    if (!slide) return;
    stage.dataset.surface = slide.dataset.surface || 'obsidian';
    segs.forEach((seg, i) => {
      seg.classList.toggle('is-past', i < idx);
      seg.classList.toggle('is-active', i === idx);
    });
    const curAct = slide.dataset.act || 'opening';
    [...actTabsEl.querySelectorAll('.act-tab')].forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.actJump === curAct);
    });
    if (counterEl) {
      counterEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    }
    const rib = slide.dataset.ribbon;
    const ribbonWrap = stage.querySelector('.bg-kinetic-ribbon');
    if (rib === '') {
      if (ribbonWrap) ribbonWrap.style.opacity = '0';
    } else {
      if (ribbonWrap) ribbonWrap.style.opacity = '';
      const ribVal = rib || 'BALGULDAN GOTY 2026';
      const ribStr = `${ribVal}   ·   ${ribVal}   ·   `;
      if (ribbonTop) ribbonTop.textContent = ribStr;
      if (ribbonBot) ribbonBot.textContent = ribStr;
    }
  }

  function goTo(targetIdx, { instant = false } = {}) {
    const COUNT = slides.length;
    if (!COUNT) return;
    const nextIdx = Math.max(0, Math.min(COUNT - 1, targetIdx));
    if (nextIdx === currentIdx && !instant) return;

    const prevIdx = currentIdx;
    const dir = nextIdx >= prevIdx ? 1 : -1;
    const nextSlide = slides[nextIdx];
    const cutMode = instant ? 'none' : nextSlide.dataset.cut || 'split-shear';

    currentIdx = nextIdx;
    pauseInactiveVideos(nextSlide);
    warmAround(nextIdx);
    if (typeof R.activateSlideEmbeds === 'function') {
      R.activateSlideEmbeds(nextSlide);
    }

    if (instant || prevIdx < 0) {
      cancelPendingEnter();
      K.cancelActiveTransition(slides);
      slides.forEach((s, i) => {
        s.classList.toggle('is-active', i === nextIdx);
        if (i !== nextIdx) s.classList.remove('is-entered');
      });
      updateChromeState(nextIdx);
      enterSlideContent(nextSlide);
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
          if (i === nextIdx) s.classList.add('is-active');
          else if (i !== prevIdx) s.classList.remove('is-active', 'is-entered');
          else s.classList.remove('is-active');
        });
        updateChromeState(nextIdx);
      },
      onEnterContent: () => enterSlideContent(nextSlide),
      onComplete: () => {
        slides.forEach((s, i) => {
          if (i !== currentIdx) s.classList.remove('is-active', 'is-entered', 'is-exiting', 'is-transitioning');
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
    if (currentIdx >= 0 && slides[currentIdx]) enterSlideContent(slides[currentIdx]);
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
    const waveLine = s.querySelector('#s04WaveLine');
    if (waveLine) {
      waveLine.style.transition = 'none';
      waveLine.style.strokeDashoffset = '0';
    }
  }

  /* 4. Overview Drawer (O Key) with Act & TBD Slot Filters */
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

  /* 5. Event Listeners */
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
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === 'Escape') document.activeElement.blur();
      return;
    }

    if (overviewOpen) {
      if (e.key === 'Escape' || e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        toggleOverview(false);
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
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } else if (e.key >= '1' && e.key <= '5') {
      const actObj = R.ACTS[Number(e.key) - 1];
      if (actObj && typeof actFirstIdx[actObj.id] === 'number') {
        e.preventDefault();
        goTo(actFirstIdx[actObj.id]);
      }
    }
  });

  /* Wheel with cooldown (ignore inside scrollable overview or Q&A queue) */
  let lastWheelAt = 0;
  W.addEventListener(
    'wheel',
    (e) => {
      if (overviewOpen || e.target.closest('.ls-qa-queue, .overview-grid')) return;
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

  function bindTrophyParallax() {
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
  }

  /* 6. Static 1-Shot Ambient Gold Dust on 960x540 Canvas */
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

  /* 7. Initial Slide Boot (?slide=1..44 or #sN) */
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
    getIndex: () => currentIdx,
    getCount: () => slides.length,
  };
  W.__DECK__ = { goTo: (i) => settleAll(i) };
})(window);
