// Balguldan GOTY 2026 — Dedicated 3-3-4 Lucky Draw Mini Roulette
(function () {
  const STORAGE_KEY = "balguldan_goty2026_roulette_state_v1";

  const ROUNDS = {
    1: { id: 1, badge: "ROUND 1 (21:20 · 3명 추첨)", shortTitle: "ROUND 1", slots: 3, defaultPrize: "CDPR 사이버펑크: 엣지러너 2 음료수 & 굿즈", hasGrandSlot: false },
    2: { id: 2, badge: "ROUND 2 (22:05 · 3명 추첨)", shortTitle: "ROUND 2", slots: 3, defaultPrize: "세가 패키지+게임 코드 & 굿즈", hasGrandSlot: false },
    3: { id: 3, badge: "ROUND 3 (22:10 피날레 · 4명 추첨 · 1등 상품 포함)", shortTitle: "ROUND 3 · FINALE", slots: 4, defaultPrize: "피날레 1등 스페셜 경품 / 애장품", hasGrandSlot: true },
  };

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
    autoDedupe: true,
    currentRound: 1,
    prizeText: ROUNDS[1].defaultPrize,
    roundPrizes: { 1: ROUNDS[1].defaultPrize, 2: ROUNDS[2].defaultPrize, 3: ROUNDS[3].defaultPrize },
    winners: { 1: [], 2: [], 3: [] },
    excludedNoShows: [],
    muted: false,
    fastSpin: false,
    autoSyncOverlay: false,
  };

  let isSpinning = false;
  let audioCtx = null;
  let confettiParticles = [];
  let confettiRaf = null;

  const $ = (id) => document.getElementById(id);
  const escHtml = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const setToast = (msg) => { const el = $("statusToast"); if (el) el.textContent = msg; };

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const p = JSON.parse(saved);
        state = {
          ...state, ...p,
          roundPrizes: { ...state.roundPrizes, ...(p.roundPrizes || {}) },
          winners: { 1: [], 2: [], 3: [], ...(p.winners || {}) },
          excludedNoShows: Array.isArray(p.excludedNoShows) ? p.excludedNoShows : [],
        };
      }
    } catch {}
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function normalizeLine(line) {
    let s = String(line || "").trim();
    if (!s) return "";
    if (s.includes("\t")) {
      const parts = s.split("\t").map((p) => p.trim()).filter(Boolean);
      s = parts[parts.length - 1] || "";
    }
    return HEADER_BLACKLIST.has(s.toLowerCase()) ? "" : s;
  }

  function parseEntrants(rawText, dedupe) {
    const rawList = [];
    for (const line of String(rawText || "").split(/\r?\n/)) {
      const clean = normalizeLine(line);
      if (clean) rawList.push(clean);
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
    for (const r of [1, 2, 3]) {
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
    const totalWinners = (state.winners[1]?.length || 0) + (state.winners[2]?.length || 0) + (state.winners[3]?.length || 0);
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
  function burstGoldConfetti(count = 72) {
    const canvas = $("confettiCanvas");
    if (!canvas) return;
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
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

  async function pushToObsOverlay(winnerName, prizeName) {
    if (!window.GOTY_OBS_SYNC || !winnerName) return;
    try {
      await window.GOTY_OBS_SYNC.patchState({
        mode: "LUCKY_DRAW",
        luckyPrize: prizeName || state.prizeText,
        luckySponsor: `발굴단 GOTY 2026 · ${ROUNDS[state.currentRound].badge}`,
        luckyWinner: winnerName,
      });
      setToast(`OBS 오버레이 당첨 배너 송출 완료: ${winnerName}`);
    } catch {}
  }

  /* ---------------- UI Rendering ---------------- */
  function renderUI() {
    const roundDef = ROUNDS[state.currentRound];
    const roundList = state.winners[state.currentRound] || [];
    const stats = getPoolStats();

    document.querySelectorAll(".round-tab").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.round) === state.currentRound);
      btn.disabled = isSpinning;
    });

    $("stageEligibleCount").textContent = stats.eligible.length;
    $("stageTotalWinners").textContent = stats.totalWinners;
    $("rawCountLabel").textContent = stats.rawList.length;
    $("uniqueCountLabel").textContent = stats.uniqueList.length;
    $("eligibleCountLabel").textContent = stats.eligible.length;
    $("drawerTotalWinners").textContent = stats.totalWinners;

    $("roundBadgeLabel").textContent = roundDef.badge;
    $("stagePrizeTitle").textContent = state.prizeText || roundDef.defaultPrize;
    if (document.activeElement !== $("prizeCustomInput")) $("prizeCustomInput").value = state.prizeText;
    const sel = $("prizePresetSelect");
    if (Array.from(sel.options).some((o) => o.value === state.prizeText)) sel.value = state.prizeText;

    $("muteBtn").textContent = state.muted ? "🔇 효과음 OFF" : "🔊 효과음 ON";
    $("autoDedupeCheck").checked = Boolean(state.autoDedupe);
    $("fastSpinCheck").checked = Boolean(state.fastSpin);
    $("autoSyncOverlayCheck").checked = Boolean(state.autoSyncOverlay);

    const grid = $("winnerSlotsGrid");
    grid.style.setProperty("--slot-cols", String(roundDef.slots));
    $("slotsSectionTitle").textContent = `${roundDef.shortTitle} 당첨자 슬롯 (${roundList.length} / ${roundDef.slots})`;

    const cards = [];
    for (let i = 0; i < roundDef.slots; i++) {
      const entry = roundList[i];
      const isGrand = roundDef.hasGrandSlot && i === roundDef.slots - 1;
      const slotBadge = isGrand ? `👑 SLOT ${i + 1}/${roundDef.slots} · 1등 상품` : `SLOT ${i + 1}/${roundDef.slots}`;
      cards.push(entry ? `
        <div class="slot-card filled ${isGrand ? "is-grand" : ""}" data-slot-index="${i}" data-winner-name="${escHtml(entry.name)}">
          <div class="slot-top">
            <span class="slot-idx">${slotBadge}</span>
            <button type="button" class="redraw-btn" data-redraw="${i}" ${isSpinning ? "disabled" : ""}>↺ 재추첨</button>
          </div>
          <div class="slot-winner-name">${escHtml(entry.name)}</div>
          <div class="slot-prize-sub">${escHtml(entry.prize)}</div>
        </div>` : `
        <div class="slot-card ${isGrand ? "is-grand" : ""}" data-slot-index="${i}">
          <div class="slot-top"><span class="slot-idx">${slotBadge}</span></div>
          <div class="slot-winner-name">추첨 대기</div>
          <div class="slot-prize-sub">${isGrand ? "피날레 1등 스페셜 슬롯" : "실시간 추첨 슬롯"}</div>
        </div>`);
    }
    grid.innerHTML = cards.join("");

    const remainingSlots = roundDef.slots - roundList.length;
    $("spinOneBtn").disabled = isSpinning || remainingSlots <= 0 || stats.eligible.length === 0;
    $("spinBatchBtn").disabled = isSpinning || remainingSlots <= 0 || stats.eligible.length === 0;
    $("spinOneBtn").textContent = remainingSlots <= 0 ? "✅ 라운드 추첨 완료" : "🎰 1명 추첨 (Space)";

    const summaryLines = [1, 2, 3]
      .filter((r) => (state.winners[r] || []).length > 0)
      .map((r) => `<b>R${r}:</b> ${state.winners[r].map((w) => escHtml(w.name)).join(", ")}`);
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
          prevEl.textContent = n1 === winnerName ? "LUCKY WINNER" : n1;
          mainEl.textContent = `🎉 ${winnerName}`;
          nextEl.textContent = n2 === winnerName ? "CONGRATULATIONS" : n2;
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
    const slotIdx = targetSlotIndex !== null ? targetSlotIndex : roundList.length;
    if (slotIdx >= roundDef.slots) { setToast(`${roundDef.shortTitle} 슬롯(${roundDef.slots}명) 추첨 완료 상태`); return null; }

    const winnerName = stats.eligible[secureRandomIndex(stats.eligible.length)];
    const isGrand = roundDef.hasGrandSlot && slotIdx === roundDef.slots - 1;
    const activePrize = state.prizeText || roundDef.defaultPrize;
    const spinMs = customDuration || (state.fastSpin ? 480 : 1450);

    setToast(`${roundDef.shortTitle} (${slotIdx + 1}/${roundDef.slots}) 추첨 진행 중…`);
    await animateReelToWinner(stats.eligible, winnerName, spinMs);

    const entry = { name: winnerName, prize: activePrize, round: state.currentRound };
    if (targetSlotIndex !== null) roundList[targetSlotIndex] = entry;
    else roundList.push(entry);

    saveState(); playFanfareSound(isGrand); burstGoldConfetti(isGrand ? 115 : 68); renderUI();
    setToast(`당첨 확정 [${slotIdx + 1}/${roundDef.slots}]: ${winnerName} (${activePrize})`);
    if (state.autoSyncOverlay) pushToObsOverlay(winnerName, activePrize);
    return entry;
  }

  async function handleSpinOne() {
    if (isSpinning) return;
    isSpinning = true; renderUI();
    try { await drawSingleSlot(null, null); } finally { isSpinning = false; renderUI(); }
  }

  async function handleSpinBatch() {
    if (isSpinning) return;
    const remaining = ROUNDS[state.currentRound].slots - state.winners[state.currentRound].length;
    if (remaining <= 0) return;
    isSpinning = true; renderUI();
    try {
      for (let i = 0; i < remaining; i++) {
        if (getPoolStats().eligible.length === 0) break;
        await drawSingleSlot(null, state.fastSpin ? 380 : 880);
        if (i < remaining - 1) await new Promise((r) => setTimeout(r, state.fastSpin ? 140 : 320));
      }
    } finally { isSpinning = false; renderUI(); }
  }

  async function handleRedrawNoShow(slotIdx) {
    if (isSpinning) return;
    const prev = state.winners[state.currentRound][slotIdx];
    if (!prev) return;
    state.excludedNoShows.push(prev.name); saveState();
    if (getPoolStats().eligible.length === 0) { setToast(`노쇼 제외(${prev.name}) 완료 — 남은 인원 없음`); renderUI(); return; }
    isSpinning = true; renderUI();
    try { await drawSingleSlot(slotIdx, state.fastSpin ? 450 : 1200); } finally { isSpinning = false; renderUI(); }
  }

  function switchRound(roundNum) {
    if (isSpinning || !ROUNDS[roundNum]) return;
    state.currentRound = roundNum;
    state.prizeText = state.roundPrizes[roundNum] || ROUNDS[roundNum].defaultPrize;
    $("reelCabinet").classList.remove("is-winner");
    const rList = state.winners[roundNum];
    $("reelMainText").textContent = rList.length > 0 ? `🎉 ${rList[rList.length - 1].name}` : "READY TO DRAW";
    saveState(); renderUI(); setToast(`${ROUNDS[roundNum].badge} 전환 완료`);
  }

  function toggleDrawer(forceOpen) {
    const closed = document.body.classList.contains("drawer-closed");
    document.body.classList.toggle("drawer-closed", typeof forceOpen === "boolean" ? !forceOpen : !closed);
  }

  function boot() {
    loadState();
    $("entrantInput").value = state.entrantsRaw;
    const params = new URLSearchParams(location.search);
    if (params.get("clean") === "1" || params.get("obs") === "1" || parseEntrants(state.entrantsRaw, true).uniqueList.length > 0) {
      document.body.classList.add("drawer-closed");
    }

    $("roundTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-round]"); if (b) switchRound(Number(b.dataset.round)); });
    $("spinOneBtn").addEventListener("click", handleSpinOne);
    $("spinBatchBtn").addEventListener("click", handleSpinBatch);
    $("pushOverlayBtn").addEventListener("click", () => {
      const latest = state.winners[state.currentRound].slice(-1)[0];
      if (!latest) return setToast("먼저 당첨자를 추첨한 뒤 오버레이 배너 송출 가능");
      pushToObsOverlay(latest.name, latest.prize);
    });
    $("winnerSlotsGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-redraw]"); if (b) handleRedrawNoShow(Number(b.dataset.redraw)); });

    $("drawerToggleBtn").addEventListener("click", () => toggleDrawer());
    $("closeDrawerBtn").addEventListener("click", () => toggleDrawer(false));
    $("applyAndHideBtn").addEventListener("click", () => {
      const { rawList, uniqueList } = parseEntrants($("entrantInput").value, state.autoDedupe);
      state.entrantsRaw = (state.autoDedupe ? uniqueList : rawList).join("\n");
      $("entrantInput").value = state.entrantsRaw;
      saveState(); renderUI(); toggleDrawer(false);
      setToast(`응모 명단 적용 완료 (${getPoolStats().eligible.length}명 추첨 대기)`);
    });
    $("muteBtn").addEventListener("click", () => { state.muted = !state.muted; saveState(); renderUI(); });
    $("entrantInput").addEventListener("input", () => { state.entrantsRaw = $("entrantInput").value; saveState(); renderUI(); });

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
      state.entrantsRaw = ""; $("entrantInput").value = ""; saveState(); renderUI(); setToast("응모자 명단 비우기 완료");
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
    $("autoSyncOverlayCheck").addEventListener("change", (e) => { state.autoSyncOverlay = e.target.checked; saveState(); });

    $("resetRoundBtn").addEventListener("click", () => {
      if (isSpinning) return;
      state.winners[state.currentRound] = []; $("reelCabinet").classList.remove("is-winner"); $("reelMainText").textContent = "READY TO DRAW";
      saveState(); renderUI(); setToast(`${ROUNDS[state.currentRound].shortTitle} 당첨 슬롯 초기화 완료`);
    });
    $("resetAllBtn").addEventListener("click", () => {
      if (isSpinning) return;
      state.winners = { 1: [], 2: [], 3: [] }; state.excludedNoShows = [];
      $("reelCabinet").classList.remove("is-winner"); $("reelMainText").textContent = "READY TO DRAW";
      saveState(); renderUI(); setToast("전체 라운드 당첨 기록 및 노쇼 제외 목록 초기화 완료");
    });
    $("copyWinnersBtn").addEventListener("click", async () => {
      const lines = [];
      for (const r of [1, 2, 3]) for (const w of state.winners[r] || []) lines.push(`[R${r}] ${w.name} — ${w.prize}`);
      try { await navigator.clipboard.writeText(lines.join("\n") || "당첨자 없음"); setToast("누적 당첨자 명단 클립보드 복사 완료"); }
      catch { setToast("클립보드 복사 권한 확인 필요"); }
    });

    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") { if (e.key === "Escape") document.activeElement.blur(); return; }
      const k = e.key.toLowerCase();
      if (k === "h") { e.preventDefault(); toggleDrawer(); }
      else if (e.code === "Space") { e.preventDefault(); handleSpinOne(); }
      else if (k === "a") { e.preventDefault(); handleSpinBatch(); }
      else if (k === "m") { e.preventDefault(); state.muted = !state.muted; saveState(); renderUI(); }
      else if (k === "1" || k === "2" || k === "3") { e.preventDefault(); switchRound(Number(k)); }
      else if (e.key === "Escape") toggleDrawer(false);
    });
    renderUI();
  }

  window.ROULETTE_APP = { getPoolStats, switchRound, handleSpinOne, handleSpinBatch };
  boot();
})();
