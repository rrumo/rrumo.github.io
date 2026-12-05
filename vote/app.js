(function () {
  const DATA = window.GOTY_DATA;
  const STORAGE_VOTES = "balguldan_goty_2026_demo_votes_v2";
  const STORAGE_QA = "balguldan_goty_2026_demo_qa_v2";

  const state = {
    view: "vote", // 'vote' | 'qa'
    catIndex: 0,
    votes: loadJSON(STORAGE_VOTES, {}),
    questions: loadJSON(STORAGE_QA, []),
    qaTargetId: DATA.qaTargets[0].id,
    qaShowAll: false
  };

  let trophyCleanup = null;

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
    } catch {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function getMember(id) {
    return DATA.members.find((m) => m.id === id);
  }

  function getQaTarget(id) {
    return DATA.qaTargets.find((t) => t.id === id);
  }

  function isCategoryVoted(cat) {
    const v = state.votes[cat.id];
    if (!v) return false;
    if (cat.type === "open") return Boolean(v.title && v.title.trim().length > 0);
    return Boolean(v.id);
  }

  function countVoted() {
    return DATA.categories.filter(isCategoryVoted).length;
  }

  function getPickLabel(cat) {
    const v = state.votes[cat.id];
    if (!isCategoryVoted(cat)) return "";
    if (cat.type === "open") return v.title.trim();
    if (cat.type === "member") {
      const m = getMember(v.id);
      return m ? m.name : "";
    }
    const nom = cat.nominees.find((n) => n.id === v.id);
    return nom ? nom.title : "";
  }

  function updateGlobalProgress() {
    const total = DATA.categories.length;
    const done = countVoted();
    const pct = Math.round((done / total) * 100);

    $("#voteProgressBadge").textContent = `${done}/${total}`;
    $("#qaCountBadge").textContent = String(state.questions.length);
    $("#topProgressFill").style.width = `${pct}%`;
    $("#bottomProgressText").textContent = `${done}/${total} 부문 완료`;

    const showArrows = state.view === "vote";
    $("#bottomPrevBtn").style.display = showArrows ? "inline-flex" : "none";
    $("#bottomNextBtn").style.display = showArrows ? "inline-flex" : "none";
  }

  function switchView(view) {
    if (trophyCleanup) {
      trophyCleanup();
      trophyCleanup = null;
    }
    state.view = view;
    document.querySelectorAll(".mode-tab").forEach((btn) => {
      const active = btn.dataset.view === view;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".view-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `view-${view}`);
    });

    if (view === "vote") renderBallot();
    if (view === "qa") renderQA();
    updateGlobalProgress();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- VIEW 1: BALLOT ---------------- */
  function renderStepper() {
    const container = $("#catDots");
    container.innerHTML = DATA.categories
      .map((cat, idx) => {
        const voted = isCategoryVoted(cat);
        const current = idx === state.catIndex;
        return `<button type="button" class="cat-dot ${voted ? "voted" : ""} ${current ? "current" : ""}" data-idx="${idx}" title="${esc(cat.title)}">${cat.indexLabel}</button>`;
      })
      .join("");

    container.querySelectorAll(".cat-dot").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.catIndex = Number(btn.dataset.idx);
        renderBallot();
      });
    });
  }

  function renderBallot() {
    if (trophyCleanup) {
      trophyCleanup();
      trophyCleanup = null;
    }
    renderStepper();

    const cat = DATA.categories[state.catIndex];
    const voted = isCategoryVoted(cat);
    const pickLabel = getPickLabel(cat);
    const curator = cat.curatorId ? getMember(cat.curatorId) : null;

    let bodyHTML = "";

    if (cat.type === "choice") {
      const selectedId = state.votes[cat.id]?.id;
      bodyHTML = `
        <div class="nominee-grid">
          ${cat.nominees
            .map((nom) => {
              const sel = selectedId === nom.id;
              return `
                <article class="nominee-card ${sel ? "selected" : ""}" data-nom-id="${esc(nom.id)}">
                  <div class="poster-media">
                    <span class="voted-seal">✓ 투표 완료</span>
                    <img src="${esc(nom.image)}" alt="${esc(nom.title)}" loading="lazy">
                  </div>
                  <div class="nominee-meta">
                    <h3>${esc(nom.title)}</h3>
                    <p>${esc(nom.studio)}</p>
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
              <img src="assets/balguldan-logo.webp" alt="게임발굴단" style="width:140px;">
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
        <div class="member-grid">
          ${nominees
            .map((m) => {
              const sel = selectedId === m.id;
              return `
                <article class="member-card ${sel ? "selected" : ""}" data-member-id="${esc(m.id)}">
                  <div class="member-stage" style="--m-accent:${m.accent};">
                    <span class="voted-seal">✓ 투표 완료</span>
                    <img src="${esc(m.avatar)}" alt="${esc(m.name)}">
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
          ${
            curator
              ? `<span class="curator-chip"><img src="${esc(curator.avatar)}" alt="${esc(curator.name)}">${esc(curator.name)} 선정</span>`
              : ""
          }
          <h1 class="cat-title ${cat.highlightTitle ? "gold-text" : ""}">${esc(cat.title)}</h1>
          <p class="cat-desc">${esc(cat.description)}</p>
        </div>
        <span class="status-pill ${voted ? "done" : ""}" id="catStatusPill">
          ${voted ? `✓ ${esc(pickLabel)}` : "미선택"}
        </span>
      </div>
      ${bodyHTML}
    `;

    bindBallotEvents(cat);
    if (cat.type === "open") {
      trophyCleanup = mountGoldTrophy($("#trophyStage"));
    }
    updateGlobalProgress();
  }

  function bindBallotEvents(cat) {
    if (cat.type === "choice") {
      document.querySelectorAll(".nominee-card").forEach((card) => {
        card.addEventListener("click", () => {
          const nomId = card.dataset.nomId;
          const nom = cat.nominees.find((n) => n.id === nomId);
          state.votes[cat.id] = { id: nomId };
          saveState();
          renderBallot();
          showToast(`'${nom.title}'에 투표했습니다.`);
        });
      });
    } else if (cat.type === "member") {
      document.querySelectorAll(".member-card").forEach((card) => {
        card.addEventListener("click", () => {
          const mId = card.dataset.memberId;
          const m = getMember(mId);
          state.votes[cat.id] = { id: mId };
          saveState();
          renderBallot();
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
        saveState();
        renderStepper();
        updateGlobalProgress();
      };

      titleInput.addEventListener("input", syncOpenVote);
      reasonInput.addEventListener("input", syncOpenVote);
    }
  }

  /* ---------------- 3D GOLD G TROPHY (from balguldan-goty) ---------------- */
  function mountGoldTrophy(stage) {
    if (!stage || !window.THREE) {
      if (stage) stage.classList.add("nogl");
      return null;
    }

    const G = {
      outer: [
        [0.4712, 1.9458], [0.2475, 2.0], [0.0305, 2.0], [-0.0915, 1.9797], [-0.2136, 1.939],
        [-0.322, 1.878], [-0.4576, 1.7559], [-0.5051, 1.6746], [-0.5458, 1.5322], [-0.5797, 1.3356],
        [-0.6746, 0.5424], [-0.6746, 0.3593], [-0.6475, 0.2644], [-0.6068, 0.1898], [-0.5254, 0.1085],
        [-0.4237, 0.0475], [-0.2881, 0.0068], [-0.1119, 0.0068], [0.0441, 0.061], [0.139, 0.1356],
        [0.1864, 0.1356], [0.2068, 0.0678], [0.2407, 0.0475], [0.5322, 0.0475], [0.5661, 0.0678],
        [0.6407, 0.7119], [0.6678, 0.7186], [0.6678, 0.8814], [0.6, 0.8814], [0.5593, 0.8271],
        [0.5186, 0.8271], [0.4847, 0.8475], [0.478, 0.8949], [0.5458, 0.9627], [0.5322, 1.0034],
        [0.4712, 1.0102], [0.4305, 1.0373], [0.1051, 1.0034], [0.0983, 1.0508], [0.0644, 1.0712],
        [0.0305, 1.0508], [0.0102, 0.8068], [0.0441, 0.7864], [0.1051, 0.7797], [0.1051, 0.6915],
        [0.0712, 0.4542], [0.0508, 0.3864], [-0.0034, 0.3322], [-0.078, 0.3254], [-0.1254, 0.3797],
        [-0.1254, 0.5085], [0.0102, 1.5729], [0.0373, 1.6475], [0.0712, 1.6746], [0.1322, 1.6814],
        [0.1864, 1.6407], [0.1864, 1.5051], [0.1593, 1.2814], [0.1729, 1.2678], [0.4305, 1.261],
        [0.4712, 1.2949], [0.5119, 1.2949], [0.5661, 1.261], [0.6678, 1.261], [0.6678, 1.8237],
        [0.6475, 1.8237], [0.5864, 1.878]
      ],
      w: 1.3492
    };

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      stage.classList.add("nogl");
      return null;
    }

    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    stage.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x0a0806, side: THREE.BackSide })));
    [
      [0xffd9a0, 7, 9, 4, [-7, 5, 6]],
      [0xfff1d8, 3, 14, 1.4, [0, 10, 0]],
      [0xa8c8ff, 2.2, 3, 10, [9, 1, -4]],
      [0xffb060, 2.5, 8, 1.2, [5, -3, 7]]
    ].forEach(([c, k, w, h, p]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      env.add(m);
    });
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env, 0.03).texture;
    pmrem.dispose();

    const gold = new THREE.MeshPhysicalMaterial({ color: 0xe2a948, metalness: 1, roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.12 });
    const goldSoft = new THREE.MeshPhysicalMaterial({ color: 0xd9a93c, metalness: 1, roughness: 0.38 });
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x030202, metalness: 0, roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.1, envMapIntensity: 0.12 });
    const sparkMat = new THREE.MeshPhysicalMaterial({ color: 0xfff0c8, metalness: 1, roughness: 0.1, emissive: 0x8a5a14, emissiveIntensity: 0.5 });

    const rounded = (w, h, r) => {
      const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };
    const block = (w, d, h, r, mat) => {
      const g = new THREE.ExtrudeGeometry(rounded(w, d, r), { depth: h, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 6 });
      g.rotateX(-Math.PI / 2);
      return new THREE.Mesh(g, mat);
    };

    const trophy = new THREE.Group();
    trophy.add(block(2.0, 1.3, 0.52, 0.1, lacquer));
    const trim = block(2.06, 1.36, 0.045, 0.12, goldSoft); trim.position.y = 0.52; trophy.add(trim);
    const step = block(1.45, 0.92, 0.24, 0.08, lacquer); step.position.y = 0.6; trophy.add(step);
    const trim2 = block(1.5, 0.97, 0.035, 0.09, goldSoft); trim2.position.y = 0.84; trophy.add(trim2);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 36), gold); neck.position.y = 1.02; trophy.add(neck);

    const gShape = new THREE.Shape(G.outer.map(([x, y]) => new THREE.Vector2(x, y)));
    const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 5, curveSegments: 4 });
    gGeo.translate(0, 0, -0.18);
    const gMesh = new THREE.Mesh(gGeo, gold); gMesh.position.y = 1.14; trophy.add(gMesh);

    const star = new THREE.Shape();
    for (let n = 0; n < 8; n++) {
      const a = (n * Math.PI) / 4, r = n % 2 ? 0.055 : 0.24;
      star[n ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
    }
    const sparkMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 }), sparkMat);
    sparkMesh.position.set(G.w * 0.42, 1.14 + 1.15, 0.3);
    trophy.add(sparkMesh);
    scene.add(trophy);

    const key = new THREE.SpotLight(0xffe2b0, 30, 20, 0.5, 0.6);
    key.position.set(-1.5, 7, 4);
    key.target.position.set(0, 1.5, 0);
    scene.add(key, key.target);
    scene.add(new THREE.HemisphereLight(0x3a2a18, 0x000000, 0.6));

    const fit = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const need = Math.max(3.8 / 2 / t, 2.5 / 2 / (t * camera.aspect));
      camera.position.set(0, 2.15, need * 1.1);
      camera.lookAt(0, 1.58, 0);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    fit();

    let angle = -0.45, vel = 0.5, dragging = false, lastX = 0, alive = true, rafId = 0, last = performance.now();
    const onDown = (e) => { dragging = true; lastX = e.clientX; stage.setPointerCapture(e.pointerId); };
    const onMove = (e) => { if (!dragging) return; const dx = (e.clientX - lastX) * 0.01; angle += dx; vel = dx * 28; lastX = e.clientX; };
    const onUp = () => { dragging = false; };
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    function tick(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragging) {
        vel += (0.5 - vel) * Math.min(1, dt * 1.5);
        angle += vel * dt;
      }
      trophy.rotation.y = angle;
      trophy.position.y = Math.sin(now / 1400) * 0.04;
      sparkMesh.rotation.z = now / 900;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
    };
  }

  /* ---------------- VIEW 2: MEMBER Q&A ---------------- */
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
            <span class="qa-count">${cnt}</span>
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
    $("#qaTotalStatus").textContent = `작성한 질문 ${state.questions.length}건`;
    $("#qaProfileBanner").innerHTML = `
      <img src="${esc(target.avatar)}" alt="${esc(target.name)}" class="${target.isLogo ? "logo-av" : ""}">
      <h2 style="margin:0; font:400 1.65rem/1.2 var(--ks);">${esc(target.name)}에게 질문하기</h2>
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
      listEl.innerHTML = `<p style="margin:14px 0 0; font-size:0.9rem; color:var(--smoke);">아직 등록된 질문이 없습니다.</p>`;
    } else {
      listEl.innerHTML = filtered
        .map((q) => {
          const tgt = getQaTarget(q.targetId);
          return `
            <div class="qa-item">
              <div class="qa-item-head">
                <span>To. <strong>${esc(tgt ? tgt.name : q.targetId)}</strong> · ${esc(q.nickname || "익명")}</span>
                <button type="button" class="del-btn" data-qid="${esc(q.id)}">삭제</button>
              </div>
              <p class="qa-item-body">${esc(q.content)}</p>
            </div>
          `;
        })
        .join("");

      listEl.querySelectorAll(".del-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.questions = state.questions.filter((q) => q.id !== btn.dataset.qid);
          saveState();
          renderQA();
          updateGlobalProgress();
          showToast("질문을 삭제했습니다.");
        });
      });
    }
  }

  /* ---------------- GLOBAL EVENTS ---------------- */
  function moveCategory(delta) {
    state.catIndex = (state.catIndex + delta + DATA.categories.length) % DATA.categories.length;
    renderBallot();
  }

  function handleSubmitBallot() {
    const done = countVoted();
    const total = DATA.categories.length;
    if (done === 0 && state.questions.length === 0) {
      showToast("최소 1개 부문 이상 투표하거나 질문을 남겨주세요.");
      return;
    }
    $("#submitModalDesc").textContent =
      `총 ${done}/${total}개 부문 투표와 질문 ${state.questions.length}건이 제출되었습니다. 12월 26일 라이브 방송에서 결과를 확인해 주세요.`;
    $("#submitModal").classList.add("open");
  }

  function initEvents() {
    $("#topHomeLink").href = DATA.homeUrl;
    $("#goHomeAfterSubmit").href = DATA.homeUrl;

    document.querySelectorAll(".mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    $("#brandHome").addEventListener("click", (e) => {
      e.preventDefault();
      switchView("vote");
    });

    $("#prevCatBtn").addEventListener("click", () => moveCategory(-1));
    $("#nextCatBtn").addEventListener("click", () => moveCategory(1));
    $("#bottomPrevBtn").addEventListener("click", () => moveCategory(-1));
    $("#bottomNextBtn").addEventListener("click", () => moveCategory(1));

    document.addEventListener("keydown", (e) => {
      if (state.view !== "vote") return;
      if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      if (e.key === "ArrowLeft") moveCategory(-1);
      if (e.key === "ArrowRight") moveCategory(1);
    });

    $("#qaForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const content = $("#qaContent").value.trim();
      if (!content) return;
      state.questions.unshift({
        id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
        targetId: state.qaTargetId,
        nickname: $("#qaNickname").value.trim() || "익명",
        content
      });
      $("#qaContent").value = "";
      saveState();
      renderQA();
      updateGlobalProgress();
      showToast("질문이 등록되었습니다.");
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
  }

  initEvents();
  renderBallot();
  updateGlobalProgress();
})();
