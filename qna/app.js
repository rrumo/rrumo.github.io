// 2026 게임발굴단 GOTY — ASK THE CAST Q&A (Random No-Repeat Draw Stage + Lower-Third Overlay)
(function () {
  "use strict";

  const EV = window.BALGULDAN_EVENT;
  const DRAWN_KEY = "balguldan_goty2026_qna_drawn_v2";
  const LIVE_KEY = "balguldan_goty2026_qna_live_v2";
  const MUTE_KEY = "balguldan_goty2026_qna_muted_v2";
  const BUS_NAME = "balguldan_goty2026_qna_bus_v2";

  const params = new URLSearchParams(window.location.search);
  const IS_OVERLAY = params.get("overlay") === "1" || params.get("mode") === "overlay";
  const IS_OBS_PURE = params.get("obs") === "1";
  const IS_EMBED = params.get("embed") === "1";
  if (params.get("rm") === "1") document.documentElement.classList.add("reduced-motion");

  const TARGET_DEFS = [
    { id: "all", label: "전체", match: null, badge: "", avatar: "../assets/balguldan-logo.webp", isLogo: true },
    { id: "team", label: "공통", match: "발굴단 전체", badge: "발굴단 전체에게", avatar: "../assets/balguldan-logo.webp", isLogo: true },
    { id: "nohpd", label: "노피디", match: "노피디", badge: "노피디에게", avatar: "../assets/members/nohpd.png", isLogo: false },
    { id: "rrumo", label: "루모", match: "루모", badge: "루모에게", avatar: "../assets/members/rrumo.png", isLogo: false },
    { id: "sonyahee", label: "손야희", match: "손야희", badge: "손야희에게", avatar: "../assets/members/sonyahee.png", isLogo: false },
    { id: "weezlo", label: "위즐로", match: "위즐로", badge: "위즐로에게", avatar: "../assets/members/weezlo.png", isLogo: false }
  ];

  if (EV && Array.isArray(EV.members)) {
    for (const m of EV.members) {
      const found = TARGET_DEFS.find((t) => t.id === m.id);
      if (found && m.avatar) found.avatar = EV.resolveAsset(m.avatar, "../");
    }
  }

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const ALL_QUESTIONS = (Array.isArray(window.GOTY_CURATED_QNA) ? window.GOTY_CURATED_QNA : [])
    .filter((q) => q && q.content)
    .map((q, idx) => {
      const tInfo = resolveTargetInfo(q.target);
      return {
        id: String(q.id || `q_${idx}`),
        target: tInfo.match,
        targetId: tInfo.id,
        content: String(q.content).trim()
      };
    });

  // Display-only corrections. Draw IDs, ordering and source answers never change.
  const copyById = new Map();
  const displayText = q => copyById.get('q.' + q.id) ?? q.content;
  const copyLabel = text => copyById.get(text) ?? text;
  if (IS_EMBED) window.deckCopy = {
    fields: [
      ...ALL_QUESTIONS.map(q => ({ id:'q.'+q.id, text:q.content, kind:'질문 · '+q.target, selector:'#stageQuestionBody' })),
      ...TARGET_DEFS.filter(t=>t.id!=='all').flatMap(t=>[t.label,t.badge]).concat(['질문 뽑기','질문 뽑는 중...','질문 완료'])
        .map(text=>({id:text,text,kind:'Q&A 표시',selector: text.startsWith('질문') ? '#drawBtn' : '#standbyCastGrid'}))
    ],
    set(id,value) {
      if (copyById.get(id)===value) return;
      copyById.set(id,value);
      if (!isDrawing) { renderUI(); applyLiveDisplay(false); }
    }
  };
  let filterTarget = "all";
  let drawnIds = new Set(loadJSON(DRAWN_KEY, []));
  let liveState = Object.assign({ isLive: false, question: null, rev: 0 }, loadJSON(LIVE_KEY, {}));
  let muted = Boolean(loadJSON(MUTE_KEY, false));
  let isDrawing = false;
  let lastRenderedRev = -1;
  let audioCtx = null;
  let toastTimer = null;

  const bus = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(BUS_NAME) : null;

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function resolveTargetInfo(targetRaw) {
    const t = String(targetRaw || "").trim();
    const hit = TARGET_DEFS.find((d) => d.match && (d.match === t || d.id === t));
    return hit || TARGET_DEFS[1];
  }

  function getLengthTier(text, isLowerThird) {
    const s = String(text || "");
    const len = s.length;
    const lines = s.split("\n").length;
    if (isLowerThird) {
      if (len <= 28 && lines <= 1) return "tier-xl";
      if (len <= 68 && lines <= 2) return "tier-lg";
      if (len <= 135) return "tier-md";
      return "tier-sm";
    }
    if (len <= 26 && lines <= 2) return "tier-xl";
    if (len <= 76 && lines <= 3) return "tier-lg";
    if (len <= 155) return "tier-md";
    return "tier-sm";
  }

  function secureRandomIndex(max) {
    if (max <= 1) return 0;
    try {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return arr[0] % max;
    } catch {
      return Math.floor(Math.random() * max);
    }
  }

  function showToast(msg, isError) {
    const el = $("toast");
    if (!el || IS_OVERLAY || IS_OBS_PURE) return;
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), isError ? 3000 : 2000);
  }

  /* ---------------- Web Audio SFX (Lucky-Draw Style) ---------------- */
  function ensureAudio() {
    if (muted) return null;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playTickSound(progress) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + (1 - progress) * 320, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {}
  }

  function playRevealSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = now + i * 0.055;
        osc.type = i === 3 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.09, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.6);
      });
    } catch {}
  }

  /* ---------------- Pool Helpers ---------------- */
  function getPoolForTarget(targetId) {
    const def = TARGET_DEFS.find((t) => t.id === targetId);
    if (!def || !def.match) return ALL_QUESTIONS;
    return ALL_QUESTIONS.filter((q) => q.target === def.match);
  }

  function getRemainingForTarget(targetId) {
    return getPoolForTarget(targetId).filter((q) => !drawnIds.has(q.id));
  }

  /* ---------------- Card Rendering ---------------- */
  function renderCardContent(q) {
    const tInfo = resolveTargetInfo(q.target);
    const avWrap = $("stageAvatarWrap");
    const avImg = $("stageAvatarImg");
    avWrap.classList.toggle("is-logo", tInfo.isLogo);
    avImg.src = tInfo.avatar;
    avImg.alt = tInfo.label;
    $("stageTargetBadge").textContent = copyLabel(tInfo.badge);
    const bodyEl = $("stageQuestionBody");
    bodyEl.className = "stage-q-body " + getLengthTier(displayText(q), false);
    bodyEl.textContent = displayText(q);
  }

  function publishLiveState(nextLive) {
    liveState = {
      isLive: Boolean(nextLive.isLive && nextLive.question),
      question: nextLive.question || null,
      rev: Date.now()
    };
    saveJSON(LIVE_KEY, liveState);
    if (bus) {
      try { bus.postMessage(liveState); } catch {}
    }
    applyLiveDisplay(true);
  }

  function applyLiveDisplay(animateSwitch) {
    if (liveState.rev === lastRenderedRev) return;
    const wasAlreadyLive = lastRenderedRev !== -1 && $("ltBar") && $("ltBar").classList.contains("is-live");
    lastRenderedRev = liveState.rev;

    const q = liveState.question;
    const isLive = Boolean(liveState.isLive && q);

    const standbyEl = $("stageStandby");
    const cardEl = $("stageCard");
    if (standbyEl && cardEl) {
      if (!isLive) {
        cardEl.hidden = true;
        cardEl.classList.remove("is-rolling", "is-revealed");
        standbyEl.hidden = false;
      } else {
        standbyEl.hidden = true;
        cardEl.hidden = false;
        renderCardContent(q);
        if (animateSwitch) {
          cardEl.classList.remove("is-rolling", "is-revealed");
          void cardEl.offsetWidth;
          cardEl.classList.add("is-revealed");
        }
      }
    }

    const ltBar = $("ltBar");
    if (ltBar) {
      if (!isLive) {
        ltBar.classList.remove("is-live", "is-switching");
      } else {
        const tInfo = resolveTargetInfo(q.target);
        const avWrap = $("ltAvatarWrap");
        const avImg = $("ltAvatarImg");
        avWrap.classList.toggle("is-logo", tInfo.isLogo);
        avImg.src = tInfo.avatar;
        avImg.alt = tInfo.label;
        $("ltTargetBadge").textContent = copyLabel(tInfo.badge);
        const ltCompactText = displayText(q).replace(/\n{2,}/g, "\n");
        const ltBody = $("ltQuestionBody");
        ltBody.className = "lt-question " + getLengthTier(ltCompactText, true);
        ltBody.textContent = ltCompactText;

        ltBar.classList.add("is-live");
        if (wasAlreadyLive && animateSwitch) {
          ltBar.classList.remove("is-switching");
          void ltBar.offsetWidth;
          ltBar.classList.add("is-switching");
        }
      }
    }
  }

  function positionTargetPill() {
    const tabsEl = $("targetTabs");
    if (!tabsEl) return;
    const pill = tabsEl.querySelector(".stage-tab-pill");
    const activeBtn = tabsEl.querySelector(".stage-t-tab.active");
    if (!pill || !activeBtn) return;
    const left = activeBtn.offsetLeft;
    const top = activeBtn.offsetTop;
    const w = activeBtn.offsetWidth;
    if (w <= 0) return;
    pill.style.width = `${w}px`;
    pill.style.transform = `translate(${left}px, ${top - 4}px)`;
    pill.classList.add("is-ready");
  }

  let prevBadgeText = "";
  function renderUI() {
    if (IS_OVERLAY) return;

    const totalPool = getPoolForTarget(filterTarget);
    const remaining = getRemainingForTarget(filterTarget);

    const badge = $("stageCountBadge");
    if (badge) {
      const nextText = `${remaining.length} / ${totalPool.length}`;
      badge.textContent = nextText;
      if (prevBadgeText && prevBadgeText !== nextText) {
        badge.classList.remove("is-pulsing");
        void badge.offsetWidth;
        badge.classList.add("is-pulsing");
      }
      prevBadgeText = nextText;
    }

    const muteBtn = $("muteBtn");
    if (muteBtn) {
      muteBtn.innerHTML = muted
        ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`
        : `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`;
    }

    const totalCountEl = $("standbyTotalCount");
    if (totalCountEl) totalCountEl.textContent = String(ALL_QUESTIONS.length);

    const standbyGrid = $("standbyCastGrid");
    if (standbyGrid) {
      standbyGrid.innerHTML = TARGET_DEFS.filter((t) => t.id !== "all")
        .map((t) => {
          const rem = getRemainingForTarget(t.id).length;
          const tot = getPoolForTarget(t.id).length;
          const pct = tot > 0 ? Math.round((rem / tot) * 100) : 0;
          const isSel = filterTarget === t.id;
          return `
            <button type="button" class="standby-cast-card ${isSel ? "is-selected" : ""} ${rem === 0 ? "is-depleted" : ""}" data-standby-target="${t.id}" aria-pressed="${isSel}">
              <div class="standby-cast-card__avatar ${t.isLogo ? "is-logo" : ""}">
                <img src="${esc(t.avatar)}" alt="${esc(copyLabel(t.label))}" />
              </div>
              <span class="standby-cast-card__name">${esc(copyLabel(t.label))}</span>
              <span class="standby-cast-card__count">${rem} / ${tot}건</span>
              <span class="standby-cast-card__meter" aria-hidden="true"><span style="width:${pct}%"></span></span>
            </button>`;
        })
        .join("");
    }

    const resetBtn = $("resetDrawnBtn");
    if (resetBtn) resetBtn.disabled = isDrawing || drawnIds.size === 0;

    const tabsEl = $("targetTabs");
    if (tabsEl) {
      let pill = tabsEl.querySelector(".stage-tab-pill");
      const existingBtns = tabsEl.querySelectorAll(".stage-t-tab");
      if (!pill || existingBtns.length !== TARGET_DEFS.length) {
        tabsEl.innerHTML =
          `<span class="stage-tab-pill" aria-hidden="true"></span>` +
          TARGET_DEFS.map((t) => {
            const rem = getRemainingForTarget(t.id).length;
            const isAct = t.id === filterTarget;
            return `<button type="button" role="tab" aria-selected="${isAct}" class="stage-t-tab ${isAct ? "active" : ""} ${rem === 0 ? "is-empty" : ""}" data-target="${t.id}" ${isDrawing ? "disabled" : ""}>${esc(copyLabel(t.label))} <b>${rem}</b></button>`;
          }).join("");
      } else {
        TARGET_DEFS.forEach((t, idx) => {
          const btn = existingBtns[idx];
          const rem = getRemainingForTarget(t.id).length;
          const isAct = t.id === filterTarget;
          btn.classList.toggle("active", isAct);
          btn.classList.toggle("is-empty", rem === 0);
          btn.setAttribute("aria-selected", String(isAct));
          btn.disabled = isDrawing;
          btn.innerHTML = `${esc(copyLabel(t.label))} <b>${rem}</b>`;
        });
      }
      requestAnimationFrame(positionTargetPill);
    }

    const drawBtn = $("drawBtn");
    if (drawBtn) {
      drawBtn.disabled = isDrawing || remaining.length === 0;
      const labelEl = drawBtn.querySelector("span");
      if (labelEl) {
        if (isDrawing) labelEl.textContent = copyLabel("질문 뽑는 중...");
        else if (remaining.length === 0) labelEl.textContent = copyLabel("질문 완료");
        else labelEl.textContent = copyLabel("질문 뽑기");
      }
    }
  }

  /* ---------------- Random Draw Animation ---------------- */
  function animateDrawToQuestion(pool, chosen) {
    return new Promise((resolve) => {
      const standbyEl = $("stageStandby");
      const cardEl = $("stageCard");
      standbyEl.hidden = true;
      cardEl.hidden = false;
      cardEl.classList.remove("is-revealed");
      cardEl.classList.add("is-rolling");

      const displayPool = pool.length >= 2 ? pool : ALL_QUESTIONS;
      const totalSteps = pool.length <= 1 ? 6 : 14;
      let step = 0;
      let cursor = secureRandomIndex(displayPool.length);

      const tick = () => {
        step++;
        const progress = step / totalSteps;
        if (step >= totalSteps) {
          cardEl.classList.remove("is-rolling");
          renderCardContent(chosen);
          resolve();
          return;
        }
        cursor = (cursor + 1) % displayPool.length;
        renderCardContent(displayPool[cursor]);
        playTickSound(progress);
        const delay = Math.round(32 + Math.pow(progress, 2.2) * 105);
        setTimeout(tick, delay);
      };
      tick();
    });
  }

  async function handleDraw() {
    if (isDrawing || IS_OVERLAY) return;
    const remaining = getRemainingForTarget(filterTarget);
    if (!remaining.length) {
      showToast("남은 질문이 없습니다. 초기화하거나 다른 대상을 선택해 주세요.", true);
      return;
    }

    isDrawing = true;
    renderUI();

    const chosen = remaining[secureRandomIndex(remaining.length)];
    try {
      await animateDrawToQuestion(remaining, chosen);
      drawnIds.add(chosen.id);
      saveJSON(DRAWN_KEY, Array.from(drawnIds));
      playRevealSound();
      publishLiveState({ isLive: true, question: chosen });
    } finally {
      isDrawing = false;
      renderUI();
    }
  }

  function handleReset() {
    if (isDrawing) return;
    drawnIds = new Set();
    saveJSON(DRAWN_KEY, []);
    publishLiveState({ isLive: false, question: null });
    renderUI();
    showToast(`질문 ${ALL_QUESTIONS.length}개를 모두 초기화했습니다.`);
  }

  function updateOverlayScale() {
    if (!IS_OVERLAY) return;
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080) || 1;
    document.documentElement.style.setProperty("--overlay-scale", scale.toFixed(5));
  }

  function bindEvents() {
    window.addEventListener("resize", () => {
      updateOverlayScale();
      positionTargetPill();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(positionTargetPill);
    }

    window.addEventListener("storage", (e) => {
      if (e.key === LIVE_KEY && e.newValue) {
        try {
          liveState = JSON.parse(e.newValue);
          applyLiveDisplay(true);
        } catch {}
      } else if (e.key === DRAWN_KEY && e.newValue && !IS_OVERLAY) {
        drawnIds = new Set(loadJSON(DRAWN_KEY, []));
        renderUI();
      }
    });

    if (bus) {
      bus.onmessage = (ev) => {
        if (ev && ev.data && typeof ev.data.rev === "number") {
          liveState = ev.data;
          applyLiveDisplay(true);
        }
      };
    }

    if (IS_OVERLAY) {
      setInterval(() => {
        const latest = loadJSON(LIVE_KEY, null);
        if (latest && typeof latest.rev === "number" && latest.rev !== liveState.rev) {
          liveState = latest;
          applyLiveDisplay(true);
        }
      }, 400);
      return;
    }

    $("drawBtn").addEventListener("click", handleDraw);
    $("resetDrawnBtn").addEventListener("click", handleReset);
    $("muteBtn").addEventListener("click", () => {
      muted = !muted;
      saveJSON(MUTE_KEY, muted);
      renderUI();
    });

    $("targetTabs").addEventListener("click", (e) => {
      if (isDrawing) return;
      const btn = e.target.closest("[data-target]");
      if (!btn) return;
      filterTarget = btn.dataset.target;
      renderUI();
    });

    $("standbyCastGrid")?.addEventListener("click", (e) => {
      if (isDrawing) return;
      const card = e.target.closest("[data-standby-target]");
      if (!card) return;
      filterTarget = card.dataset.standbyTarget;
      renderUI();
    });

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const active = document.activeElement;
      const onOtherInteractive = active && active !== document.body && active !== $("drawBtn") && ["BUTTON", "A", "INPUT", "TEXTAREA", "SELECT"].includes(active.tagName);
      if (e.code === "Space" || e.key === "Enter") {
        if (onOtherInteractive) return;
        e.preventDefault();
        handleDraw();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        muted = !muted;
        saveJSON(MUTE_KEY, muted);
        renderUI();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        handleReset();
      }
    });
  }

  function boot() {
    if (IS_OVERLAY) {
      document.body.className = "mode-overlay";
      updateOverlayScale();
    } else {
      document.body.className = "mode-stage";
      if (IS_OBS_PURE) document.body.classList.add("is-obs-clean");
      if (IS_EMBED) document.body.classList.add("is-embed");
    }

    // Drop any stale drawn IDs that no longer exist in the current curated question set
    const validIds = new Set(ALL_QUESTIONS.map((q) => q.id));
    drawnIds = new Set(Array.from(drawnIds).filter((id) => validIds.has(id)));
    saveJSON(DRAWN_KEY, Array.from(drawnIds));

    // Clear stale liveState if its question is not in the current dataset
    if (liveState.question && !validIds.has(liveState.question.id)) {
      liveState = { isLive: false, question: null, rev: Date.now() };
      saveJSON(LIVE_KEY, liveState);
    }

    bindEvents();
    applyLiveDisplay(false);
    renderUI();
  }

  boot();
})();
