/* 발굴단 GOTY 2026 — 서피스 MC 리모컨 컨트롤러 */
(function (W) {
  'use strict';

  const T = W.LiveRemoteTransport;
  const $ = (id) => document.getElementById(id);

  const ACTS = [
    { id: 'all', label: '전체' },
    { id: 'opening', label: '오프닝' },
    { id: 'recap', label: '리캡' },
    { id: 'awards-1', label: '시상 1부' },
    { id: 'awards-2', label: '시상 2부' },
    { id: 'finale', label: '피날레' },
  ];

  let channel = null;
  let stageState = null;
  let slidesMeta = [];
  let relayOpenCount = 0;
  let stageOnline = false;
  let lastStageSeenAt = 0;
  let activeFilter = 'all';
  let pendingJumpIdx = null;
  let locked = false;
  let mirrorEnabled = true;
  let mirrorLoaded = false;
  let lastNavSentAt = 0;
  let nextConfirmUntil = 0;
  let nextConfirmTimer = 0;
  let videoAnchor = null;
  let wakeLock = null;
  let feedbackTimer = 0;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function fmtSec(sec) {
    const s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    return `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`;
  }

  function showFeedback(text, ms = 2600) {
    const bar = $('feedbackBar');
    if (!bar) return;
    bar.textContent = text;
    bar.hidden = !text;
    clearTimeout(feedbackTimer);
    if (text && ms > 0) {
      feedbackTimer = W.setTimeout(() => { bar.hidden = true; }, ms);
    }
  }

  function readRoom() {
    const params = new URLSearchParams(W.location.search);
    const q = params.get('room');
    if (q) return T.sanitizeRoom(q);
    const m = W.location.hash.match(/(?:^|[#&])room=([a-zA-Z0-9_-]+)/);
    return m ? T.sanitizeRoom(m[1]) : '';
  }

  function stageUrlFor(room) {
    const u = new URL('../', W.location.href);
    u.searchParams.set('obs', '1');
    u.searchParams.set('studio', '1');
    u.searchParams.set('room', room);
    return u.toString();
  }

  function requestWakeLock() {
    if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then((wl) => {
      wakeLock = wl;
      wl.addEventListener('release', () => { wakeLock = null; });
    }).catch(() => {});
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      requestWakeLock();
      if (channel) channel.send('cmd', { action: 'sync' });
    }
  });

  function updateClock() {
    const d = new Date();
    $('clockNow').textContent = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }
  updateClock();
  W.setInterval(updateClock, 1000);

  function syncMirror(idx) {
    if (!mirrorEnabled || !mirrorLoaded || !Number.isInteger(idx)) return;
    const iframe = $('mirrorIframe');
    try {
      iframe.contentWindow?.postMessage({ type: 'mirror-goto', index: idx }, W.location.origin);
    } catch (_) {}
  }

  function updateConnUi() {
    const chip = $('connChip');
    const txt = $('connText');
    const alive = stageOnline && Date.now() - lastStageSeenAt < 120000;

    chip.classList.remove('is-ok', 'is-wait', 'is-err');
    if (alive) {
      chip.classList.add('is-ok');
      txt.textContent = '송출 연결됨';
    } else if (relayOpenCount > 0) {
      chip.classList.add('is-wait');
      txt.textContent = '송출 PC 대기';
    } else {
      chip.classList.add('is-err');
      txt.textContent = '연결 끊김';
    }

    const canControl = !locked && (alive || relayOpenCount > 0);
    const curIdx = stageState ? stageState.index : 0;
    const count = stageState ? stageState.count : slidesMeta.length || 50;

    $('prevBtn').disabled = !canControl || !stageState || curIdx <= 0;
    $('nextBtn').disabled = !canControl || !stageState || curIdx >= count - 1;
    $('replayBtn').disabled = !canControl || !stageState;
    $('sfxBtn').disabled = !canControl || !stageState;
    $('vidPlayBtn').disabled = !canControl;
    $('vidPauseBtn').disabled = !canControl;
    $('vidRestartBtn').disabled = !canControl;
    $('holdActionBtn').disabled = !canControl;
    $('jumpGoBtn').disabled = !canControl || pendingJumpIdx === null;
  }

  function renderFilters() {
    const wrap = $('actFilters');
    wrap.innerHTML = ACTS.map(
      (a) => `<button type="button" class="filter-tab ${activeFilter === a.id ? 'is-active' : ''}" data-filter="${a.id}" role="tab" aria-selected="${activeFilter === a.id}">${a.label}</button>`
    ).join('');
  }

  function kindBadge(kind) {
    if (kind === 'video') return '<span class="jump-kind is-video">영상</span>';
    if (kind === 'roulette') return '<span class="jump-kind is-roulette">추첨</span>';
    if (kind === 'qna') return '<span class="jump-kind is-qna">문답</span>';
    return '';
  }

  function renderJumpList() {
    const list = $('jumpList');
    const curIdx = stageState ? stageState.index : -1;
    const filtered = slidesMeta.filter((m) => activeFilter === 'all' || m.act === activeFilter);
    if (!filtered.length) {
      list.innerHTML = '';
      return;
    }
    list.innerHTML = filtered
      .map((m) => {
        const cls = [
          'jump-item',
          m.index === curIdx ? 'is-current' : '',
          m.index === pendingJumpIdx ? 'is-pending' : '',
        ].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" data-jump="${m.index}">
          <span class="jump-num">${pad2(m.num)}</span>
          <span class="jump-name">${m.label.replace(/[<>&]/g, '')}</span>
          ${kindBadge(m.kind)}
        </button>`;
      })
      .join('');

    const curBtn = list.querySelector('.jump-item.is-current');
    if (curBtn && pendingJumpIdx === null) {
      curBtn.scrollIntoView({ block: 'nearest' });
    }
  }

  function updatePendingJumpUi() {
    const bar = $('jumpConfirmBar');
    if (pendingJumpIdx === null) {
      bar.hidden = true;
      return;
    }
    const meta = slidesMeta[pendingJumpIdx];
    $('jumpTargetText').textContent = meta ? `${pad2(meta.num)} · ${meta.label}` : `${pad2(pendingJumpIdx + 1)}번 슬라이드`;
    bar.hidden = false;
    updateConnUi();
  }

  function renderContextPanels() {
    const st = stageState;
    const vidPanel = $('videoPanel');
    const interPanel = $('interPanel');
    const holdPanel = $('holdPanel');

    if (!st) {
      vidPanel.hidden = true;
      interPanel.hidden = true;
      holdPanel.hidden = true;
      return;
    }

    // Video panel
    if (st.hasVideo && st.video) {
      vidPanel.hidden = false;
      videoAnchor = {
        paused: Boolean(st.video.paused),
        baseTime: Number(st.video.currentTime) || 0,
        duration: Number(st.video.duration) || 0,
        at: Date.now(),
      };
      updateVideoClockTick();
      const errEl = $('vidError');
      if (st.videoError) {
        errEl.textContent = st.videoError === 'NotAllowedError'
          ? '브라우저 자동재생이 차단됨 — 송출 PC 화면을 한 번 클릭한 뒤 다시 재생하세요.'
          : `재생 오류 (${st.videoError})`;
        errEl.hidden = false;
      } else {
        errEl.hidden = true;
      }
    } else {
      vidPanel.hidden = true;
      videoAnchor = null;
    }

    // Recap interactive items (S08 / S11)
    if (Array.isArray(st.interactiveItems) && st.interactiveItems.length) {
      interPanel.hidden = false;
      $('interButtons').innerHTML = st.interactiveItems
        .map(
          (it) => `<button type="button" class="inter-btn ${it.index === st.interactiveActive ? 'is-active' : ''}" data-inter="${it.index}">${it.index + 1}. ${it.label.replace(/[<>&]/g, '')}</button>`
        )
        .join('');
    } else {
      interPanel.hidden = true;
    }

    // Roulette / QnA hold-to-trigger
    if (st.embedKind === 'roulette') {
      holdPanel.hidden = false;
      $('holdActionLabel').textContent = `0.6초 길게 눌러 ROUND ${st.rouletteRound || 1} 추첨`;
    } else if (st.embedKind === 'qna') {
      holdPanel.hidden = false;
      $('holdActionLabel').textContent = '0.6초 길게 눌러 시청자 질문 뽑기';
    } else {
      holdPanel.hidden = true;
    }
  }

  function updateVideoClockTick() {
    if (!videoAnchor) return;
    const elapsed = videoAnchor.paused ? 0 : (Date.now() - videoAnchor.at) / 1000;
    const dur = videoAnchor.duration;
    const cur = dur > 0 ? Math.min(dur, videoAnchor.baseTime + elapsed) : videoAnchor.baseTime + elapsed;
    const rem = dur > 0 ? Math.max(0, dur - cur) : 0;
    $('vidClock').textContent = dur > 0
      ? `${fmtSec(cur)} / ${fmtSec(dur)} (-${fmtSec(rem)})`
      : `${fmtSec(cur)}`;
    $('vidFill').style.width = dur > 0 ? `${Math.min(100, (cur / dur) * 100).toFixed(1)}%` : '0%';
  }
  W.setInterval(updateVideoClockTick, 250);

  function renderStageState() {
    const st = stageState;
    if (!st) return;

    const count = st.count || 50;
    $('slideCounter').textContent = `${pad2(st.index + 1)} / ${pad2(count)}`;
    $('actBadge').textContent = st.actLabel || '';
    $('nowTitle').textContent = `${pad2(st.index + 1)} · ${st.label || '슬라이드'}`;

    const nextMeta = slidesMeta[st.index + 1];
    $('nextTitle').textContent = nextMeta
      ? `${pad2(nextMeta.num)} · ${nextMeta.label}`
      : st.index + 1 < count
        ? `${pad2(st.index + 2)}번 슬라이드`
        : '마지막 슬라이드';

    $('actWarning').hidden = Boolean(st.userActivated);

    const sfxBtn = $('sfxBtn');
    sfxBtn.textContent = st.sfxMuted ? '효과음 OFF' : '효과음 ON';
    sfxBtn.setAttribute('aria-pressed', String(!st.sfxMuted));

    const guideBtn = $('guideToggleBtn');
    if (guideBtn) {
      guideBtn.hidden = !st.studioDock;
      guideBtn.textContent = st.studioGuide ? '가이드 ON' : '배치 가이드';
      guideBtn.setAttribute('aria-pressed', String(Boolean(st.studioGuide)));
    }

    syncMirror(st.index);
    renderContextPanels();
    renderJumpList();
    updateConnUi();
  }

  function sendCmd(action, payload = {}) {
    if (!channel || locked) return false;
    return channel.send('cmd', { action, ...payload });
  }

  function clearNextConfirm() {
    nextConfirmUntil = 0;
    clearTimeout(nextConfirmTimer);
    $('nextBtn').classList.remove('is-confirm');
    $('nextBtnLabel').textContent = '다음';
  }

  function navigateTo(targetIdx, { bypassVideoGuard = false } = {}) {
    if (locked || !stageState) return;
    const now = Date.now();
    if (now - lastNavSentAt < 220) return;
    const count = stageState.count || 50;
    const clamped = Math.max(0, Math.min(count - 1, targetIdx));
    if (clamped === stageState.index) return;

    if (!bypassVideoGuard && stageState.hasVideo && stageState.video && !stageState.video.paused) {
      if (Date.now() > nextConfirmUntil) {
        nextConfirmUntil = Date.now() + 2600;
        $('nextBtn').classList.add('is-confirm');
        $('nextBtnLabel').textContent = '영상 재생 중 · 한 번 더 누르면 이동';
        clearTimeout(nextConfirmTimer);
        nextConfirmTimer = W.setTimeout(clearNextConfirm, 2600);
        return;
      }
    }

    clearNextConfirm();
    lastNavSentAt = now;
    pendingJumpIdx = null;
    updatePendingJumpUi();
    sendCmd('goto', { index: clamped });
  }

  function startConsole(roomCode) {
    const clean = T.sanitizeRoom(roomCode);
    if (!clean) return;

    const u = new URL(W.location.href);
    if (u.searchParams.get('room') !== clean) {
      u.searchParams.set('room', clean);
      W.history.replaceState(null, '', u.toString());
    }

    $('setupScreen').hidden = true;
    $('consoleApp').hidden = false;
    renderFilters();
    requestWakeLock();

    const iframe = $('mirrorIframe');
    iframe.addEventListener('load', () => {
      mirrorLoaded = true;
      if (stageState) syncMirror(stageState.index);
    }, { once: true });
    iframe.src = '../?obs=1&mirror=1';

    channel = T.createChannel(clean, {
      role: 'remote',
      onStatus(st) {
        relayOpenCount = st.openCount;
        updateConnUi();
        if (st.openCount > 0) {
          channel.send('cmd', { action: 'hello' });
        }
      },
      onMessage(msg) {
        if (msg.type === 'state') {
          stageOnline = true;
          lastStageSeenAt = Date.now();
          const p = msg.payload || {};
          if (Array.isArray(p.slidesMeta) && p.slidesMeta.length) {
            slidesMeta = p.slidesMeta;
          }
          stageState = p;
          renderStageState();
        } else if (msg.type === 'ack') {
          const p = msg.payload || {};
          if (p.reason === 'roulette-spinning') {
            showFeedback('룰렛 추첨 회전 중에는 슬라이드를 넘길 수 없습니다.');
          }
        }
      },
    });

    W.setTimeout(() => {
      if (channel) channel.send('cmd', { action: 'hello' });
    }, 350);
    updateConnUi();
  }

  /* Hold-to-Trigger (600ms) for Roulette / QnA */
  let holdRaf = 0;
  let holdStart = 0;
  let holdActive = false;

  function cancelHold() {
    holdActive = false;
    cancelAnimationFrame(holdRaf);
    const fill = $('holdActionBtn')?.querySelector('.hold-fill');
    if (fill) fill.style.width = '0%';
  }

  function triggerHoldAction() {
    cancelHold();
    if (!stageState || locked) return;
    if (stageState.embedKind === 'roulette') {
      sendCmd('rouletteSpin', { round: stageState.rouletteRound || 1 });
      showFeedback(`ROUND ${stageState.rouletteRound || 1} 추첨 신호 전송됨`, 1800);
    } else if (stageState.embedKind === 'qna') {
      sendCmd('qnaDraw');
      showFeedback('질문 뽑기 신호 전송됨', 1800);
    }
  }

  function startHold(e) {
    if (locked || $('holdActionBtn').disabled) return;
    e.preventDefault();
    holdActive = true;
    holdStart = performance.now();
    const fill = $('holdActionBtn').querySelector('.hold-fill');
    function tick(now) {
      if (!holdActive) return;
      const pct = Math.min(100, ((now - holdStart) / 600) * 100);
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      if (pct >= 100) {
        triggerHoldAction();
        return;
      }
      holdRaf = requestAnimationFrame(tick);
    }
    holdRaf = requestAnimationFrame(tick);
  }

  /* UI Events */
  $('roomForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = T.sanitizeRoom($('roomInput').value);
    if (!code) {
      $('roomInput').focus();
      return;
    }
    startConsole(code);
  });

  $('createRoomBtn').addEventListener('click', () => {
    startConsole(T.generateRoomCode());
  });

  $('copyStageBtn').addEventListener('click', async () => {
    if (!channel) return;
    const url = stageUrlFor(channel.room);
    try {
      await navigator.clipboard.writeText(url);
      showFeedback('송출 PC용 OBS URL을 복사했습니다.', 2200);
    } catch (_) {
      W.prompt('아래 링크를 송출 PC OBS / 크롬에 열어주세요.', url);
    }
  });

  $('mirrorToggleBtn').addEventListener('click', () => {
    mirrorEnabled = !mirrorEnabled;
    $('mirrorToggleBtn').textContent = mirrorEnabled ? '미러 ON' : '미러 OFF';
    $('mirrorToggleBtn').setAttribute('aria-pressed', String(mirrorEnabled));
    $('mirrorOffBadge').hidden = mirrorEnabled;
    if (mirrorEnabled && stageState) syncMirror(stageState.index);
  });

  $('sfxBtn').addEventListener('click', () => {
    if (!stageState) return;
    sendCmd('sfx', { muted: !stageState.sfxMuted });
  });

  $('guideToggleBtn')?.addEventListener('click', () => {
    if (!stageState || !stageState.studioDock) return;
    sendCmd('studioGuide', { enabled: !stageState.studioGuide });
  });

  $('lockBtn').addEventListener('click', () => {
    locked = !locked;
    const btn = $('lockBtn');
    btn.textContent = locked ? '잠금 ON' : '잠금 OFF';
    btn.setAttribute('aria-pressed', String(locked));
    btn.classList.toggle('is-locked', locked);
    clearNextConfirm();
    updateConnUi();
  });

  $('prevBtn').addEventListener('click', () => {
    if (stageState) navigateTo(stageState.index - 1, { bypassVideoGuard: true });
  });

  $('nextBtn').addEventListener('click', () => {
    if (stageState) navigateTo(stageState.index + 1);
  });

  $('replayBtn').addEventListener('click', () => {
    sendCmd('replay');
  });

  $('vidPlayBtn').addEventListener('click', () => sendCmd('video', { op: 'play' }));
  $('vidPauseBtn').addEventListener('click', () => sendCmd('video', { op: 'pause' }));
  $('vidRestartBtn').addEventListener('click', () => sendCmd('video', { op: 'restart' }));

  $('interButtons').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-inter]');
    if (!btn || locked) return;
    const itemIndex = Number(btn.dataset.inter);
    sendCmd('recapSelect', { itemIndex });
    try {
      $('mirrorIframe').contentWindow?.postMessage({ type: 'mirror-recap-select', itemIndex }, W.location.origin);
    } catch (_) {}
  });

  const holdBtn = $('holdActionBtn');
  holdBtn.addEventListener('pointerdown', startHold);
  holdBtn.addEventListener('pointerup', cancelHold);
  holdBtn.addEventListener('pointerleave', cancelHold);
  holdBtn.addEventListener('pointercancel', cancelHold);

  $('actFilters').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-filter]');
    if (!tab) return;
    activeFilter = tab.dataset.filter || 'all';
    renderFilters();
    renderJumpList();
  });

  $('jumpList').addEventListener('click', (e) => {
    const item = e.target.closest('[data-jump]');
    if (!item || locked) return;
    const idx = Number(item.dataset.jump);
    if (stageState && idx === stageState.index) {
      pendingJumpIdx = null;
      updatePendingJumpUi();
      renderJumpList();
      return;
    }
    if (pendingJumpIdx === idx) {
      navigateTo(idx, { bypassVideoGuard: true });
      return;
    }
    pendingJumpIdx = idx;
    updatePendingJumpUi();
    renderJumpList();
  });

  $('jumpGoBtn').addEventListener('click', () => {
    if (pendingJumpIdx !== null) navigateTo(pendingJumpIdx, { bypassVideoGuard: true });
  });

  $('jumpCancelBtn').addEventListener('click', () => {
    pendingJumpIdx = null;
    updatePendingJumpUi();
    renderJumpList();
  });

  /* Keyboard Shortcuts (Surface Keyboard / Clicker) */
  W.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      $('lockBtn').click();
      return;
    }
    if (locked || !stageState) return;

    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      navigateTo(stageState.index + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      navigateTo(stageState.index - 1, { bypassVideoGuard: true });
    } else if ((e.key === ' ' || e.key.toLowerCase() === 'k') && stageState.hasVideo && stageState.video) {
      e.preventDefault();
      sendCmd('video', { op: stageState.video.paused ? 'play' : 'pause' });
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      sendCmd('replay');
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      sendCmd('sfx', { muted: !stageState.sfxMuted });
    } else if (e.key === 'Escape' && pendingJumpIdx !== null) {
      pendingJumpIdx = null;
      updatePendingJumpUi();
      renderJumpList();
    }
  });

  /* Boot */
  const initialRoom = readRoom();
  if (initialRoom) {
    startConsole(initialRoom);
  } else {
    $('setupScreen').hidden = false;
  }
})(window);
