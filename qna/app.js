// 2026 게임발굴단 GOTY — ASK THE CAST Q&A (Stage + 1920x1080 Lower-Third Overlay + OBS Dock)
(function () {
  "use strict";

  const EV = window.BALGULDAN_EVENT;
  const SHEET_ID = "1KnkJFfXZSf8pm1WRtjuvVitlF6l6VW70xgHNnG6u-Tk";
  const SHEET_NAME = "Q&A";

  const CACHE_KEY = "balguldan_goty2026_qna_cache_v1";
  const MARKS_KEY = "balguldan_goty2026_qna_marks_v1";
  const LIVE_KEY = "balguldan_goty2026_qna_live_v1";
  const BUS_NAME = "balguldan_goty2026_qna_bus_v1";

  const params = new URLSearchParams(window.location.search);
  const IS_OVERLAY = params.get("overlay") === "1" || params.get("mode") === "overlay";
  const IS_DOCK = params.get("dock") === "1" || params.get("control") === "1" || params.get("mode") === "dock";
  const IS_CLEAN = params.get("clean") === "1" || params.get("obs") === "1";
  const IS_OBS_PURE = params.get("obs") === "1";

  const EXCLUDED_TARGETS = new Set(["이솝", "위즐로"]);
  const TARGET_DEFS = [
    { id: "all_filter", label: "전체", match: null, badge: "", avatar: "../assets/balguldan-logo.webp", isLogo: true },
    { id: "team", label: "공통", match: "발굴단 전체", badge: "발굴단 전체에게", avatar: "../assets/balguldan-logo.webp", isLogo: true },
    { id: "nohpd", label: "노피디", match: "노피디", badge: "노피디에게", avatar: "../assets/members/nohpd.png", isLogo: false },
    { id: "rrumo", label: "루모", match: "루모", badge: "루모에게", avatar: "../assets/members/rrumo.png", isLogo: false },
    { id: "sonyahee", label: "손야희", match: "손야희", badge: "손야희에게", avatar: "../assets/members/sonyahee.png", isLogo: false }
  ];

  if (EV && Array.isArray(EV.members)) {
    for (const m of EV.members) {
      const found = TARGET_DEFS.find((t) => t.id === m.id);
      if (found && m.avatar) found.avatar = EV.resolveAsset(m.avatar, "../");
    }
  }

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let useCuratedMode = params.get("raw") !== "1" && Array.isArray(window.GOTY_CURATED_QNA) && window.GOTY_CURATED_QNA.length > 0;
  let sheetQuestions = loadJSON(CACHE_KEY, []);
  let questions = useCuratedMode ? normalizeRows(window.GOTY_CURATED_QNA) : normalizeRows(sheetQuestions);
  let marks = Object.assign({ starred: {}, done: {}, hidden: {}, customRows: [] }, loadJSON(MARKS_KEY, {}));
  let liveState = Object.assign({ isLive: false, question: null, rev: 0 }, loadJSON(LIVE_KEY, {}));

  let filterTarget = "all_filter";
  let filterStarredOnly = false;
  let filterUnansweredOnly = false;
  let searchQuery = "";
  let lastRenderedRev = -1;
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

  function showToast(msg, isError) {
    const el = $("toast");
    if (!el || IS_OVERLAY || IS_OBS_PURE) return;
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), isError ? 3200 : 2200);
  }

  function cleanText(raw) {
    return String(raw || "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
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

  /* ---------------- URL ?picks= Import/Export ---------------- */
  function importPicksFromUrl() {
    const raw = params.get("picks");
    if (!raw) return;
    const ids = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (!ids.length) return;
    for (const id of ids) {
      marks.starred[id] = true;
    }
    saveJSON(MARKS_KEY, marks);
    filterStarredOnly = true;
  }

  /* ---------------- Google Sheets Live Loader (fetch + JSONP fallback) ---------------- */
  function normalizeRows(rawList) {
    const seenSig = new Set();
    const out = [];
    for (let i = 0; i < rawList.length; i++) {
      const r = rawList[i];
      const content = cleanText(r.content);
      if (!content) continue;
      const rawTarget = String(r.target || "").trim();
      if (EXCLUDED_TARGETS.has(rawTarget)) continue;
      const tInfo = resolveTargetInfo(rawTarget);
      const nickname = String(r.nickname || "익명").trim().replace(/^'/, "") || "익명";
      const id = String(r.id || "").trim() || `custom_${i}_${hashStr(tInfo.match + nickname + content)}`;
      const sig = `${tInfo.match}|${nickname.toLowerCase()}|${content.replace(/\s+/g, " ").toLowerCase()}`;
      if (seenSig.has(sig)) continue;
      seenSig.add(sig);
      out.push({
        id,
        submittedAt: String(r.submittedAt || ""),
        target: tInfo.match,
        targetId: tInfo.id,
        nickname,
        content
      });
    }
    return out;
  }

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function parseGvizPayload(obj) {
    const rows = (obj && obj.table && obj.table.rows) || [];
    const parsed = [];
    for (const row of rows) {
      const c = (row && row.c) || [];
      const cell = (idx) => (c[idx] && (c[idx].f != null ? c[idx].f : c[idx].v)) || "";
      const idVal = String(cell(1)).trim();
      const targetVal = String(cell(3)).trim();
      const nickVal = String(cell(4)).trim();
      const contentVal = String(cell(5)).trim();
      if (idVal === "questionId" || contentVal === "질문 내용") continue;
      parsed.push({
        submittedAt: String(cell(0)),
        id: idVal,
        target: targetVal,
        nickname: nickVal,
        content: contentVal
      });
    }
    return parsed;
  }

  function fetchViaJsonp() {
    return new Promise((resolve, reject) => {
      const cbName = "__gotyQaCb_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
      const script = document.createElement("script");
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("시트 응답 시간 초과"));
      }, 9000);

      function cleanup() {
        clearTimeout(timer);
        delete window[cbName];
        if (script.parentNode) script.parentNode.removeChild(script);
      }

      window[cbName] = function (payload) {
        cleanup();
        try {
          resolve(parseGvizPayload(payload));
        } catch (err) {
          reject(err);
        }
      };

      script.onerror = function () {
        cleanup();
        reject(new Error("구글 시트 연결 실패"));
      };

      script.src =
        `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?sheet=${encodeURIComponent(SHEET_NAME)}` +
        `&tqx=out:json;responseHandler:${cbName}&_=${Date.now()}`;
      document.head.appendChild(script);
    });
  }

  async function syncFromGoogleSheet(silent) {
    const badge = $("syncStatusBadge");
    if (badge) {
      badge.textContent = "동기화 중...";
      badge.classList.remove("is-ok");
    }

    try {
      let sheetRows = null;
      try {
        const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(SHEET_NAME)}&_=${Date.now()}`;
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok) {
          const txt = await res.text();
          const start = txt.indexOf("{");
          const end = txt.lastIndexOf("}");
          if (start >= 0 && end > start) {
            sheetRows = parseGvizPayload(JSON.parse(txt.slice(start, end + 1)));
          }
        }
      } catch {}

      if (!sheetRows) {
        sheetRows = await fetchViaJsonp();
      }

      const merged = normalizeRows([...(marks.customRows || []), ...sheetRows]);
      sheetQuestions = merged;
      saveJSON(CACHE_KEY, sheetQuestions);
      if (!useCuratedMode) {
        questions = sheetQuestions;
      }

      if (badge) {
        badge.textContent = useCuratedMode
          ? `통합 묶음 · ${questions.length}건`
          : `시트 연동됨 · ${questions.length}건`;
        badge.classList.add("is-ok");
      }
      renderController();
      if (!silent) showToast(useCuratedMode ? `통합 묶음 ${questions.length}건 유지 중 (시트 원본 ${sheetQuestions.length}건 캐시)` : `구글 시트에서 질문 ${questions.length}건을 불러왔습니다.`);
    } catch (err) {
      if (badge) {
        badge.textContent = questions.length ? `캐시 사용 · ${questions.length}건` : "오프라인";
      }
      renderController();
      if (!silent) showToast("시트 새로고침 실패 — 저장된 캐시 목록을 유지합니다.", true);
    }
  }

  /* ---------------- Broadcast Sync (Stage + Overlay + OBS Dock) ---------------- */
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
    if (!IS_OVERLAY) renderController();
  }

  function showQuestionOnAir(q) {
    if (!q) return;
    publishLiveState({ isLive: true, question: q });
  }

  function hideFromAir() {
    publishLiveState({ isLive: false, question: liveState.question });
  }

  function applyLiveDisplay(animateSwitch) {
    if (liveState.rev === lastRenderedRev) return;
    const wasAlreadyLive = lastRenderedRev !== -1 && $("ltBar") && $("ltBar").classList.contains("is-live");
    lastRenderedRev = liveState.rev;

    const q = liveState.question;
    const isLive = Boolean(liveState.isLive && q);

    // 1. Stage View
    const standbyEl = $("stageStandby");
    const cardEl = $("stageCard");
    if (standbyEl && cardEl) {
      if (!isLive) {
        cardEl.hidden = true;
        standbyEl.hidden = false;
      } else {
        const tInfo = resolveTargetInfo(q.target);
        standbyEl.hidden = true;
        cardEl.hidden = false;
        if (animateSwitch) {
          cardEl.style.animation = "none";
          void cardEl.offsetWidth;
          cardEl.style.animation = "";
        }
        const avWrap = $("stageAvatarWrap");
        const avImg = $("stageAvatarImg");
        avWrap.classList.toggle("is-logo", tInfo.isLogo);
        avImg.src = tInfo.avatar;
        avImg.alt = tInfo.label;
        $("stageTargetBadge").textContent = tInfo.badge;
        const nickDisplay = q.nickname && q.nickname !== "익명" ? q.nickname : "익명 시청자";
        $("stageSender").innerHTML = `from. <b>${esc(nickDisplay)}</b>`;
        const bodyEl = $("stageQuestionBody");
        bodyEl.className = "stage-q-body " + getLengthTier(q.content, false);
        bodyEl.textContent = q.content;
      }
    }

    // 2. 1920x1080 Lower-Third Overlay View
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
        $("ltTargetBadge").textContent = tInfo.badge;
        const nickDisplay = q.nickname && q.nickname !== "익명" ? q.nickname : "익명 시청자";
        $("ltSender").innerHTML = `from. <b>${esc(nickDisplay)}</b>`;
        const ltCompactText = q.content.replace(/\n{2,}/g, "\n");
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

  /* ---------------- Filtering & Navigation ---------------- */
  function getVisibleQuestions() {
    const qLower = searchQuery.trim().toLowerCase();
    const targetDef = TARGET_DEFS.find((t) => t.id === filterTarget);
    return questions.filter((q) => {
      if (marks.hidden[q.id]) return false;
      if (targetDef && targetDef.match && q.target !== targetDef.match) return false;
      if (filterStarredOnly && !marks.starred[q.id]) return false;
      if (filterUnansweredOnly && marks.done[q.id]) return false;
      if (qLower) {
        const hay = `${q.target} ${q.nickname} ${q.content}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }

  function stepQuestion(delta, markCurrentDone) {
    const list = getVisibleQuestions();
    if (!list.length) {
      showToast("현재 필터에 표시할 질문이 없습니다.", true);
      return;
    }

    const currentId = liveState.question && liveState.question.id;
    if (markCurrentDone && liveState.isLive && currentId) {
      marks.done[currentId] = true;
      saveJSON(MARKS_KEY, marks);
    }

    const visibleAfter = markCurrentDone && filterUnansweredOnly ? getVisibleQuestions() : list;
    if (!visibleAfter.length) {
      hideFromAir();
      showToast("필터 내 모든 질문 답변을 완료했습니다.");
      return;
    }

    const idx = currentId ? list.findIndex((item) => item.id === currentId) : -1;
    let nextIdx = 0;
    if (!liveState.isLive && idx >= 0 && delta > 0) {
      nextIdx = idx;
    } else if (idx < 0) {
      nextIdx = delta >= 0 ? 0 : visibleAfter.length - 1;
    } else if (markCurrentDone && filterUnansweredOnly) {
      nextIdx = Math.min(idx, visibleAfter.length - 1);
    } else {
      nextIdx = (idx + delta + visibleAfter.length) % visibleAfter.length;
    }

    const nextQ = visibleAfter[nextIdx];
    showQuestionOnAir(nextQ);
    scrollItemIntoView(nextQ.id);
  }

  function scrollItemIntoView(qid) {
    if (IS_OVERLAY) return;
    const el = document.querySelector(`.q-item[data-qid="${CSS.escape(qid)}"]`);
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  /* ---------------- Controller Rendering ---------------- */
  function renderController() {
    if (IS_OVERLAY) return;

    const activePool = questions.filter((q) => !marks.hidden[q.id]);
    const visible = getVisibleQuestions();
    const starredTotal = activePool.filter((q) => marks.starred[q.id]).length;

    const stageBadge = $("stageCountBadge");
    if (stageBadge) {
      stageBadge.textContent = `${visible.length} / ${activePool.length}`;
    }
    const starText = $("starredCountText");
    if (starText) starText.textContent = String(starredTotal);

    const curatedBtn = $("toggleCuratedBtn");
    if (curatedBtn) {
      curatedBtn.classList.toggle("active", useCuratedMode);
      curatedBtn.querySelector("span").textContent = useCuratedMode ? "통합 묶음본" : "시트 원본";
    }
    $("filterStarredBtn").classList.toggle("active", filterStarredOnly);
    $("filterUnansweredBtn").classList.toggle("active", filterUnansweredOnly);

    // Target Tabs
    const tabsEl = $("targetTabs");
    if (tabsEl) {
      tabsEl.innerHTML = TARGET_DEFS.map((t) => {
        const cnt = t.match
          ? activePool.filter((q) => q.target === t.match).length
          : activePool.length;
        const activeCls = t.id === filterTarget ? "active" : "";
        return `<button type="button" class="t-tab ${activeCls}" data-target="${t.id}">${esc(t.label)} <b>${cnt}</b></button>`;
      }).join("");
    }

    // On-Air Monitor
    const mon = $("onairMonitor");
    const isLive = Boolean(liveState.isLive && liveState.question);
    mon.classList.toggle("is-live", isLive);
    $("ctrlHideBtn").disabled = !isLive;
    if (isLive) {
      const q = liveState.question;
      $("onairLabel").textContent = "ON AIR · 현재 화면 송출 중";
      $("onairTargetMeta").textContent = `${q.target} · ${q.nickname || "익명"}`;
      $("onairPreviewText").textContent = q.content;
      $("ctrlNextBtnLabel").textContent = "완료 체크 후 다음 (Space)";
    } else {
      $("onairLabel").textContent = "STANDBY · 송출 대기 중";
      $("onairTargetMeta").textContent = "화면 비어 있음";
      $("onairPreviewText").textContent = "아래 목록에서 질문을 클릭하거나 Space 키를 누르면 화면에 송출됩니다.";
      $("ctrlNextBtnLabel").textContent = "질문 띄우기 (Space)";
    }

    // Question Cards
    const listEl = $("questionList");
    if (!visible.length) {
      listEl.innerHTML = `<div class="q-empty">조건에 맞는 질문이 없습니다.<br>필터를 해제하거나 [시트 새로고침]을 눌러 주세요.</div>`;
      return;
    }

    const currentId = isLive ? liveState.question.id : "";
    listEl.innerHTML = visible.map((q) => {
      const isOnAir = q.id === currentId;
      const isStar = Boolean(marks.starred[q.id]);
      const isDone = Boolean(marks.done[q.id]);
      const nickDisplay = q.nickname && q.nickname !== "익명" ? q.nickname : "익명";
      return `
        <article class="q-item ${isOnAir ? "is-onair" : ""} ${isDone ? "is-done" : ""}" data-qid="${esc(q.id)}" role="listitem">
          <div class="q-item-top">
            <div class="q-item-meta">
              <span class="q-item-tag">${esc(q.target)}</span>
              <span class="q-item-nick">${esc(nickDisplay)}</span>
            </div>
            <div class="q-item-btns">
              <button type="button" class="act-icon-btn ${isStar ? "is-starred" : ""}" data-act="star" title="선별(픽) 토글">
                <svg class="ico ${isStar ? "ico-fill" : ""}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </button>
              <button type="button" class="act-icon-btn ${isDone ? "is-done" : ""}" data-act="done" title="답변 완료 체크">
                <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
              </button>
              <button type="button" class="act-icon-btn" data-act="hide" title="목록에서 숨기기">
                <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
              <button type="button" class="send-btn" data-act="send">${isOnAir ? "송출 중" : "띄우기"}</button>
            </div>
          </div>
          <p class="q-item-text" data-act="send" title="클릭하면 즉시 화면에 송출">${esc(q.content)}</p>
        </article>`;
    }).join("");
  }

  /* ---------------- Emergency TSV Paste Parser ---------------- */
  function parsePastedTsv(raw) {
    const lines = String(raw || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split("\t").map((c) => c.trim());
      if (cols[0] === "제출시각" || cols[0] === "대상" || cols[1] === "questionId") continue;
      if (cols.length >= 6) {
        out.push({ submittedAt: cols[0], id: cols[1], target: cols[3], nickname: cols[4], content: cols.slice(5).join(" ") });
      } else if (cols.length >= 3) {
        out.push({ target: cols[0], nickname: cols[1], content: cols.slice(2).join(" ") });
      } else if (cols.length === 2) {
        out.push({ target: "발굴단 전체", nickname: cols[0], content: cols[1] });
      } else {
        out.push({ target: "발굴단 전체", nickname: "익명", content: cols[0] });
      }
    }
    return out;
  }

  /* ---------------- Overlay Viewport Scale ---------------- */
  function updateOverlayScale() {
    if (!IS_OVERLAY) return;
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080) || 1;
    document.documentElement.style.setProperty("--overlay-scale", scale.toFixed(5));
  }

  function populateGuideUrls() {
    const base = window.location.origin + window.location.pathname;
    const starredIds = Object.keys(marks.starred).filter((k) => marks.starred[k]);
    const pickQuery = starredIds.length ? `&picks=${encodeURIComponent(starredIds.join(","))}` : "";
    if ($("overlayUrlInput")) $("overlayUrlInput").value = `${base}?overlay=1`;
    if ($("dockUrlInput")) $("dockUrlInput").value = `${base}?dock=1${pickQuery}`;
    if ($("stageUrlInput")) $("stageUrlInput").value = `${base}?clean=1${pickQuery}`;
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      window.prompt("아래 주소를 복사해 주세요 (Ctrl+C):", text);
    }
  }

  /* ---------------- Event Listeners ---------------- */
  function bindEvents() {
    window.addEventListener("resize", updateOverlayScale);

    window.addEventListener("storage", (e) => {
      if (e.key === LIVE_KEY && e.newValue) {
        try {
          liveState = JSON.parse(e.newValue);
          applyLiveDisplay(true);
          if (!IS_OVERLAY) renderController();
        } catch {}
      } else if (e.key === MARKS_KEY && e.newValue && !IS_OVERLAY) {
        marks = Object.assign({ starred: {}, done: {}, hidden: {}, customRows: [] }, loadJSON(MARKS_KEY, {}));
        renderController();
      }
    });

    if (bus) {
      bus.onmessage = (ev) => {
        if (ev && ev.data && typeof ev.data.rev === "number") {
          liveState = ev.data;
          applyLiveDisplay(true);
          if (!IS_OVERLAY) renderController();
        }
      };
    }

    // Lightweight heartbeat poll for OBS inactive->active scene sync
    setInterval(() => {
      const latest = loadJSON(LIVE_KEY, null);
      if (latest && typeof latest.rev === "number" && latest.rev !== liveState.rev) {
        liveState = latest;
        applyLiveDisplay(true);
        if (!IS_OVERLAY) renderController();
      }
    }, 400);

    if (IS_OVERLAY) return;

    $("toggleDrawerBtn").addEventListener("click", () => {
      document.body.classList.toggle("drawer-closed");
    });
    $("closeDrawerBtn").addEventListener("click", () => {
      document.body.classList.add("drawer-closed");
    });

    $("openRemoteBtn").addEventListener("click", () => {
      const url = `${window.location.pathname}?dock=1`;
      window.open(url, "balguldan_qna_remote", "width=540,height=860,menubar=no,toolbar=no");
      document.body.classList.add("drawer-closed");
    });

    $("stagePrevBtn").addEventListener("click", () => stepQuestion(-1, false));
    $("stageNextBtn").addEventListener("click", () => stepQuestion(1, false));
    $("stageHideBtn").addEventListener("click", () => hideFromAir());

    $("ctrlHideBtn").addEventListener("click", () => hideFromAir());
    $("ctrlDoneNextBtn").addEventListener("click", () => {
      stepQuestion(1, liveState.isLive);
    });

    $("targetTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-target]");
      if (!btn) return;
      filterTarget = btn.dataset.target;
      renderController();
    });

    $("filterStarredBtn").addEventListener("click", () => {
      filterStarredOnly = !filterStarredOnly;
      renderController();
    });

    const toggleCuratedBtn = $("toggleCuratedBtn");
    if (toggleCuratedBtn) {
      toggleCuratedBtn.addEventListener("click", () => {
        useCuratedMode = !useCuratedMode;
        questions = useCuratedMode && Array.isArray(window.GOTY_CURATED_QNA)
          ? normalizeRows([...(marks.customRows || []), ...window.GOTY_CURATED_QNA])
          : normalizeRows([...(marks.customRows || []), ...sheetQuestions]);
        const badge = $("syncStatusBadge");
        if (badge) {
          badge.textContent = useCuratedMode
            ? `통합 묶음 · ${questions.length}건`
            : `시트 원본 · ${questions.length}건`;
        }
        renderController();
      });
    }

    $("filterUnansweredBtn").addEventListener("click", () => {
      filterUnansweredOnly = !filterUnansweredOnly;
      renderController();
    });

    $("searchInput").addEventListener("input", (e) => {
      searchQuery = e.target.value || "";
      renderController();
    });

    $("refreshSheetBtn").addEventListener("click", () => syncFromGoogleSheet(false));

    $("copyPicksLinkBtn").addEventListener("click", () => {
      const starredIds = Object.keys(marks.starred).filter((k) => marks.starred[k]);
      if (!starredIds.length) {
        showToast("먼저 별 아이콘을 눌러 선별할 질문을 골라 주세요.", true);
        return;
      }
      const base = window.location.origin + window.location.pathname;
      const link = `${base}?picks=${encodeURIComponent(starredIds.join(","))}`;
      copyText(link, `선별 질문 ${starredIds.length}건 공유 링크를 복사했습니다.`);
    });

    $("resetMarksBtn").addEventListener("click", () => {
      const doneCnt = Object.keys(marks.done).length;
      const hiddenCnt = Object.keys(marks.hidden).length;
      if (!doneCnt && !hiddenCnt) {
        showToast("초기화할 완료·숨김 항목이 없습니다.");
        return;
      }
      marks.done = {};
      marks.hidden = {};
      saveJSON(MARKS_KEY, marks);
      renderController();
      showToast("완료 및 숨김 표시를 초기화했습니다.");
    });

    $("questionList").addEventListener("click", (e) => {
      const actEl = e.target.closest("[data-act]");
      const card = e.target.closest(".q-item");
      if (!actEl || !card) return;
      const qid = card.dataset.qid;
      const q = questions.find((item) => item.id === qid);
      if (!q) return;

      const act = actEl.dataset.act;
      if (act === "send") {
        if (liveState.isLive && liveState.question && liveState.question.id === qid) {
          hideFromAir();
        } else {
          showQuestionOnAir(q);
        }
      } else if (act === "star") {
        if (marks.starred[qid]) delete marks.starred[qid];
        else marks.starred[qid] = true;
        saveJSON(MARKS_KEY, marks);
        renderController();
      } else if (act === "done") {
        if (marks.done[qid]) delete marks.done[qid];
        else marks.done[qid] = true;
        saveJSON(MARKS_KEY, marks);
        renderController();
      } else if (act === "hide") {
        marks.hidden[qid] = true;
        saveJSON(MARKS_KEY, marks);
        if (liveState.isLive && liveState.question && liveState.question.id === qid) {
          hideFromAir();
        }
        renderController();
      }
    });

    // Guide Modal
    $("openGuideBtn").addEventListener("click", () => {
      populateGuideUrls();
      $("guideModal").hidden = false;
    });
    $("closeGuideBtn").addEventListener("click", () => {
      $("guideModal").hidden = true;
    });
    $("guideModal").addEventListener("click", (e) => {
      if (e.target === $("guideModal")) $("guideModal").hidden = true;
      const copyBtn = e.target.closest("[data-copy-target]");
      if (copyBtn) {
        const inp = $(copyBtn.dataset.copyTarget);
        if (inp) copyText(inp.value, "주소를 클립보드에 복사했습니다.");
      }
    });

    // Paste Modal
    $("openPasteModalBtn").addEventListener("click", () => {
      $("pasteModal").hidden = false;
    });
    $("closePasteBtn").addEventListener("click", () => {
      $("pasteModal").hidden = true;
    });
    $("pasteModal").addEventListener("click", (e) => {
      if (e.target === $("pasteModal")) $("pasteModal").hidden = true;
    });
    $("applyPasteBtn").addEventListener("click", () => {
      const parsed = parsePastedTsv($("pasteTextarea").value);
      if (!parsed.length) {
        showToast("붙여넣은 질문 내용이 없습니다.", true);
        return;
      }
      marks.customRows = parsed;
      saveJSON(MARKS_KEY, marks);
      questions = normalizeRows([...parsed, ...questions]);
      saveJSON(CACHE_KEY, questions);
      $("pasteModal").hidden = true;
      renderController();
      showToast(`붙여넣은 질문 ${parsed.length}건을 반영했습니다.`);
    });
    $("clearCustomPasteBtn").addEventListener("click", () => {
      marks.customRows = [];
      saveJSON(MARKS_KEY, marks);
      $("pasteTextarea").value = "";
      syncFromGoogleSheet(false);
      $("pasteModal").hidden = true;
    });

    // Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "Escape") {
        if (!$("guideModal").hidden) { $("guideModal").hidden = true; return; }
        if (!$("pasteModal").hidden) { $("pasteModal").hidden = true; return; }
        if (isTyping) { e.target.blur(); return; }
        if (!IS_DOCK && !document.body.classList.contains("drawer-closed")) {
          document.body.classList.add("drawer-closed");
          return;
        }
        hideFromAir();
        return;
      }
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === "Space" || e.key === "ArrowRight") {
        e.preventDefault();
        stepQuestion(1, false);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepQuestion(-1, false);
      } else if (e.key === "Enter") {
        e.preventDefault();
        stepQuestion(1, liveState.isLive);
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        hideFromAir();
      } else if ((e.key === "h" || e.key === "H") && !IS_DOCK) {
        e.preventDefault();
        document.body.classList.toggle("drawer-closed");
      } else if (e.key === "s" || e.key === "S") {
        if (liveState.question) {
          const id = liveState.question.id;
          if (marks.starred[id]) delete marks.starred[id];
          else marks.starred[id] = true;
          saveJSON(MARKS_KEY, marks);
          renderController();
        }
      }
    });
  }

  /* ---------------- Boot ---------------- */
  function init() {
    document.body.classList.remove("mode-stage", "mode-overlay", "mode-dock");
    if (IS_OVERLAY) {
      document.body.classList.add("mode-overlay");
      updateOverlayScale();
    } else if (IS_DOCK) {
      document.body.classList.add("mode-dock");
    } else {
      document.body.classList.add("mode-stage");
      if (IS_CLEAN) document.body.classList.add("drawer-closed");
      if (IS_OBS_PURE) document.body.classList.add("is-obs-clean");
    }

    importPicksFromUrl();
    applyLiveDisplay(false);
    bindEvents();

    if (!IS_OVERLAY) {
      renderController();
      syncFromGoogleSheet(true);
    }
  }

  init();
})();
