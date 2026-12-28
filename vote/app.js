(function () {
  const EV = window.BALGULDAN_EVENT;
  const DATA = window.GOTY_DATA;
  const STORAGE_VOTES = "balguldan_goty_2026_votes_v3";
  const STORAGE_QA = "balguldan_goty_2026_qa_v3";
  const STORAGE_VOTER_ID = "balguldan_goty_2026_voter_id";
  const STORAGE_VOTE_META = "balguldan_goty_2026_vote_meta_v3";

  const isVotingClosed = () => (EV ? !EV.isVotingOpen() : false);
  const getPhase = () => (EV ? EV.getEventPhase() : "voting");

  function resolveStepFromHash(hashStr) {
    const h = String(hashStr || window.location.hash || "").trim();
    if (h === "#qa") return DATA.categories.length;
    if (h.startsWith("#cat-")) {
      const catId = h.slice(5);
      const idx = DATA.categories.findIndex((c) => c.id === catId);
      if (idx >= 0) return idx;
    }
    return 0;
  }

  function getOrCreateVoterId() {
    try {
      const existing = localStorage.getItem(STORAGE_VOTER_ID);
      if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    } catch {}
    const id =
      (window.crypto && typeof window.crypto.randomUUID === "function")
        ? window.crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    try {
      localStorage.setItem(STORAGE_VOTER_ID, id);
    } catch {}
    return id;
  }

  const QA_INDEX = DATA.categories.length;
  const TOTAL_STEPS = QA_INDEX + 1;

  const state = {
    stepIndex: resolveStepFromHash(window.location.hash), // 0..5 = categories, 6 = Q&A
    voterId: getOrCreateVoterId(),
    votes: loadJSON(STORAGE_VOTES, {}),
    voteMeta: loadJSON(STORAGE_VOTE_META, null),
    voteDirty: false,
    questions: loadJSON(STORAGE_QA, []),
    qaTargetId: DATA.qaTargets[0].id,
    qaShowAll: false,
    submittingVote: false,
    submittingQa: false
  };

  const isQaStep = () => state.stepIndex === QA_INDEX;

  let localWarned = false;
  let trophyCleanup = null;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ensureThree = () =>
    window.BalguldanTrophy
      ? window.BalguldanTrophy.ensureThree()
      : Promise.reject(new Error("BalguldanTrophy unavailable"));

  const $ = (sel) => document.querySelector(sel);
  const esc = (str = "") =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_VOTES, JSON.stringify(state.votes));
      localStorage.setItem(STORAGE_QA, JSON.stringify(state.questions));
      if (state.voteMeta) {
        localStorage.setItem(STORAGE_VOTE_META, JSON.stringify(state.voteMeta));
      }
    } catch {}
  }

  async function postToApi(payload) {
    const endpoint = String(DATA.apiUrl || "").trim();
    if (!endpoint) {
      if (!localWarned) {
        localWarned = true;
        console.info("[GOTY] DATA.apiUrl 미설정 — 로컬 미리보기 모드로 저장됩니다.");
      }
      return { ok: true, localOnly: true, submittedAt: new Date().toISOString() };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow",
        signal: controller.signal
      });
      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error("서버 응답을 해석하지 못했습니다.");
      }
      if (!res.ok || !json || json.ok === false) {
        throw new Error((json && json.error) || "전송에 실패했습니다.");
      }
      return json;
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new Error("응답 시간이 초과되었습니다. 다시 시도해 주세요.");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  let toastTimer = null;
  function showToast(msg, isError = false) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), isError ? 3200 : 2000);
  }

  function getMember(id) {
    return DATA.members.find((m) => m.id === id);
  }

  function getQaTarget(id) {
    return DATA.qaTargets.find((t) => t.id === id);
  }

  function isCategoryVoted(cat) {
    if (!cat) return false;
    const v = state.votes[cat.id];
    if (!v) return false;
    if (cat.type === "open") return Boolean(v.title && v.title.trim().length > 0);
    if (cat.type === "member") return Boolean(v.id && Array.isArray(cat.nomineeIds) && cat.nomineeIds.includes(v.id));
    if (Array.isArray(cat.nominees)) return Boolean(v.id && cat.nominees.some((n) => n.id === v.id));
    return Boolean(v.id);
  }

  function countVoted() {
    return DATA.categories.filter(isCategoryVoted).length;
  }

  function getPickLabel(cat) {
    if (!cat) return "";
    const v = state.votes[cat.id];
    if (!isCategoryVoted(cat)) return "";
    if (cat.type === "open") return v.title.trim();
    if (cat.type === "member") {
      const m = getMember(v.id);
      return m ? m.name : "";
    }
    const nom = Array.isArray(cat.nominees) ? cat.nominees.find((n) => n.id === v.id) : null;
    return nom ? nom.title : "";
  }

  function updateGlobalProgress() {
    const total = DATA.categories.length;
    const done = countVoted();
    const ratio = total ? done / total : 0;
    const hasSubmitted = Boolean(state.voteMeta && state.voteMeta.submittedAt);
    const qaCount = state.questions.length;
    const onQa = isQaStep();

    $("#topProgressFill").style.transform = `scaleX(${ratio})`;
    const votePart = hasSubmitted
      ? (state.voteDirty ? `${done}/${total} 부문 수정 중` : `${done}/${total} 부문 제출됨`)
      : `${done}/${total} 부문 완료`;
    $("#bottomProgressText").textContent = qaCount > 0 ? `${votePart} · 질문 ${qaCount}건` : votePart;

    const atStart = state.stepIndex <= 0;
    const atEnd = state.stepIndex >= QA_INDEX;
    ["#prevCatBtn", "#bottomPrevBtn"].forEach((sel) => {
      const el = $(sel);
      if (el) el.disabled = atStart;
    });
    ["#nextCatBtn", "#bottomNextBtn"].forEach((sel) => {
      const el = $(sel);
      if (el) el.disabled = atEnd;
    });

    const submitBtn = $("#submitBallotBtn");
    if (!state.submittingVote && submitBtn) {
      if (isVotingClosed()) {
        submitBtn.disabled = true;
        submitBtn.textContent = getPhase() === "pre-vote" ? "투표 오픈 예정" : "투표 마감";
      } else {
        submitBtn.disabled = false;
        if (onQa && hasSubmitted && !state.voteDirty) {
          submitBtn.textContent = "참여 완료";
        } else {
          submitBtn.textContent = hasSubmitted ? "투표 수정 제출" : "투표 제출하기";
        }
      }
    }
  }

  /* Same-document hand-off via shared motion layer (falls back to instant swap). */
  const withVT = (fn, opts) => (window.Motion ? window.Motion.vt(fn, opts) : fn());

  function goToStep(nextIdx, scrollTop = false) {
    const clamped = Math.max(0, Math.min(QA_INDEX, nextIdx));
    if (clamped === state.stepIndex) return;
    const prevIdx = state.stepIndex;
    const dir = clamped > prevIdx ? 1 : -1;
    const switchingPanel = (prevIdx === QA_INDEX) !== (clamped === QA_INDEX);
    state.stepIndex = clamped;
    withVT(() => renderCurrentStep(dir), { dir, scope: switchingPanel ? "view" : "cat" });
    if (scrollTop || switchingPanel) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  function renderCurrentStep(dir = 0) {
    const onQa = isQaStep();
    if (onQa && trophyCleanup) {
      trophyCleanup();
      trophyCleanup = null;
    }
    document.querySelectorAll(".view-panel").forEach((p) => {
      p.classList.toggle("active", p.id === (onQa ? "view-qa" : "view-vote"));
    });
    renderStepper();
    if (onQa) {
      renderQA();
    } else {
      renderBallot(dir);
    }
    updateGlobalProgress();
  }

  /* ---------------- STEPPER & VIEW 1: BALLOT ---------------- */
  function renderStepper() {
    const container = $("#catDots");
    const catDots = DATA.categories
      .map((cat, idx) => {
        const voted = isCategoryVoted(cat);
        const current = idx === state.stepIndex;
        return `<button type="button" class="cat-dot num ${voted ? "voted" : ""} ${current ? "current" : ""}" data-idx="${idx}" title="${esc(cat.title)}">${cat.indexLabel}</button>`;
      })
      .join("");
    const hasQa = state.questions.length > 0;
    const qaDot = `<button type="button" class="cat-dot cat-dot--qa num ${hasQa ? "voted" : ""} ${isQaStep() ? "current" : ""}" data-idx="${QA_INDEX}" title="멤버에게 질문 남기기">Q&amp;A</button>`;
    container.innerHTML = catDots + qaDot;

    container.querySelectorAll(".cat-dot").forEach((btn) => {
      const idx = Number(btn.dataset.idx);
      if (DATA.categories[idx] && DATA.categories[idx].type === "open") {
        btn.addEventListener("pointerenter", () => { ensureThree().catch(() => {}); }, { once: true });
      }
      btn.addEventListener("click", () => goToStep(idx));
    });
  }

  function renderBallot(dir = 0) {
    if (trophyCleanup) {
      trophyCleanup();
      trophyCleanup = null;
    }

    const cat = DATA.categories[state.stepIndex];
    const voted = isCategoryVoted(cat);
    const pickLabel = getPickLabel(cat);
    const curator = cat.curatorId ? getMember(cat.curatorId) : null;

    let bodyHTML = "";

    if (cat.type === "clip") {
      const selectedId = state.votes[cat.id]?.id;
      const isFive = cat.fiveGrid || cat.nominees.length === 5;
      bodyHTML = `
        <div class="nominee-grid${isFive ? " is-five" : ""}">
          ${cat.nominees
            .map((nom, idx) => {
              const sel = selectedId === nom.id;
              const clipImg = nom.image || nom.thumbnail || "";
              const clipUrl = nom.url || nom.watchUrl || nom.link || "";
              return `
                <article class="nominee-card nominee-card--clip ${sel ? "selected" : ""}" data-nom-id="${esc(nom.id)}">
                  <div class="clip-media${clipImg ? " has-thumb" : ""}">
                    ${
                      clipImg
                        ? `<img class="clip-media__thumb" src="${esc(clipImg)}" alt="${esc(nom.title)}" width="480" height="270" loading="lazy" decoding="async">`
                        : ""
                    }
                    <span class="voted-seal">✓ 투표 완료</span>
                    <div class="clip-media__bottom">
                      ${
                        clipUrl
                          ? `<a class="clip-ext-link" href="${esc(clipUrl)}" target="_blank" rel="noopener">원본 영상 보기 <span aria-hidden="true">↗</span></a>`
                          : ""
                      }
                    </div>
                  </div>
                  <div class="nominee-meta">
                    <h3>${esc(nom.title)}</h3>
                    ${nom.studio ? `<p>${esc(nom.studio)}</p>` : ""}
                  </div>
                  <button type="button" class="vote-cta" aria-pressed="${sel}">${sel ? "✓ 투표 완료" : "투표"}</button>
                </article>
              `;
            })
            .join("")}
        </div>
      `;
    } else if (cat.type === "choice") {
      const selectedId = state.votes[cat.id]?.id;
      const isFive = cat.fiveGrid || cat.nominees.length === 5;
      bodyHTML = `
        <div class="nominee-grid${isFive ? " is-five" : ""}">
          ${cat.nominees
            .map((nom) => {
              const sel = selectedId === nom.id;
              const picker = nom.pickerId ? getMember(nom.pickerId) : null;
              const isTbd = Boolean(nom.tbd || !nom.image);
              const imgSrc = nom.image || (picker ? picker.avatar : "../assets/balguldan-logo.webp");
              return `
                <article class="nominee-card${isTbd ? " is-tbd" : ""} ${sel ? "selected" : ""}" data-nom-id="${esc(nom.id)}">
                  <div class="poster-media${isTbd ? " poster-media--tbd" : ""}">
                    <span class="voted-seal">✓ 투표 완료</span>
                    ${
                      picker
                        ? `<span class="picker-badge"><img src="${esc(picker.avatar)}" alt="">${esc(picker.name)} PICK</span>`
                        : ""
                    }
                    <img class="poster-media__img" src="${esc(imgSrc)}" alt="${esc(nom.title)}" width="${isTbd ? "128" : "460"}" height="${isTbd ? "128" : "215"}" loading="lazy" decoding="async">
                  </div>
                  <div class="nominee-meta">
                    <h3>${esc(nom.title)}</h3>
                    ${nom.studio ? `<p>${esc(nom.studio)}</p>` : ""}
                  </div>
                  <button type="button" class="vote-cta" aria-pressed="${sel}">${sel ? "✓ 투표 완료" : "투표"}</button>
                </article>
              `;
            })
            .join("")}
        </div>
      `;
    } else if (cat.type === "open") {
      const saved = state.votes[cat.id] || { title: "", reason: "" };
      bodyHTML = `
        <div class="goty-open-layout">
          <div class="trophy-stage" id="trophyStage" role="img" aria-label="게임발굴단 금빛 G 트로피">
            <div class="trophy-fallback">
              <img src="../assets/balguldan-logo.webp" alt="게임발굴단" width="140" height="83" decoding="async">
            </div>
          </div>

          <div class="goty-inputs">
            <div class="field-group">
              <label class="field-label" for="gotyTitleInput">올해의 게임 제목 (필수)</label>
              <input class="text-input" id="gotyTitleInput" type="text" maxlength="60" value="${esc(saved.title)}" placeholder="편한 대로 적어주시면 알아서 분류해 드립니다.">
            </div>

            <div class="field-group">
              <label class="field-label" for="gotyReasonInput">한 줄 추천 이유 (선택)</label>
              <textarea class="text-area" id="gotyReasonInput" maxlength="200" placeholder="이 게임이 올해의 게임인 이유를 짧게 적어주세요.">${esc(saved.reason || "")}</textarea>
            </div>

            <div class="autosave-note ${voted ? "saved" : ""}" id="gotyAutoNote">
              ${voted ? `✓ 자동 기록됨: ${esc(saved.title)}` : "입력하면 자동으로 기록됩니다."}
            </div>
          </div>
        </div>
      `;
    } else if (cat.type === "member") {
      const selectedId = state.votes[cat.id]?.id;
      const nominees = cat.nomineeIds.map(getMember).filter(Boolean);
      bodyHTML = `
        <div class="nominee-grid is-five">
          ${nominees
            .map((m) => {
              const sel = selectedId === m.id;
              return `
                <article class="member-card ${sel ? "selected" : ""}" data-member-id="${esc(m.id)}">
                  <div class="member-stage">
                    <span class="voted-seal">✓ 투표 완료</span>
                    <img src="${esc(m.avatar)}" alt="${esc(m.name)}" width="128" height="128">
                  </div>
                  <div class="member-name-box">
                    <h3>${esc(m.name)}</h3>
                  </div>
                  <button type="button" class="vote-cta" aria-pressed="${sel}">${sel ? "✓ 투표 완료" : "투표"}</button>
                </article>
              `;
            })
            .join("")}
        </div>
      `;
    }

    $("#ballotStage").innerHTML = `
      <div class="cat-header">
        <div class="cat-head-left">
          <div class="cat-kicker-row">
            <span class="sec-kicker">${esc(cat.en)}</span>
            ${
              curator
                ? `<span class="curator-chip"><img src="${esc(curator.avatar)}" alt="">${esc(curator.name)} 선정</span>`
                : ""
            }
          </div>
          <h1 class="cat-title${cat.isGoty ? " is-goty" : ""}">${esc(cat.title)}</h1>
        </div>
        <span class="status-pill ${voted ? "done" : ""}" id="catStatusPill">
          ${voted ? `✓ ${esc(pickLabel)}` : "미선택"}
        </span>
      </div>
      ${bodyHTML}
    `;

    bindBallotEvents(cat);
    if (cat.type === "open") {
      const stageEl = $("#trophyStage");
      let cancelled = false;
      trophyCleanup = () => { cancelled = true; };
      ensureThree()
        .then(() => {
          if (cancelled || !document.body.contains(stageEl)) return;
          trophyCleanup = window.BalguldanTrophy.mount(stageEl, { dust: false });
        })
        .catch(() => {
          if (!cancelled && stageEl) stageEl.classList.add("nogl");
        });
    }
    updateGlobalProgress();

    // Directional Apple spring transition & micro-staggered card reveal
    if (!reduceMotion && $("#ballotStage").animate) {
      const stageEl = $("#ballotStage");
      stageEl.getAnimations().forEach((a) => a.cancel());
      if (dir !== 0 && !window.__VT_ACTIVE__) {
        stageEl.animate(
          [
            { opacity: 0.25, transform: `translateX(${dir * 22}px)` },
            { opacity: 1, transform: "translateX(0)" }
          ],
          { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
      // Media develop-in is handled by the shared motion layer; keep the stagger only as a fallback.
      if (!window.Motion) stageEl.querySelectorAll(".nominee-card, .member-card, .goty-open-layout").forEach((el, i) => {
        el.animate(
          [
            { opacity: 0, transform: "translateY(12px) scale(0.985)" },
            { opacity: 1, transform: "translateY(0) scale(1)" }
          ],
          { duration: 380, delay: Math.min(i * 26, 150), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
        );
      });
    }
  }

  function syncSelectionUI(cat, label) {
    const pillEl = $("#catStatusPill");
    if (pillEl) {
      pillEl.textContent = `✓ ${label}`;
      pillEl.classList.add("done");
    }
    renderStepper();
    updateGlobalProgress();
  }

  function bindBallotEvents(cat) {
    if (cat.type === "choice" || cat.type === "clip") {
      document.querySelectorAll(".clip-media__thumb").forEach((img) => {
        img.addEventListener("error", () => {
          const media = img.closest(".clip-media");
          if (media) media.classList.remove("has-thumb");
          img.remove();
        });
      });
      document.querySelectorAll(".clip-ext-link").forEach((link) => {
        link.addEventListener("click", (e) => {
          e.stopPropagation();
        });
      });
      const cards = [...document.querySelectorAll(".nominee-card")];
      cards.forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target && e.target.closest && e.target.closest(".clip-ext-link")) return;
          if (isVotingClosed()) {
            showToast("투표 기간이 마감되었습니다.", true);
            return;
          }
          const nomId = card.dataset.nomId;
          const nom = cat.nominees.find((n) => n.id === nomId);
          if (!nom) return;
          state.votes[cat.id] = { id: nomId };
          state.voteDirty = true;
          saveState();
          cards.forEach((c) => {
            const sel = c.dataset.nomId === nomId;
            c.classList.toggle("selected", sel);
            const btn = c.querySelector(".vote-cta");
            if (btn) {
              btn.setAttribute("aria-pressed", String(sel));
              btn.textContent = sel ? "✓ 투표 완료" : "투표";
            }
          });
          syncSelectionUI(cat, nom.title);
          showToast(`'${nom.title}'에 투표했습니다.`);
        });
      });
    } else if (cat.type === "member") {
      const cards = [...document.querySelectorAll(".member-card")];
      cards.forEach((card) => {
        card.addEventListener("click", () => {
          if (isVotingClosed()) {
            showToast("투표 기간이 마감되었습니다.", true);
            return;
          }
          const mId = card.dataset.memberId;
          const m = getMember(mId);
          state.votes[cat.id] = { id: mId };
          state.voteDirty = true;
          saveState();
          cards.forEach((c) => {
            const sel = c.dataset.memberId === mId;
            c.classList.toggle("selected", sel);
            const btn = c.querySelector(".vote-cta");
            if (btn) {
              btn.setAttribute("aria-pressed", String(sel));
              btn.textContent = sel ? "✓ 투표 완료" : "투표";
            }
          });
          syncSelectionUI(cat, m.name);
          showToast(`'${m.name}'에게 투표했습니다.`);
        });
      });
    } else if (cat.type === "open") {
      const titleInput = $("#gotyTitleInput");
      const reasonInput = $("#gotyReasonInput");
      const noteEl = $("#gotyAutoNote");
      const pillEl = $("#catStatusPill");

      const syncOpenVote = () => {
        const title = titleInput.value.trim();
        const reason = reasonInput.value.trim();
        if (title) {
          state.votes[cat.id] = { title, reason };
          noteEl.textContent = `✓ 자동 기록됨: ${title}`;
          noteEl.classList.add("saved");
          pillEl.textContent = `✓ ${title}`;
          pillEl.classList.add("done");
        } else {
          delete state.votes[cat.id];
          noteEl.textContent = "입력하면 자동으로 기록됩니다.";
          noteEl.classList.remove("saved");
          pillEl.textContent = "미선택";
          pillEl.classList.remove("done");
        }
        state.voteDirty = true;
        saveState();
        renderStepper();
        updateGlobalProgress();
      };

      titleInput.disabled = isVotingClosed();
      reasonInput.disabled = isVotingClosed();
      titleInput.addEventListener("input", syncOpenVote);
      reasonInput.addEventListener("input", syncOpenVote);
    }
  }

  /* ---------------- VIEW 2: Q & A ---------------- */
  function renderQA() {
    const tabsEl = $("#qaMemberTabs");
    tabsEl.innerHTML = DATA.qaTargets
      .map((t) => {
        const cnt = state.questions.filter((q) => q.targetId === t.id).length;
        const active = state.qaTargetId === t.id;
        return `
          <button type="button" class="qa-member-tab ${active ? "active" : ""}" data-tid="${esc(t.id)}">
            <img src="${esc(t.avatar)}" alt="${esc(t.name)}" class="${t.isLogo ? "logo-av" : ""}">
            <b>${esc(t.name)}</b>
            <span class="qa-count num">${cnt}</span>
          </button>
        `;
      })
      .join("");

    tabsEl.querySelectorAll(".qa-member-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.qaTargetId = btn.dataset.tid;
        state.qaShowAll = false;
        renderQA();
      });
    });

    const target = getQaTarget(state.qaTargetId);
    const hasSubmitted = Boolean(state.voteMeta && state.voteMeta.submittedAt);
    $("#qaTotalStatus").textContent = hasSubmitted && !state.voteDirty
      ? `✓ 투표 제출됨 · 질문 ${state.questions.length}건`
      : `작성한 질문 ${state.questions.length}건`;
    $("#qaProfileBanner").innerHTML = `
      <img src="${esc(target.avatar)}" alt="${esc(target.name)}" class="${target.isLogo ? "logo-av" : ""}">
      <h2>${esc(target.name)}에게 질문하기</h2>
    `;
    $("#qaContentLabel").textContent = `${target.name}에게 남길 질문`;

    const filtered = state.qaShowAll
      ? state.questions
      : state.questions.filter((q) => q.targetId === state.qaTargetId);

    $("#qaListTitle").textContent = state.qaShowAll
      ? `전체 남긴 질문 (${filtered.length})`
      : `${target.name}에게 남긴 질문 (${filtered.length})`;
    $("#qaToggleAllBtn").textContent = state.qaShowAll ? `${target.name} 질문만 보기` : "전체 질문 보기";

    const listEl = $("#qaListContainer");
    if (!filtered.length) {
      listEl.innerHTML = `<p class="qa-empty">아직 등록된 질문이 없습니다.</p>`;
    } else {
      listEl.innerHTML = filtered
        .map((q) => {
          const tgt = getQaTarget(q.targetId);
          return `
            <div class="qa-item">
              <div class="qa-item-head">
                <span>To. <strong>${esc(tgt ? tgt.name : q.targetId)}</strong> · ${esc(q.nickname || "익명")}</span>
                <button type="button" class="del-btn" data-qid="${esc(q.id)}" ${isVotingClosed() ? "disabled" : ""}>삭제</button>
              </div>
              <p class="qa-item-body">${esc(q.content)}</p>
            </div>
          `;
        })
        .join("");

      listEl.querySelectorAll(".del-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const qid = btn.dataset.qid;
          btn.disabled = true;
          btn.textContent = "삭제 중...";
          try {
            await postToApi({
              type: "qa_delete",
              voterId: state.voterId,
              questionId: qid
            });
            state.questions = state.questions.filter((q) => q.id !== qid);
            saveState();
            renderStepper();
            renderQA();
            updateGlobalProgress();
            showToast("질문을 삭제했습니다.");
          } catch (err) {
            btn.disabled = false;
            btn.textContent = "삭제";
            showToast((err && err.message) || "질문 삭제에 실패했습니다.", true);
          }
        });
      });
    }
  }

  /* ---------------- GLOBAL EVENTS ---------------- */
  function moveStep(delta) {
    goToStep(state.stepIndex + delta);
  }

  function openCompletionModal(done, total) {
    const qaCount = state.questions.length;
    const liveFull = EV ? EV.schedule.displayLiveFull : "12월 30일 (수) 20:00";
    $("#submitModalTitle").textContent = "참여가 완료되었습니다";
    $("#submitModalDesc").textContent = qaCount > 0
      ? `총 ${done}/${total}개 부문 투표와 질문 ${qaCount}건이 접수되었습니다. ${liveFull} 라이브에서 결과를 확인해 주세요.`
      : `총 ${done}/${total}개 부문 투표가 접수되었습니다. ${liveFull} 라이브에서 결과를 확인해 주세요.`;
    $("#submitModal").classList.add("open");
  }

  async function submitPendingQaDraft() {
    const contentEl = $("#qaContent");
    const content = contentEl ? contentEl.value.trim() : "";
    if (!content) return false;

    const target = getQaTarget(state.qaTargetId);
    const nickname = ($("#qaNickname") && $("#qaNickname").value.trim()) || "익명";
    const questionId = `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    await postToApi({
      type: "qa",
      voterId: state.voterId,
      questionId,
      targetId: state.qaTargetId,
      targetName: target ? target.name : state.qaTargetId,
      nickname,
      content
    });
    state.questions.unshift({
      id: questionId,
      targetId: state.qaTargetId,
      nickname,
      content
    });
    contentEl.value = "";
    saveState();
    renderStepper();
    renderQA();
    return true;
  }

  function buildVoteLabels() {
    const byId = Object.fromEntries(DATA.categories.map((c) => [c.id, c]));
    const goty = state.votes["goty-open"] || {};
    const replayCat = byId["replay-of-the-year"] || byId["replay"] || byId["rediscovery"];
    const replayLabel = getPickLabel(replayCat);
    return {
      clip: getPickLabel(byId["clip-of-the-year"]),
      replay: replayLabel,
      rediscovery: replayLabel,
      member: getPickLabel(byId["member-of-the-year"]),
      wizlo: getPickLabel(byId["wizlo-like"]),
      membersChoice: getPickLabel(byId["members-choice"]),
      gotyTitle: (goty.title || "").trim(),
      gotyReason: (goty.reason || "").trim()
    };
  }

  async function handleSubmitBallot() {
    if (state.submittingVote) return;
    if (isVotingClosed()) {
      showToast("투표 기간이 마감되었습니다.", true);
      return;
    }
    const done = countVoted();
    const total = DATA.categories.length;
    const hasSubmitted = Boolean(state.voteMeta && state.voteMeta.submittedAt);
    const onQa = isQaStep();

    if (onQa && hasSubmitted && !state.voteDirty) {
      const submitBtn = $("#submitBallotBtn");
      const qaBtn = $("#qaSubmitBtn");
      state.submittingVote = true;
      state.submittingQa = true;
      submitBtn.disabled = true;
      if (qaBtn) qaBtn.disabled = true;
      submitBtn.textContent = "마무리 중...";
      try {
        await submitPendingQaDraft();
        openCompletionModal(done, total);
      } catch (err) {
        showToast((err && err.message) || "질문 등록에 실패했습니다. 잠시 후 다시 시도해 주세요.", true);
      } finally {
        state.submittingVote = false;
        state.submittingQa = false;
        if (qaBtn) qaBtn.disabled = false;
        updateGlobalProgress();
      }
      return;
    }

    if (done === 0) {
      showToast("최소 1개 부문 이상 투표해 주세요.", true);
      if (onQa) goToStep(0, true);
      return;
    }

    const submitBtn = $("#submitBallotBtn");
    state.submittingVote = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "제출 중...";

    let voteSaved = false;
    let updated = hasSubmitted;
    try {
      const res = await postToApi({
        type: "vote",
        voterId: state.voterId,
        votedCount: done,
        labels: buildVoteLabels(),
        votes: state.votes
      });
      updated = res.mode === "updated" || hasSubmitted;
      state.voteMeta = {
        submittedAt: res.submittedAt || new Date().toISOString(),
        mode: updated ? "updated" : "created"
      };
      state.voteDirty = false;
      saveState();
      voteSaved = true;
    } catch (err) {
      showToast((err && err.message) || "투표 제출에 실패했습니다. 잠시 후 다시 시도해 주세요.", true);
    }

    if (voteSaved) {
      if (onQa) {
        try {
          await submitPendingQaDraft();
          openCompletionModal(done, total);
        } catch {
          showToast("투표는 저장되었으나 질문 등록에 실패했습니다. 질문 등록 버튼을 다시 눌러 주세요.", true);
        }
      } else {
        goToStep(QA_INDEX, true);
        showToast(updated ? "투표가 수정되었습니다. 멤버에게 질문도 남겨보세요." : "투표가 제출되었습니다! 멤버에게 질문도 남겨보세요.");
      }
    }

    state.submittingVote = false;
    updateGlobalProgress();
  }

  function initEvents() {
    $("#topHomeLink").href = DATA.homeUrl;
    $("#goHomeAfterSubmit").href = DATA.homeUrl;

    $("#brandHome").addEventListener("click", (e) => {
      if (isVotingClosed()) return;
      e.preventDefault();
      goToStep(0, true);
    });

    $("#prevCatBtn").addEventListener("click", () => moveStep(-1));
    $("#nextCatBtn").addEventListener("click", () => moveStep(1));
    $("#bottomPrevBtn").addEventListener("click", () => moveStep(-1));
    $("#bottomNextBtn").addEventListener("click", () => moveStep(1));

    document.addEventListener("keydown", (e) => {
      if (isVotingClosed()) return;
      if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      if (e.key === "ArrowLeft") moveStep(-1);
      if (e.key === "ArrowRight") moveStep(1);
    });

    $("#qaForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (state.submittingQa) return;
      if (isVotingClosed()) {
        showToast("투표 및 질문 접수가 마감되었습니다.", true);
        return;
      }
      const content = $("#qaContent").value.trim();
      if (!content) return;

      const submitBtn = $("#qaSubmitBtn");
      state.submittingQa = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "등록 중...";
      }

      try {
        await submitPendingQaDraft();
        updateGlobalProgress();
        showToast("질문이 접수되었습니다.");
      } catch (err) {
        showToast((err && err.message) || "질문 등록에 실패했습니다. 잠시 후 다시 시도해 주세요.", true);
      } finally {
        state.submittingQa = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "질문 등록";
        }
      }
    });

    $("#qaToggleAllBtn").addEventListener("click", () => {
      state.qaShowAll = !state.qaShowAll;
      renderQA();
    });

    $("#submitBallotBtn").addEventListener("click", handleSubmitBallot);
    $("#closeSubmitModalBtn").addEventListener("click", () => $("#submitModal").classList.remove("open"));
    $("#submitModal").addEventListener("click", (e) => {
      if (e.target.id === "submitModal") $("#submitModal").classList.remove("open");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("#submitModal").classList.contains("open")) {
        $("#submitModal").classList.remove("open");
      }
    });
  }

  const headerEl = $(".site-header");
  let scrollQueued = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        if (headerEl) headerEl.classList.toggle("is-scrolled", window.scrollY > 14);
      });
    },
    { passive: true }
  );

  function renderClosedCategories() {
    const grid = $("#voteClosedCatGrid");
    if (!grid || !DATA || !Array.isArray(DATA.categories)) return;
    grid.innerHTML = DATA.categories
      .map((cat) => {
        let meta = "";
        let names = [];
        if (cat.type === "open") {
          meta = "시청자 주관식";
        } else if (cat.type === "member") {
          names = (cat.nomineeIds || []).map((id) => getMember(id)?.name).filter(Boolean);
          meta = `후보 ${names.length}인`;
        } else {
          names = (cat.nominees || []).map((n) => n.title).filter(Boolean);
          meta = cat.id === "clip-of-the-year" ? `후보 ${names.length}편` : `후보 ${names.length}작`;
        }
        const body = names.length
          ? `<ul class="closed-cat-nominees">${names.map((n) => `<li title="${esc(n)}">${esc(n)}</li>`).join("")}</ul>`
          : `<p class="closed-cat-tile__desc">${esc(cat.description || "")}</p>`;
        return `
          <article class="closed-cat-tile${cat.isGoty ? " is-goty" : ""}">
            <div class="closed-cat-tile__top">
              <h3 class="closed-cat-tile__title">${esc(cat.homeTitle || cat.title)}</h3>
              <span class="closed-cat-tile__meta num">${esc(meta)}</span>
            </div>
            ${body}
          </article>
        `;
      })
      .join("");
  }

  function applyVotingPhaseUI() {
    const closed = isVotingClosed();
    document.body.classList.toggle("is-voting-closed", closed);
    const brandHome = $("#brandHome");
    if (brandHome && closed) {
      brandHome.href = DATA.homeUrl || "../";
      brandHome.setAttribute("aria-label", "2026 게임발굴단 GOTY 홈으로");
    }
    const closedScreen = $("#voteClosedScreen");
    if (closedScreen) {
      closedScreen.hidden = !closed;
      if (closed) {
        renderClosedCategories();
        const p = getPhase();
        const titleEl = $("#voteClosedTitle");
        const descEl = $("#voteClosedDesc");
        const primaryBtn = $("#voteClosedPrimaryBtn");
        if (titleEl) {
          titleEl.textContent =
            p === "pre-vote"
              ? "시청자 투표 오픈 예정입니다"
              : p === "live"
                ? "투표 마감 · 생방송 진행 중"
                : p === "ended"
                  ? "2026 게임발굴단 GOTY가 종료되었습니다"
                  : "시청자 투표가 마감되었습니다";
        }
        if (descEl && p === "live") {
          descEl.innerHTML = "현재 유튜브 라이브 생방송이 진행 중입니다.<br>실시간 럭키드로우에 응모하고 생방송에서 수상 결과를 확인하세요.";
        } else if (descEl && p === "ended") {
          descEl.innerHTML = "2026 게임발굴단 GOTY 시상식이 모두 마무리되었습니다.<br>유튜브 채널에서 다시보기를 확인하실 수 있습니다.";
        }
        if (primaryBtn && p === "ended") {
          primaryBtn.href = DATA.homeUrl || "../";
          primaryBtn.textContent = "홈으로 돌아가기";
        }
      }
    }
    const banner = $("#voteClosedBanner");
    if (banner) banner.hidden = true;
    ["#qaNickname", "#qaContent", "#qaSubmitBtn"].forEach((sel) => {
      const el = $(sel);
      if (el) el.disabled = closed;
    });
  }

  window.addEventListener("hashchange", () => {
    if (isVotingClosed()) return;
    const idx = resolveStepFromHash(window.location.hash);
    if (idx !== state.stepIndex) goToStep(idx, true);
  });

  initEvents();
  applyVotingPhaseUI();
  if (!isVotingClosed()) {
    renderCurrentStep(0);
  }
})();
