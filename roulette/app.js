// Balguldan GOTY 2026 — Standalone Mini Roulette Web
(function () {
  const EV = window.BALGULDAN_EVENT;
  const STORAGE_KEY = "balguldan_goty2026_roulette_state_v3";
  const LEGACY_STORAGE_KEY = "balguldan_goty2026_roulette_state_v2";
  const TOKEN_KEY = "balguldan_goty2026_admin_token";
  const ROUND_IDS = [1, 2, 3, 4];

  const ROUNDS = (EV && EV.roulette && EV.roulette.rounds) || {
    1: { id: 1, badge: "ROUND 1", shortTitle: "ROUND 1", slots: 5, defaultPrize: "기적의 분식집 스팀키", slotPrizes: ["기적의 분식집 스팀키", "기적의 분식집 스팀키", "기적의 분식집 스팀키", "썸썸편의점 스팀키", "썸썸편의점 스팀키"], hasGrandSlot: false },
    2: { id: 2, badge: "ROUND 2", shortTitle: "ROUND 2", slots: 5, defaultPrize: "메타포 리판타지오 초회 특전판 (닌텐도 스위치 2)", slotPrizes: ["메타포 리판타지오 초회 특전판 (닌텐도 스위치 2)", "귀멸의 칼날 히노카미 혈풍담 2 닌텐도 스위치 2 에디션", "용과 같이 극 3 초회 특전판 (닌텐도 스위치 2)", "스튜피드 네버 다이즈 (PS5)", "풋볼 매니저 27 콘솔 (PS5)"], hasGrandSlot: false },
    3: { id: 3, badge: "ROUND 3", shortTitle: "ROUND 3", slots: 4, defaultPrize: "CDPR 사이버펑크 엣지러너 2 음료 패키지", slotPrizes: ["CDPR 사이버펑크 엣지러너 2 음료 패키지", "게임발굴단 머그컵", "게임발굴단 머그컵", "게임발굴단 머그컵"], hasGrandSlot: false },
    4: { id: 4, badge: "FINAL", shortTitle: "ROUND 4 · FINAL", slots: 1, defaultPrize: "GTA6 듀얼센스", slotPrizes: ["GTA6 듀얼센스"], hasGrandSlot: true },
  };
  const GRAND_PRIZE = (EV && EV.roulette && EV.roulette.grandPrize) || "GTA6 듀얼센스";
  const PRIZE_PRESETS = (EV && EV.roulette && EV.roulette.prizePresets) || [
    "GTA6 듀얼센스",
    "메타포 리판타지오 초회 특전판 (닌텐도 스위치 2)",
    "귀멸의 칼날 히노카미 혈풍담 2 닌텐도 스위치 2 에디션",
    "용과 같이 극 3 초회 특전판 (닌텐도 스위치 2)",
    "스튜피드 네버 다이즈 (PS5)",
    "풋볼 매니저 27 콘솔 (PS5)",
    "CDPR 사이버펑크 엣지러너 2 음료 패키지",
    "게임발굴단 머그컵",
    "기적의 분식집 스팀키",
    "썸썸편의점 스팀키",
  ];
  const LEGACY_REMOVED_PRIZES = new Set([
    "CFK 게임 한정판",
    "세가 패키지+게임 코드 & 굿즈",
    "피날레 1등 스페셜 경품 / 애장품",
  ]);

  function getSlotDefaultPrize(roundNum, slotIdx) {
    const def = ROUNDS[roundNum];
    if (!def) return "";
    if (Array.isArray(def.slotPrizes) && def.slotPrizes[slotIdx]) {
      return def.slotPrizes[slotIdx];
    }
    return def.defaultPrize || "";
  }

  const SAMPLE_30 = [
    "발굴단원_루모팬", "야희님최고", "노피디의편집실", "위즐로라이크장인", "이솝우화게이머",
    "페르소나4골든인생작", "세가의아들2026", "사이버펑크엣지러너", "성남시콘솔유저", "역전재판이의있소",
    "단간론파초고교급", "레이튼교수의모자", "젤다의전설하이랄", "스위치2대기중", "인디게임발굴러",
    "클레르옵스퀴르33", "하데스2신화", "슬레이더스파이어", "발라트로조커", "데이브더다이버",
    "산나비금마리", "스텔라블레이드", "P의거짓크라트", "용과같이카스가", "메타포리판타지오",
    "몬스터헌터와일즈", "엘든링그림자", "파이널판타지7리버스", "아스트로봇GOTY", "밤샘라이브출석러",
  ];

  const HEADER_BLACKLIST = new Set(["닉네임", "유튜브 닉네임", "유튜브 실시간 채팅 닉네임", "채팅 닉네임", "nickname", "타임스탬프"]);

  let state = {
    entrantsRaw: "",
    entrantEmails: {}, // { lowerNickname: email } — 방송 화면 비노출, 당첨자 복사 시 내부 출력 전용
    autoSync: false,
    autoDedupe: true,
    currentRound: 1,
    prizeText: getSlotDefaultPrize(1, 0),
    roundPrizes: {
      1: getSlotDefaultPrize(1, 0),
      2: getSlotDefaultPrize(2, 0),
      3: getSlotDefaultPrize(3, 0),
      4: getSlotDefaultPrize(4, 0),
    },
    winners: { 1: [], 2: [], 3: [], 4: [] },
    excludedNoShows: [],
    muted: false,
    fastSpin: false,
  };

  let isSpinning = false;
  let autoSyncTimer = null;
  let audioCtx = null;
  let confettiParticles = [];
  let confettiRaf = null;

  const $ = (id) => document.getElementById(id);
  const escHtml = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let toastTimer = null;
  function setToast(msg, isError = false) {
    const el = $("toast");
    if (!el || !msg) return;
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), isError ? 3400 : 2400);
  }

  // Keep a no-show's prize in its original slot until a replacement is drawn.
  function nextSlotIndex(list) {
    const pending = list.findIndex(entry => !entry?.name);
    return pending < 0 ? list.length : pending;
  }

  function nextPrizeFor(round) {
    const list = state.winners[round];
    const i = Math.min(nextSlotIndex(list), ROUNDS[round].slots - 1);
    return list[i]?.prize || getSlotDefaultPrize(round, i);
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const p = JSON.parse(saved);
        state = {
          ...state, ...p,
          entrantEmails: { ...(p.entrantEmails || {}) },
          roundPrizes: { ...state.roundPrizes, ...(p.roundPrizes || {}) },
          winners: { 1: [], 2: [], 3: [], 4: [], ...(p.winners || {}) },
          excludedNoShows: Array.isArray(p.excludedNoShows) ? p.excludedNoShows : [],
        };
        let migrated = false;
        if (!ROUNDS[state.currentRound]) {
          state.currentRound = 1;
          migrated = true;
        }
        for (const r of ROUND_IDS) {
          if (!state.roundPrizes[r] || LEGACY_REMOVED_PRIZES.has(state.roundPrizes[r])) {
            state.roundPrizes[r] = nextPrizeFor(r);
            migrated = true;
          }
        }
        if (!state.prizeText || LEGACY_REMOVED_PRIZES.has(state.prizeText)) {
          state.prizeText = state.roundPrizes[state.currentRound] || getSlotDefaultPrize(state.currentRound, 0);
          migrated = true;
        }
        if (migrated) saveState();
      } else {
        // One-time migration: carry over synced entrants & emails from v2 without carrying stale 3-round prizes
        const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          const lp = JSON.parse(legacyRaw);
          if (lp.entrantsRaw) state.entrantsRaw = String(lp.entrantsRaw);
          if (lp.entrantEmails && typeof lp.entrantEmails === "object") state.entrantEmails = { ...lp.entrantEmails };
          if (typeof lp.autoSync === "boolean") state.autoSync = lp.autoSync;
          saveState();
        }
      }
    } catch {}
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  const TS_OR_ID_RE = /^(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|[qv]_[a-z0-9_]+|ld_[a-z0-9_]+|[0-9a-f]{8}-[0-9a-f]{4}-)/i;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const TARGET_NAMES = new Set(["발굴단 전체", "노피디", "루모", "손야희", "위즐로", "이솝", "익명"]);

  function parseLineEntry(line) {
    let s = String(line || "").trim();
    if (!s) return { name: "", email: "" };
    let email = "";
    if (s.includes("\t")) {
      const parts = s.split("\t").map((p) => p.trim()).filter(Boolean);
      const emailPart = parts.find((p) => EMAIL_RE.test(p));
      if (emailPart) email = emailPart.toLowerCase();
      const candidates = parts.filter((p) => !TS_OR_ID_RE.test(p) && !EMAIL_RE.test(p) && !HEADER_BLACKLIST.has(p.toLowerCase()));
      const nickCandidate =
        candidates.find((p) => !TARGET_NAMES.has(p) && p.length <= 32) ||
        candidates.find((p) => p.length <= 32) ||
        candidates[0] ||
        "";
      s = nickCandidate;
    } else if (EMAIL_RE.test(s)) {
      return { name: "", email: "" };
    }
    if (!s || s === "익명" || HEADER_BLACKLIST.has(s.toLowerCase())) return { name: "", email: "" };
    return { name: s, email };
  }

  function parseEntrants(rawText, dedupe) {
    const rawList = [];
    for (const line of String(rawText || "").split(/\r?\n/)) {
      const { name, email } = parseLineEntry(line);
      if (name) {
        rawList.push(name);
        if (email) state.entrantEmails[name.toLowerCase()] = email;
      }
    }
    if (!dedupe) return { rawList, uniqueList: rawList };
    const seen = new Set();
    const uniqueList = [];
    for (const name of rawList) {
      const key = name.toLowerCase();
      if (!seen.has(key)) { seen.add(key); uniqueList.push(name); }
    }
    return { rawList, uniqueList };
  }

  function getAllExcludedSet() {
    const ex = new Set();
    for (const r of ROUND_IDS) {
      for (const w of state.winners[r] || []) if (w && w.name) ex.add(w.name.toLowerCase());
    }
    for (const ns of state.excludedNoShows || []) if (ns) ex.add(String(ns).toLowerCase());
    return ex;
  }

  function getPoolStats() {
    const { rawList, uniqueList } = parseEntrants(state.entrantsRaw, true);
    const activeBase = state.autoDedupe ? uniqueList : rawList;
    const excluded = getAllExcludedSet();
    const eligible = activeBase.filter((n) => !excluded.has(n.toLowerCase()));
    const totalWinners = ROUND_IDS.reduce((sum, r) => sum + state.winners[r].filter(w => w?.name).length, 0);
    return { rawList, uniqueList, eligible, totalWinners };
  }

  function secureRandomIndex(max) {
    if (max <= 1) return 0;
    try { const arr = new Uint32Array(1); crypto.getRandomValues(arr); return arr[0] % max; }
    catch { return Math.floor(Math.random() * max); }
  }

  /* ---------------- Web Audio API Synthesized SFX ---------------- */
  function ensureAudio() {
    if (state.muted) return null;
    try {
      if (!audioCtx) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) audioCtx = new Ctx(); }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch { return null; }
  }

  function playTickSound(progress) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + (1 - progress) * 340, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.05);
    } catch {}
  }

  function playFanfareSound(isGrand) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = isGrand ? [415.3, 523.25, 622.25, 830.61, 1046.5] : [415.3, 523.25, 622.25, 830.61];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = now + i * 0.065;
        osc.type = i === notes.length - 1 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.11, t0 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.85);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t0); osc.stop(t0 + 0.9);
      });
    } catch {}
  }

  /* ---------------- Gold Confetti Burst ---------------- */
  const prefersReducedMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function burstGoldConfetti(count = 72) {
    if (prefersReducedMotion()) return;
    const canvas = $("confettiCanvas");
    if (!canvas) return;
    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    const colors = ["#F3D992", "#E5C158", "#FFF3C4", "#C89632", "#F5F0E6"];
    const cx = canvas.width * 0.5, cy = canvas.height * 0.44;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, speed = 4 + Math.random() * 11;
      confettiParticles.push({
        x: cx + (Math.random() - 0.5) * 160, y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 4.5,
        w: 6 + Math.random() * 7, h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 0.25,
        color: colors[i % colors.length], life: 1.0, decay: 0.012 + Math.random() * 0.01,
      });
    }
    if (!confettiRaf) {
      const tick = () => {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiParticles = confettiParticles.filter((p) => p.life > 0);
        for (const p of confettiParticles) {
          p.x += p.vx; p.y += p.vy; p.vy += 0.26; p.vx *= 0.985; p.rot += p.vrot; p.life -= p.decay;
          ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
        }
        confettiRaf = confettiParticles.length > 0 ? requestAnimationFrame(tick) : null;
      };
      confettiRaf = requestAnimationFrame(tick);
    }
  }

  /* ---------------- UI Rendering ---------------- */
  // Presentation labels only. Prize assignments and claim exports use the original values.
  const displayCopy = new Map();
  const shown = text => displayCopy.get(text) ?? text;
  if (new URLSearchParams(location.search).get("embed") === "1") {
    const prizes = [...new Set(Object.values(ROUNDS).flatMap(r => r.slotPrizes || []))];
    window.deckCopy = {
      fields: [
        ...prizes.map(text => ({id:text,text,kind:"경품 표시",selector:"#stagePrizeTitle"})),
        ...["추첨 시작","추첨 완료","재추첨","당첨자","추첨 대기","피날레 1등","번"].map(text =>
          ({id:text,text,kind:"추첨 표시",selector:text==="추첨 대기"?"#reelMainText":"#spinOneBtn"}))
      ],
      set(id,value) {
        if (displayCopy.get(id)===value) return;
        displayCopy.set(id,value);
        if (!isSpinning) {
          if(id==="추첨 대기" && !state.winners[state.currentRound]?.some(w=>w?.name)) $("reelMainText").textContent=value;
          renderUI();
        }
      }
    };
  }
  function positionRoundPill() {
    const pill = $("roundTabPill");
    const activeBtn = document.querySelector(".round-tab.active");
    if (!pill || !activeBtn) return;
    const w = activeBtn.offsetWidth;
    if (w <= 0) return;
    pill.style.width = `${w}px`;
    pill.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
    pill.classList.add("is-ready");
  }

  let prevEligibleCount = null;
  function renderUI() {
    const roundDef = ROUNDS[state.currentRound];
    const roundList = state.winners[state.currentRound] || [];
    const stats = getPoolStats();

    document.querySelectorAll(".round-tab").forEach((btn) => {
      const isAct = Number(btn.dataset.round) === state.currentRound;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
      btn.disabled = isSpinning;
    });
    requestAnimationFrame(positionRoundPill);

    const eligibleEl = $("stageEligibleCount");
    eligibleEl.textContent = stats.eligible.length;
    if (prevEligibleCount !== null && prevEligibleCount !== stats.eligible.length) {
      eligibleEl.classList.remove("is-pulsing");
      void eligibleEl.offsetWidth;
      eligibleEl.classList.add("is-pulsing");
    }
    prevEligibleCount = stats.eligible.length;
    $("rawCountLabel").textContent = stats.rawList.length;
    $("uniqueCountLabel").textContent = stats.uniqueList.length;
    $("eligibleCountLabel").textContent = stats.eligible.length;

    const badgeEl = $("roundBadgeLabel"); if (badgeEl) badgeEl.textContent = roundDef.badge;
    $("stagePrizeTitle").textContent = shown(state.prizeText || roundDef.defaultPrize);
    if (document.activeElement !== $("prizeCustomInput")) $("prizeCustomInput").value = state.prizeText;
    const sel = $("prizePresetSelect");
    if (Array.from(sel.options).some((o) => o.value === state.prizeText)) sel.value = state.prizeText;

    const muteIcon = state.muted
      ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`
      : `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`;
    $("muteBtn").innerHTML = muteIcon;
    if ($("autoSyncCheck")) $("autoSyncCheck").checked = Boolean(state.autoSync);
    $("autoDedupeCheck").checked = Boolean(state.autoDedupe);
    $("fastSpinCheck").checked = Boolean(state.fastSpin);

    const grid = $("winnerSlotsGrid");
    grid.style.setProperty("--slot-cols", String(roundDef.slots));
    grid.dataset.cols = String(roundDef.slots);
    const filledCount = roundList.filter(w => w?.name).length;
    $("slotsSectionTitle").textContent = `${shown("당첨자")} ${filledCount} / ${roundDef.slots}`;

    const cards = [];
    for (let i = 0; i < roundDef.slots; i++) {
      const entry = roundList[i];
      const isGrand = roundDef.hasGrandSlot && i === roundDef.slots - 1;
      const slotBadge = isGrand ? shown("피날레 1등") : `${i + 1}${shown("번")}`;
      const plannedPrize = entry?.prize || getSlotDefaultPrize(state.currentRound, i);
      cards.push(entry?.name ? `
        <div class="slot-card filled ${isGrand ? "is-grand" : ""}" data-slot-index="${i}" data-winner-name="${escHtml(entry.name)}">
          <div class="slot-top">
            <span class="slot-idx">${escHtml(slotBadge)}</span>
            <button type="button" class="redraw-btn" data-redraw="${i}" title="재추첨" aria-label="재추첨" ${isSpinning ? "disabled" : ""}>${escHtml(shown("재추첨"))}</button>
          </div>
          <div class="slot-winner-name">${escHtml(entry.name)}</div>
          <div class="slot-prize-sub">${escHtml(shown(entry.prize))}</div>
        </div>` : `
        <div class="slot-card ${isGrand ? "is-grand" : ""}" data-slot-index="${i}">
          <div class="slot-top"><span class="slot-idx">${escHtml(slotBadge)}</span></div>
          <div class="slot-winner-name">—</div>
          ${plannedPrize ? `<div class="slot-prize-sub is-planned">${escHtml(shown(plannedPrize))}</div>` : ""}
        </div>`);
    }
    grid.innerHTML = cards.join("");

    const remainingSlots = roundDef.slots - filledCount;
    $("spinOneBtn").disabled = isSpinning || remainingSlots <= 0 || stats.eligible.length === 0;
    $("spinOneBtn").textContent = shown(remainingSlots <= 0 ? "추첨 완료" : "추첨 시작");

    const summaryLines = ROUND_IDS
      .filter((r) => state.winners[r].some(w => w?.name))
      .map((r) => `<b>${r === 4 ? "FINAL" : `R${r}`}:</b> ${state.winners[r].filter(w => w?.name).map((w) => escHtml(w.name)).join(", ")}`);
    $("allWinnersBox").innerHTML = summaryLines.length > 0 ? summaryLines.join("<br>") : "아직 추첨된 당첨자 없음";
  }

  /* ---------------- Decelerating Reel Spin Engine ---------------- */
  function animateReelToWinner(pool, winnerName, durationMs) {
    return new Promise((resolve) => {
      const cabinet = $("reelCabinet"), prevEl = $("reelPrevText"), mainEl = $("reelMainText"), nextEl = $("reelNextText");
      cabinet.classList.remove("is-winner"); cabinet.classList.add("is-spinning");
      const displayList = pool.length >= 3 ? pool : [...pool, "BALGULDAN", "GOTY 2026", winnerName];
      const totalSteps = Math.max(14, Math.round(durationMs / 55));
      let step = 0, cursor = secureRandomIndex(displayList.length);

      const stepFrame = () => {
        step++;
        const progress = step / totalSteps;
        if (step >= totalSteps) {
          const n1 = displayList[cursor % displayList.length], n2 = displayList[(cursor + 1) % displayList.length];
          prevEl.textContent = n1 === winnerName ? "당첨 확정" : n1;
          mainEl.textContent = winnerName;
          nextEl.textContent = n2 === winnerName ? "축하합니다" : n2;
          cabinet.classList.remove("is-spinning"); cabinet.classList.add("is-winner");
          resolve();
          return;
        }
        cursor = (cursor + 1) % displayList.length;
        prevEl.textContent = displayList[(cursor + displayList.length - 1) % displayList.length];
        mainEl.textContent = displayList[cursor];
        nextEl.textContent = displayList[(cursor + 1) % displayList.length];
        playTickSound(progress);
        setTimeout(stepFrame, Math.round(26 + Math.pow(progress, 2.3) * (durationMs < 800 ? 75 : 155)));
      };
      stepFrame();
    });
  }

  async function drawSingleSlot(targetSlotIndex = null, customDuration = null) {
    const roundDef = ROUNDS[state.currentRound];
    const roundList = state.winners[state.currentRound];
    const stats = getPoolStats();
    if (stats.eligible.length === 0) { setToast("추첨 가능한 남은 응모자가 없음 (명단 추가 또는 초기화 필요)"); return null; }
    const slotIdx = targetSlotIndex ?? nextSlotIndex(roundList);
    if (slotIdx >= roundDef.slots) { setToast(`${roundDef.shortTitle} 슬롯(${roundDef.slots}명) 추첨 완료 상태`); return null; }

    const winnerName = stats.eligible[secureRandomIndex(stats.eligible.length)];
    const isGrand = roundDef.hasGrandSlot && slotIdx === roundDef.slots - 1;
    const activePrize = state.prizeText || getSlotDefaultPrize(state.currentRound, slotIdx);
    const spinMs = customDuration || (state.fastSpin ? 480 : 1450);

    setToast(`${roundDef.shortTitle} (${slotIdx + 1}/${roundDef.slots}) 추첨 진행 중…`);
    await animateReelToWinner(stats.eligible, winnerName, spinMs);

    const email = state.entrantEmails[winnerName.toLowerCase()] || "";
    const entry = { name: winnerName, email, prize: activePrize, round: state.currentRound };
    roundList[slotIdx] = entry;

    // Auto-advance headline to the next unfilled slot's assigned prize
    const nextIdx = nextSlotIndex(roundList);
    if (nextIdx < roundDef.slots) {
      const nextPrize = nextPrizeFor(state.currentRound);
      if (nextPrize) {
        state.prizeText = nextPrize;
        state.roundPrizes[state.currentRound] = nextPrize;
      }
    }

    saveState(); playFanfareSound(isGrand); burstGoldConfetti(isGrand ? 115 : 68); renderUI();
    setToast(`당첨 확정 [${slotIdx + 1}/${roundDef.slots}]: ${winnerName} (${activePrize})`);
    return entry;
  }

  async function handleSpinOne() {
    if (isSpinning) return;
    isSpinning = true; renderUI();
    try { await drawSingleSlot(null, null); } finally { isSpinning = false; renderUI(); }
  }

  async function handleRedrawNoShow(slotIdx) {
    if (isSpinning) return;
    const roundList = state.winners[state.currentRound];
    const prev = roundList[slotIdx];
    if (!prev?.name) return;
    state.excludedNoShows.push(prev.name);
    const prize = prev.prize || getSlotDefaultPrize(state.currentRound, slotIdx);
    roundList[slotIdx] = { prize };
    const canRedraw = getPoolStats().eligible.length > 0;
    state.prizeText = canRedraw ? prize : nextPrizeFor(state.currentRound);
    state.roundPrizes[state.currentRound] = state.prizeText;
    saveState();
    if (!canRedraw) {
      $("reelCabinet").classList.remove("is-winner");
      $("reelMainText").textContent = "추첨 대상 없음";
      setToast(`노쇼 제외(${prev.name}) 완료 — 남은 추첨 인원이 없습니다.`, true);
      renderUI();
      return;
    }
    isSpinning = true; renderUI();
    try { await drawSingleSlot(slotIdx, state.fastSpin ? 450 : 1200); } finally { isSpinning = false; renderUI(); }
  }

  async function syncEntrantsFromSheet(opts = {}) {
    const silent = Boolean(opts.silent);
    const apiUrl = EV && EV.apiUrl ? String(EV.apiUrl).trim() : "";
    if (!apiUrl) {
      if (!silent) setToast("시트 API URL이 설정되지 않았습니다.", true);
      return;
    }
    let token = "";
    try { token = sessionStorage.getItem(TOKEN_KEY) || ""; } catch {}
    if (!token) {
      if (silent) return;
      token = window.prompt("Apps Script 관리자 토큰(ADMIN_EXPORT_TOKEN)을 입력하세요:") || "";
      token = token.trim();
      if (!token) return;
    }
    const btn = $("syncSheetBtn");
    if (btn && !silent) { btn.disabled = true; btn.textContent = "불러오는 중..."; }
    try {
      const url = `${apiUrl}?action=luckydraw&token=${encodeURIComponent(token)}`;
      const res = await fetch(url, { redirect: "follow" });
      const json = await res.json();
      if (!json || json.ok === false) {
        if (json && json.code === "UNAUTHORIZED") {
          try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
          if (state.autoSync) {
            state.autoSync = false;
            stopAutoSync();
            saveState();
          }
        }
        throw new Error((json && json.error) || "명단 불러오기에 실패했습니다.");
      }
      try { sessionStorage.setItem(TOKEN_KEY, token); } catch {}
      const entries = Array.isArray(json.entries) ? json.entries : [];
      const list = entries.length > 0
        ? entries.map((e) => String(e.nickname || "").trim()).filter(Boolean)
        : (Array.isArray(json.participants) ? json.participants : []);

      entries.forEach((e) => {
        const nick = String(e.nickname || "").trim();
        const email = String(e.email || "").trim().toLowerCase();
        if (nick && email) state.entrantEmails[nick.toLowerCase()] = email;
      });

      const prevCount = parseEntrants(state.entrantsRaw, true).uniqueList.length;
      state.entrantsRaw = list.join("\n");
      if (document.activeElement !== $("entrantInput")) $("entrantInput").value = state.entrantsRaw;
      saveState();
      renderUI();
      const added = list.length - prevCount;
      if (!silent) {
        const srcLbl = json.source === "qa" ? "Q&A 시트" : "럭키드로우 시트";
        setToast(`${srcLbl}에서 응모자 ${list.length}명을 불러왔습니다.`);
      } else if (added > 0) {
        setToast(`실시간 동기화: 신규 응모자 +${added}명 (총 ${list.length}명)`);
      }
    } catch (err) {
      if (!silent) setToast((err && err.message) || "시트 연동 중 오류가 발생했습니다.", true);
    } finally {
      if (btn && !silent) { btn.disabled = false; btn.textContent = "시트 명단 불러오기"; }
    }
  }

  function startAutoSync() {
    stopAutoSync();
    autoSyncTimer = setInterval(() => {
      if (!isSpinning) syncEntrantsFromSheet({ silent: true });
    }, 30000);
  }

  function stopAutoSync() {
    if (autoSyncTimer) {
      clearInterval(autoSyncTimer);
      autoSyncTimer = null;
    }
  }

  function switchRound(roundNum) {
    if (isSpinning || !ROUNDS[roundNum]) return;
    state.currentRound = roundNum;
    const rList = state.winners[roundNum] || [];
    state.prizeText = nextPrizeFor(roundNum);
    state.roundPrizes[roundNum] = state.prizeText;
    $("reelCabinet").classList.remove("is-winner");
    $("reelMainText").textContent = rList.findLast(w => w?.name)?.name || shown("추첨 대기");
    saveState(); renderUI(); setToast(`${roundNum === 4 ? "피날레" : `${roundNum}차`} 전환 완료`);
  }

  function toggleDrawer(forceOpen) {
    const wasClosed = document.body.classList.contains("drawer-closed");
    const nextOpen = typeof forceOpen === "boolean" ? forceOpen : wasClosed;
    document.body.classList.toggle("drawer-closed", !nextOpen);
    const trigger = $("drawerToggleBtn");
    if (trigger) trigger.setAttribute("aria-expanded", String(nextOpen));
    if (nextOpen && wasClosed) {
      setTimeout(() => {
        const focusTarget = $("closeDrawerBtn") || $("entrantInput");
        if (focusTarget) focusTarget.focus();
      }, 60);
    } else if (!nextOpen && !wasClosed) {
      if (trigger) trigger.focus();
    }
  }

  function boot() {
    loadState();
    $("entrantInput").value = state.entrantsRaw;
    const params = new URLSearchParams(location.search);
    if (params.get("embed") === "1") {
      document.body.classList.add("is-embed");
    }
    if (params.get("clean") === "1" || params.get("obs") === "1" || params.get("embed") === "1" || parseEntrants(state.entrantsRaw, true).uniqueList.length > 0) {
      document.body.classList.add("drawer-closed");
    }

    $("roundTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-round]"); if (b) switchRound(Number(b.dataset.round)); });
    $("spinOneBtn").addEventListener("click", handleSpinOne);
    $("winnerSlotsGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-redraw]"); if (b) handleRedrawNoShow(Number(b.dataset.redraw)); });

    $("drawerToggleBtn").addEventListener("click", () => toggleDrawer());
    $("closeDrawerBtn").addEventListener("click", () => toggleDrawer(false));
    $("drawerBackdrop")?.addEventListener("click", () => toggleDrawer(false));
    window.addEventListener("resize", positionRoundPill);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(positionRoundPill);
    }
    $("applyAndHideBtn").addEventListener("click", () => {
      const { rawList, uniqueList } = parseEntrants($("entrantInput").value, state.autoDedupe);
      state.entrantsRaw = (state.autoDedupe ? uniqueList : rawList).join("\n");
      $("entrantInput").value = state.entrantsRaw;
      saveState(); renderUI(); toggleDrawer(false);
      setToast(`응모 명단 적용 완료 (${getPoolStats().eligible.length}명 추첨 대기)`);
    });
    $("muteBtn").addEventListener("click", () => { state.muted = !state.muted; saveState(); renderUI(); });
    $("entrantInput").addEventListener("input", () => { state.entrantsRaw = $("entrantInput").value; saveState(); renderUI(); });

    const sel = $("prizePresetSelect");
    if (sel && PRIZE_PRESETS.length) {
      sel.innerHTML = PRIZE_PRESETS.map((p) => {
        const label = p === GRAND_PRIZE ? `[1등] ${p}` : p;
        return `<option value="${escHtml(p)}">${escHtml(label)}</option>`;
      }).join("");
    }
    $("syncSheetBtn")?.addEventListener("click", () => syncEntrantsFromSheet({ silent: false }));
    $("autoSyncCheck")?.addEventListener("change", (e) => {
      state.autoSync = e.target.checked;
      saveState();
      if (state.autoSync) {
        syncEntrantsFromSheet({ silent: false });
        startAutoSync();
      } else {
        stopAutoSync();
      }
    });
    if (state.autoSync) startAutoSync();
    $("sample30Btn").addEventListener("click", () => {
      state.entrantsRaw = SAMPLE_30.join("\n"); $("entrantInput").value = state.entrantsRaw;
      saveState(); renderUI(); setToast("리허설용 샘플 30명 명단 채우기 완료");
    });
    $("dedupeBtn").addEventListener("click", () => {
      const { rawList, uniqueList } = parseEntrants($("entrantInput").value, true);
      state.entrantsRaw = uniqueList.join("\n"); $("entrantInput").value = state.entrantsRaw;
      saveState(); renderUI(); setToast(`중복 닉네임 ${rawList.length - uniqueList.length}건 제거 완료 (고유 ${uniqueList.length}명)`);
    });
    $("clearEntrantsBtn").addEventListener("click", () => {
      state.entrantsRaw = ""; state.entrantEmails = {}; $("entrantInput").value = ""; saveState(); renderUI(); setToast("응모자 명단 비우기 완료");
    });
    $("autoDedupeCheck").addEventListener("change", (e) => { state.autoDedupe = e.target.checked; saveState(); renderUI(); });
    $("prizePresetSelect").addEventListener("change", (e) => {
      state.prizeText = e.target.value; state.roundPrizes[state.currentRound] = state.prizeText;
      $("prizeCustomInput").value = state.prizeText; saveState(); renderUI();
    });
    $("prizeCustomInput").addEventListener("input", (e) => {
      state.prizeText = e.target.value; state.roundPrizes[state.currentRound] = state.prizeText; saveState(); renderUI();
    });
    $("fastSpinCheck").addEventListener("change", (e) => { state.fastSpin = e.target.checked; saveState(); });

    $("resetRoundBtn").addEventListener("click", () => {
      if (isSpinning) return;
      state.winners[state.currentRound] = [];
      state.prizeText = getSlotDefaultPrize(state.currentRound, 0);
      state.roundPrizes[state.currentRound] = state.prizeText;
      $("reelCabinet").classList.remove("is-winner"); $("reelMainText").textContent = shown("추첨 대기");
      saveState(); renderUI(); setToast(`${state.currentRound === 4 ? "피날레" : `${state.currentRound}차`} 당첨 슬롯 초기화 완료`);
    });
    function executeResetAll() {
      if (isSpinning) return;
      state.winners = { 1: [], 2: [], 3: [], 4: [] }; state.excludedNoShows = [];
      for (const r of ROUND_IDS) state.roundPrizes[r] = getSlotDefaultPrize(r, 0);
      state.prizeText = getSlotDefaultPrize(state.currentRound, 0);
      $("reelCabinet").classList.remove("is-winner"); $("reelMainText").textContent = shown("추첨 대기");
      saveState(); renderUI(); setToast("전체 라운드 당첨 기록 및 노쇼 제외 목록 초기화 완료");
    }

    const resetAllBtn = $("resetAllBtn");
    let holdTimer = null;
    let kbConfirmTimer = null;
    let kbConfirmArmed = false;
    const resetAllLabel = resetAllBtn?.querySelector(".hold-btn__label");
    const cancelHold = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      resetAllBtn?.classList.remove("is-holding");
    };
    resetAllBtn?.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || isSpinning) return;
      cancelHold();
      resetAllBtn.classList.add("is-holding");
      holdTimer = setTimeout(() => {
        cancelHold();
        executeResetAll();
      }, 1200);
    });
    resetAllBtn?.addEventListener("pointerup", cancelHold);
    resetAllBtn?.addEventListener("pointerleave", cancelHold);
    resetAllBtn?.addEventListener("pointercancel", cancelHold);
    resetAllBtn?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.code !== "Space") return;
      e.preventDefault();
      if (kbConfirmArmed) {
        clearTimeout(kbConfirmTimer);
        kbConfirmArmed = false;
        if (resetAllLabel) resetAllLabel.textContent = "전체 초기화 (길게 누름)";
        executeResetAll();
      } else {
        kbConfirmArmed = true;
        if (resetAllLabel) resetAllLabel.textContent = "다시 눌러 전체 초기화 확정";
        kbConfirmTimer = setTimeout(() => {
          kbConfirmArmed = false;
          if (resetAllLabel) resetAllLabel.textContent = "전체 초기화 (길게 누름)";
        }, 3000);
      }
    });

    let copyResetTimer = null;
    $("copyWinnersBtn").addEventListener("click", async () => {
      const btn = $("copyWinnersBtn");
      const labelEl = btn?.querySelector(".copy-btn__label");
      const lines = [];
      for (const r of ROUND_IDS) {
        const tag = r === 4 ? "FINAL" : `R${r}`;
        for (const w of state.winners[r] || []) {
          if (!w?.name) continue;
          const email = w.email || state.entrantEmails[(w.name || "").toLowerCase()] || "이메일 미등록";
          lines.push(`[${tag}] ${w.name} (${email}) — ${w.prize}`);
        }
      }
      try {
        await navigator.clipboard.writeText(lines.join("\n") || "당첨자 없음");
        if (btn) btn.classList.add("is-copied");
        if (labelEl) labelEl.textContent = "복사됨";
        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(() => {
          if (btn) btn.classList.remove("is-copied");
          if (labelEl) labelEl.textContent = "당첨자+이메일 복사";
        }, 1800);
        setToast("당첨자+이메일 명단 클립보드 복사 완료");
      } catch {
        setToast("클립보드 복사 권한 확인 필요", true);
      }
    });

    document.addEventListener("keydown", (e) => {
      const active = document.activeElement;
      const tag = active?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") { if (e.key === "Escape") active.blur(); return; }
      const k = e.key.toLowerCase();
      if (k === "h") { e.preventDefault(); toggleDrawer(); }
      else if (e.code === "Space") {
        if (active && active !== document.body && active !== $("spinOneBtn") && (tag === "BUTTON" || tag === "A")) return;
        e.preventDefault();
        handleSpinOne();
      }
      else if (k === "m") { e.preventDefault(); state.muted = !state.muted; saveState(); renderUI(); }
      else if (k === "1" || k === "2" || k === "3" || k === "4") { e.preventDefault(); switchRound(Number(k)); }
      else if (e.key === "Escape") toggleDrawer(false);
    });
    renderUI();
  }

  window.ROULETTE_APP = { getPoolStats, switchRound, handleSpinOne };
  boot();
})();
