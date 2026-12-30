/* 발굴단 GOTY 2026 — 통합 본방송 슬라이드 렌더러 (오프닝 · 리캡 15장 · 6부문×4단계 · 4회 추첨 · Q&A · 클로징)
   Editorial Broadcast Architecture · Asymmetric Podiums · Unobstructed Media · Distinct GOTY Finale */
(function (W) {
  'use strict';

  const ACTS = [
    { id: 'opening', label: '오프닝', time: '20:00' },
    { id: 'recap', label: '리캡', time: '20:10' },
    { id: 'awards-1', label: '시상 1부', time: '20:45' },
    { id: 'awards-2', label: '시상 2부', time: '21:25' },
    { id: 'finale', label: '피날레', time: '22:10' },
  ];

  const DEFAULT_UNDECIDED_PRIZES = new Set();

  // v8 medley running order. Fixed ballots have stable vote/data.js IDs;
  // the open ballot instead uses game names. Never derive stage order from votes.
  const MEDLEY_ORDER = {
    'replay-of-the-year': ['r2', 'r4', 'r1', 'r3', 'r5'],
    'wizlo-like': ['w4', 'w3', 'w5', 'w6', 'w2', 'w1'],
    'members-choice': ['m2', 'm3', 'm5', 'm4', 'm1'],
    'goty-open': ['젤다의 전설: 시간의 오카리나', '바이오하자드 레퀴엠', 'GTA 6', '붉은사막', '하늘의 궤적 the 2nd', '파이널 판타지 레조넌스'],
  };

  function tensionLineup(category, nominees, members, openBallot) {
    if (category.type === 'member') {
      return members.map((m) => ({ label: m.name, image: '../' + m.avatar }));
    }
    const items = category.isGoty
      ? openBallot.map(({ label, image }) => ({ label: label === '하늘의 궤적 2nd' ? '하늘의 궤적 the 2nd' : label, image }))
      : nominees.map((n) => ({ ...n, label: n.title }));
    const order = MEDLEY_ORDER[category.id];
    if (!order) return items;
    const position = new Map(order.map((key, i) => [key, i]));
    const index = (item) => position.get(item.id || item.label) ?? order.length;
    return items.sort((a, b) => index(a) - index(b) || a.label.localeCompare(b.label, 'ko'));
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function keepShortTokens(s) {
    // Prevent orphan single digits/tokens such as "TOP\n7" or "GTA\n6"
    return esc(s)
      .replace(/TOP\s+(\d+)/gi, 'TOP&nbsp;$1')
      .replace(/GTA\s+(\d+)/gi, 'GTA&nbsp;$1')
      .replace(/(\S)\s+(\d+)(?=$|\s)/g, '$1&nbsp;$2');
  }

  function fmt(n) {
    return Number(n).toLocaleString('ko-KR');
  }

  function iconSvg(kind) {
    if (kind === 'trophy') {
      return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v5a6 6 0 0 1-12 0V4Z"/><path d="M6 6H3v2a3 3 0 0 0 3 3"/><path d="M18 6h3v2a3 3 0 0 1-3 3"/><path d="M12 15v5"/><path d="M8 20h8"/></svg>`;
    }
    if (kind === 'ticket') {
      return `<svg class="ls-ticket-ico" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v4a4 4 0 0 0 0 8v4a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-4a4 4 0 0 0 0-8v-4Z"/><path d="M18 13v22" stroke-dasharray="3 4"/><path d="M26 21h9M26 27h6"/></svg>`;
    }
    return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.5 2.5"/></svg>`;
  }

  function renderHeader(K, title, sub = '', statBig = '', statMeta = '') {
    const hasRight = Boolean(statBig || statMeta);
    return `
      <header class="slide-head ${!sub ? 'slide-head--compact' : ''}">
        <div>
          <h2 class="slide-title">${K.kineticWords(title, 40, 30)}</h2>
          ${sub ? `<p class="slide-sub k-pop" style="--d:130ms">${esc(sub)}</p>` : ''}
        </div>
        ${
          hasRight
            ? `<div class="slide-head__stat k-slide-r" style="--d:150ms">
                 ${statBig ? `<div class="slide-head__big">${esc(statBig)}</div>` : ''}
                 ${statMeta ? `<div class="slide-head__meta">${esc(statMeta)}</div>` : ''}
               </div>`
            : ''
        }
      </header>`;
  }

  function renderEditorialRundown() {
    const rows = [
      { n: '1', name: '오프닝 · 럭키드로우 안내', tone: 'base' },
      { n: '2', name: '2026 게임발굴단 리캡', tone: 'base' },
      { n: '3', name: '럭키드로우 1차', tone: 'draw' },
      { n: '4', name: '시상식 전반 3부문 (영상 · 리플레이 · 멤버)', tone: 'base' },
      { n: '5', name: '시상식 후반 3부문 & 2026 고티', tone: 'climax' },
      { n: '6', name: '럭키드로우 2차', tone: 'draw' },
      { n: '7', name: '시청자 문답 · 럭키드로우 3차 · 피날레', tone: 'base' },
    ];
    return `
      <div class="ls-rundown-grid">
        <div class="ls-timeline" role="list" aria-label="방송 진행 식순">
          ${rows
            .map(
              (r, idx) => `
            <div class="ls-tl-row ls-tl-row--${r.tone} k-slide-r" role="listitem" style="--d:${100 + idx * 42}ms">
              <span class="ls-tl-row__time">${esc(r.n)}</span>
              <strong class="ls-tl-row__name">${esc(r.name)}</strong>
            </div>`
            )
            .join('')}
        </div>
        <aside class="ls-rundown-aside k-pop" style="--d:240ms">
          <div class="ls-part-block">
            <span class="ls-part-block__num">1부</span>
            <h3>연말 결산 리캡</h3>
            <p>360일 채널 기록과 분기별 사건, 함께한 12인 조명</p>
          </div>
          <div class="ls-part-block ls-part-block--peak">
            <span class="ls-part-block__num">2부 · 메인</span>
            <h3>6개 부문 시상 &amp; GOTY</h3>
            <p>302명 시청자 투표로 선정한 2026 최고의 작품 발표</p>
          </div>
          <div class="ls-part-block">
            <span class="ls-part-block__num">3부</span>
            <h3>Q&amp;A &amp; 럭키드로우</h3>
            <p>시청자 질문 토크와 4라운드 총 15명 경품 추첨</p>
          </div>
        </aside>
      </div>`;
  }

  function buildFullShow(deckEl, { useDemo = false } = {}) {
    const EV = W.BALGULDAN_EVENT;
    const GD = W.GOTY_DATA;
    const K = W.RecapKinetic;
    const RB = W.LiveRecapBridge;
    const slots = W.resolveGotyLiveSlots(useDemo);

    const members = (EV && EV.members) || [];
    const categories = (GD && GD.categories) || (EV && EV.categories) || [];

    const html = [];

    /* ==================== ACT 1: 오프닝 & 진행 안내 (S01 ~ S03) ==================== */

    /* S01: 오프닝 — 무테두리 부유 트로피 + 대형 로고 록업 */
    html.push(`
      <section class="slide slide--obsidian" data-act="opening" data-time="20:00" data-surface="obsidian" data-cut="iris-frame" data-ribbon="2026 BALGULDAN GOTY" aria-label="오프닝">
        <div class="s01-grid">
          <div id="coverTrophyStage" class="s01-trophy-stage k-pop" style="--d:60ms">
            <div class="s01-trophy-backdrop" aria-hidden="true"></div>
            <div class="s01-trophy-pedestal" aria-hidden="true"></div>
            <img class="s01-trophy-img" src="../recap/assets/trophy/tt_00.webp" alt="발굴단 GOTY 골드 트로피" decoding="async" fetchpriority="high" />
          </div>
          <div class="s01-lockup">
            <img class="s01-logo k-pop" style="--d:70ms" src="../recap/assets/brand/logo.webp" alt="게임발굴단" decoding="async" fetchpriority="high" />
            <div class="s01-year k-slam" style="--d:115ms">2026</div>
            <h1 class="s01-main-title">${K.kineticWords('게임발굴단 GOTY', 170, 46)}</h1>
            <div class="s01-rule k-rule-draw" style="--d:260ms"></div>
            <div class="s01-meta-strip k-pop" style="--d:320ms">
              <div>2026. 12. 30 (수) <span>· 20:00 – 22:30 생방송</span></div>
            </div>
          </div>
        </div>
      </section>`);

    /* S02: 식순 (단일 시각 헤어라인 타임라인 + 3부 구성 안내, GOTY 클라이맥스 강조) */
    html.push(`
      <section class="slide slide--obsidian" data-act="opening" data-time="20:03" data-surface="obsidian" data-cut="split-shear" data-ribbon="RUNDOWN 20:00 - 22:30" aria-label="식순">
        ${renderHeader(K, '방송 식순', '총 2시간 30분 생방송 진행 일정', '20:00 – 22:30')}
        ${renderEditorialRundown()}
      </section>`);

    /* S03: 럭키드로우 응모 안내 (4라운드 5·5·4·1 총 15명) */
    const gw = slots.giveaway;
    const hasFormUrl = Boolean(gw.formShortUrl && gw.formShortUrl.trim());
    const hasQrImg = Boolean(gw.qrImageSrc && gw.qrImageSrc.trim());
    const r1 = (gw.rounds && gw.rounds[1]) || { time: '20:46', slots: 5 };
    const r2 = (gw.rounds && gw.rounds[2]) || { time: '22:05', slots: 5 };
    const r3 = (gw.rounds && gw.rounds[3]) || { time: '22:18', slots: 4 };
    const r4 = (gw.rounds && gw.rounds[4]) || { time: '22:30', slots: 1 };
    const totalLuckySlots = (r1.slots || 5) + (r2.slots || 5) + (r3.slots || 4) + (r4.slots || 1);

    html.push(`
      <section class="slide slide--gold" data-act="opening" data-time="20:06" data-slot="${hasFormUrl && hasQrImg ? 'ready' : 'tbd'}" data-surface="gold" data-cut="slash-gold" data-ribbon="LUCKY DRAW" aria-label="럭키드로우 응모 안내">
        ${renderHeader(K, '럭키드로우 응모 안내', '실시간 방송 시청자 대상 4라운드 경품 추첨')}
        <div class="ls-giveaway-layout">
          <div class="ls-giveaway-grid">
            <div class="ls-entry-panel k-pop" style="--d:120ms">
              ${
                hasQrImg
                  ? `<div class="ls-qr-real"><img src="${esc(gw.qrImageSrc)}" alt="럭키드로우 응모 QR 코드" /></div>`
                  : `<div class="ls-entry-visual">${iconSvg('ticket')}<span>LIVE ENTRY</span></div>`
              }
              <div class="ls-entry-copy">
                <span class="ls-entry-copy__label">${hasFormUrl ? '응모 링크' : '참여 방법'}</span>
                <strong class="ls-entry-copy__main">${hasFormUrl ? esc(gw.formShortUrl) : '유튜브 채팅 고정 댓글 · 설명란 링크'}</strong>
                <p class="ls-entry-copy__sub">유튜브 닉네임과 이메일 입력 · 중복 당첨 제외</p>
              </div>
            </div>

            <div class="ls-rounds-editorial k-slide-r" style="--d:165ms">
              <div class="ls-rounds-hero">
                <span class="ls-rounds-hero__label">총 당첨 인원</span>
                <div class="ls-rounds-hero__num">${totalLuckySlots}<small>명 추첨</small></div>
              </div>
              <div class="ls-rounds-list">
                <div class="ls-round-row">
                  <span class="ls-round-row__code">ROUND 1</span>
                  <span class="ls-round-row__time">${esc(r1.time)} · 스팀키 2종 · 총 5개</span>
                  <strong class="ls-round-row__count">${r1.slots}명</strong>
                </div>
                <div class="ls-round-row">
                  <span class="ls-round-row__code">ROUND 2</span>
                  <span class="ls-round-row__time">${esc(r2.time)} · 콘솔 패키지 5종</span>
                  <strong class="ls-round-row__count">${r2.slots}명</strong>
                </div>
                <div class="ls-round-row">
                  <span class="ls-round-row__code">ROUND 3</span>
                  <span class="ls-round-row__time">${esc(r3.time)} · 엣지러너2 · 머그컵</span>
                  <strong class="ls-round-row__count">${r3.slots}명</strong>
                </div>
                <div class="ls-round-row ls-round-row--finale">
                  <span class="ls-round-row__code">FINAL · 피날레</span>
                  <span class="ls-round-row__time">클로징 직후 · GTA6 듀얼센스</span>
                  <strong class="ls-round-row__count">${r4.slots}명</strong>
                </div>
              </div>
            </div>
          </div>

          <div class="ls-rule-banner k-pop" style="--d:230ms">
            <span class="ls-rule-banner__badge">당첨 확정 규칙</span>
            <strong class="ls-rule-banner__text">${esc(gw.survivalRule)}</strong>
          </div>
        </div>
      </section>`);

    /* ==================== ACT 2: 2026 게임발굴단 리캡 15장 통합 (S04 ~ S18) ==================== */
    if (RB && typeof RB.buildRecapSlidesHtml === 'function') {
      html.push(...RB.buildRecapSlidesHtml());
    }

    /* ==================== ACT 3: 6개 부문 오버뷰 + 사전 투표 참여율 + 전반 3부문 + 추첨 #1 ==================== */

    /* S19: 2026 게임발굴단 GOTY 부문 (좌측 01~05 헤어라인 인덱스 + 우측 06 GOTY 스포트라이트) */
    const regularCats = categories.filter((c) => !c.isGoty);
    const gotyCat = categories.find((c) => c.isGoty) || categories[categories.length - 1];

    const catListRows = regularCats
      .map(
        (cat, idx) => `
        <div class="ls-cat-row k-slide-r" style="--d:${110 + idx * 45}ms">
          <span class="ls-cat-row__num">${esc(cat.indexLabel)}</span>
          <div class="ls-cat-row__copy">
            <h3 class="ls-cat-row__title">${esc(cat.homeTitle || cat.title)}</h3>
            <p class="ls-cat-row__desc">${esc(cat.description)}</p>
          </div>
        </div>`
      )
      .join('');

    html.push(`
      <section class="slide slide--obsidian" data-act="awards-1" data-time="20:45" data-surface="obsidian" data-cut="slash-gold" data-ribbon="" aria-label="2026 게임발굴단 GOTY 부문">
        ${renderHeader(K, '2026 게임발굴단 GOTY 부문', '시청자 투표로 가리는 6개 시상 부문')}
        <div class="ls-cat-editorial">
          <div class="ls-cat-list">${catListRows}</div>
          ${
            gotyCat
              ? `<aside class="ls-cat-goty-stage k-pop" style="--d:260ms">
                   <div class="ls-cat-goty-stage__top">
                     <span class="ls-cat-goty-stage__num">${esc(gotyCat.indexLabel)} · 대상</span>
                   </div>
                   <img class="ls-cat-goty-stage__trophy" src="../recap/assets/trophy/tt_00.webp" alt="GOTY 트로피" decoding="async" />
                   <div class="ls-cat-goty-stage__copy">
                     <h3>${esc(gotyCat.homeTitle || gotyCat.title)}</h3>
                     <p>${esc(gotyCat.description)}</p>
                   </div>
                 </aside>`
              : ''
          }
        </div>
      </section>`);

    function renderRouletteSlide(roundNum, actId) {
      const rInfo = (slots.giveaway && slots.giveaway.rounds && slots.giveaway.rounds[roundNum]) || {
        time: '20:46',
        slots: roundNum === 4 ? 1 : roundNum === 3 ? 4 : 5,
      };
      const isFinale = roundNum === 4;
      const slideTitle = isFinale ? '럭키드로우 FINAL' : `럭키드로우 ROUND ${roundNum}`;
      const statRight = isFinale ? 'GTA6 듀얼센스 · 1명' : `${rInfo.slots}명 추첨`;

      html.push(`
        <section class="slide ${isFinale ? 'slide--obsidian-bronze' : 'slide--obsidian'} ls-embed-slide" data-act="${actId}" data-time="${esc(rInfo.time)}" data-embed-kind="roulette" data-roulette-round="${roundNum}" data-surface="obsidian" data-cut="slash-gold" data-ribbon="" aria-label="${esc(slideTitle)}">
          ${renderHeader(K, slideTitle, '', statRight)}
          <div class="ls-embed-stage k-pop" style="--d:110ms" data-roulette-box="${roundNum}"></div>
        </section>`);
    }

    /* S20: 럭키드로우 ROUND 1 (S19 부문 소개 직후 · S21 투표 참여율 직전) */
    renderRouletteSlide(1, 'awards-1');

    /* S21: 사전 투표 참여율 (무박스 에디토리얼 KPI + 6부문 클린 가로 바) */
    const vo = slots.voteOverview;
    const hasVoterCount = typeof vo.totalVoters === 'number' && vo.totalVoters > 0;
    const hasQaCount = typeof vo.totalQuestions === 'number' && vo.totalQuestions >= 0;
    const maxTurnoutVotes = Math.max(
      1,
      ...categories.map((cat) => {
        const t = (vo.categoryTurnout && vo.categoryTurnout[cat.id]) || {};
        return typeof t.votes === 'number' ? t.votes : 0;
      })
    );

    const turnoutRows = categories
      .map((cat, idx) => {
        const t = (vo.categoryTurnout && vo.categoryTurnout[cat.id]) || {};
        const vCount = typeof t.votes === 'number' ? t.votes : null;
        const pct = hasVoterCount && vCount != null ? Math.min(100, Math.round((vCount / vo.totalVoters) * 100)) : null;
        const isTop = vCount != null && vCount === maxTurnoutVotes;
        return `
          <div class="ls-turnout-row ${cat.isGoty ? 'is-goty' : ''} ${isTop ? 'is-top' : ''} k-slide-r" style="--d:${130 + idx * 42}ms">
            <div class="ls-turnout-row__head">
              <span class="ls-turnout-row__idx">${esc(cat.indexLabel)}</span>
              <strong class="ls-turnout-row__name">${esc(cat.homeTitle || cat.title)}</strong>
              <span class="ls-turnout-row__val">${vCount != null ? `${fmt(vCount)}표${pct != null ? ` (${pct}%)` : ''}` : '—'}</span>
            </div>
            <div class="ls-turnout-row__bar">
              <i style="width:${pct != null ? Math.max(8, pct) : 0}%;--d:${220 + idx * 55}ms"></i>
            </div>
          </div>`;
      })
      .join('');

    html.push(`
      <section class="slide slide--obsidian-bronze" data-act="awards-1" data-time="20:51" data-slot="${hasVoterCount ? 'ready' : 'tbd'}" data-surface="obsidian" data-cut="shutter-vertical" data-ribbon="" aria-label="사전 투표 참여율">
        ${renderHeader(K, '사전 투표 참여율', vo.votePeriod || '')}
        <div class="ls-turnout-grid">
          <div class="ls-turnout-kpis k-pop" style="--d:120ms">
            <div class="ls-kpi-hero">
              <span class="ls-kpi-hero__label">총 투표 참여 인원</span>
              <div class="ls-kpi-hero__num">
                ${hasVoterCount ? `${K.createSlotOdometer(vo.totalVoters, { baseDelay: 85, step: 34 })}<small>명</small>` : `<span class="ls-slot-placeholder">—</span>`}
              </div>
            </div>
            <div class="ls-kpi-pair">
              <div class="ls-kpi-sub">
                <span>접수된 시청자 질문</span>
                <strong>${hasQaCount ? `${fmt(vo.totalQuestions)}건` : '—'}</strong>
              </div>
              <div class="ls-kpi-sub">
                <span>GOTY 언급 게임</span>
                <strong>${typeof vo.gotyUniqueGames === 'number' ? `${fmt(vo.gotyUniqueGames)}종` : '—'}</strong>
              </div>
            </div>
          </div>
          <div class="ls-turnout-list">${turnoutRows}</div>
        </div>
      </section>`);

    /* ==================== 부문별 4단계: [① 범퍼/영상] → [② 두구두구] → [③ 수상작 발표] → [④ 득표율 포디움] ==================== */
    function renderCategoryStage(cat, actId, baseTime, surfacePref) {
      const catTitle = cat.homeTitle || cat.title;
      const vSlot = (slots.awardVideos && slots.awardVideos[cat.id]) || {};
      const rSlot = (slots.awardResults && slots.awardResults[cat.id]) || {};
      const hasVideo = Boolean(vSlot.videoSrc && vSlot.videoSrc.trim());
      const isGoty = Boolean(cat.isGoty);
      const isConfirmed = Boolean(rSlot.confirmed && Array.isArray(rSlot.rankings) && rSlot.rankings.length);
      const nominees = Array.isArray(cat.nominees) ? cat.nominees : [];

      function pick(item) {
        if (cat.id !== 'members-choice' || !item.pickerId) return '';
        const member = members.find((m) => m.id === item.pickerId);
        return member ? `<span class="ls-pick"><b>${esc(member.name)}</b>’s PICK</span>` : '';
      }

      function matchAsset(lbl) {
        if (!lbl) return { image: '', videoId: '' };
        if (cat.type === 'member') {
          const m = members.find((it) => it.name === lbl || lbl.includes(it.name));
          return m ? { image: '../' + m.avatar, videoId: '' } : { image: '', videoId: '' };
        }
        const n = nominees.find((it) => it.title === lbl || lbl.includes(it.title) || it.title.includes(lbl));
        if (n) return { image: n.image || '', videoId: n.videoId || '', pickerId: n.pickerId };
        if (Array.isArray(slots.gotyNominees)) {
          const g = slots.gotyNominees.find((it) => it.title === lbl || lbl.includes(it.title) || it.title.includes(lbl));
          if (g) return { image: g.image || '', videoId: '' };
        }
        return { image: '', videoId: '' };
      }

      let rankedItems = [];
      if (isConfirmed) {
        const sorted = [...rSlot.rankings].sort((a, b) => {
          const dv = (Number(b.votes) || 0) - (Number(a.votes) || 0);
          if (dv !== 0) return dv;
          return (Number(b.pct) || 0) - (Number(a.pct) || 0);
        });
        const sumV =
          Number(rSlot.totalVotes) ||
          sorted.reduce((acc, item) => acc + (Number(item.votes) || 0), 0) ||
          1;
        rankedItems = sorted.map((item, i) => {
          const votes = Number(item.votes) || 0;
          const pct = typeof item.pct === 'number' ? item.pct : Number(((votes / sumV) * 100).toFixed(1));
          const fallback = matchAsset(String(item.label || ''));
          return {
            rank: i + 1,
            label: item.label || '',
            votes,
            pct,
            image: item.image || fallback.image || '',
            pickerId: item.pickerId || fallback.pickerId,
            videoId: item.videoId || fallback.videoId || '',
          };
        });
      } else if (cat.type === 'member') {
        rankedItems = members.map((m, i) => ({
          rank: i + 1,
          label: m.name,
          votes: null,
          pct: null,
          image: '../' + m.avatar,
          videoId: '',
        }));
      } else if (nominees.length) {
        rankedItems = nominees.map((n, i) => ({
          rank: i + 1,
          label: n.title,
          votes: null,
          pct: null,
          image: n.image || '',
          pickerId: n.pickerId,
          videoId: n.videoId || '',
        }));
      } else {
        const gotyList = Array.isArray(slots.gotyNominees) && slots.gotyNominees.length ? slots.gotyNominees : null;
        rankedItems = (gotyList || Array.from({ length: 6 }, (_, i) => ({ title: `GOTY 후보 ${i + 1}`, image: '' }))).map((n, i) => ({
          rank: i + 1,
          label: n.title,
          votes: null,
          pct: null,
          image: n.image || '',
          videoId: '',
        }));
      }

      /* ① 부문 범퍼 / 사전 시상 영상 (무테두리 풀블리드 무대 + 부문 번호 01/06 명시) */
      html.push(`
        <section class="slide ${isGoty ? 'slide--obsidian-bronze' : 'slide--obsidian'} ls-bumper-slide ${isGoty ? 'is-goty' : ''}" data-act="${actId}" data-time="${baseTime}" data-slot="${hasVideo ? 'ready' : 'tbd'}" data-surface="obsidian" data-cut="slash-gold" data-ribbon="" aria-label="${esc(cat.indexLabel)} · ${esc(catTitle)}">
          ${
            hasVideo
              ? `<div class="ls-video-full k-pop" style="--d:80ms">
                   <video class="ls-video-el" playsinline preload="none" aria-label="${esc(catTitle)} 시상 영상" ${vSlot.posterSrc ? `poster="${esc(vSlot.posterSrc)}"` : ''} src="${esc(vSlot.videoSrc)}"></video>
                 </div>`
              : `<div class="ls-bumper-ghost" aria-hidden="true">${esc(cat.indexLabel)}</div>
                 <div class="ls-cat-bumper">
                   <div class="ls-cat-bumper__meta k-pop" style="--d:60ms">
                     <span>부문 ${esc(cat.indexLabel)} / 06</span>
                     <i aria-hidden="true"></i>
                     <span>${esc(cat.en)}</span>
                   </div>
                   <img class="ls-cat-bumper__trophy k-pop" style="--d:95ms" src="../recap/assets/trophy/tt_00.webp" alt="" decoding="async" />
                   <h2 class="ls-cat-bumper__title">${K.kineticWords(catTitle, 140, 44)}</h2>
                   <div class="ls-cat-bumper__rule k-rule-draw" style="--d:230ms"></div>
                   <p class="ls-cat-bumper__desc k-pop" style="--d:285ms">${esc(cat.description)}</p>
                 </div>`
          }
        </section>`);

      /* ② 두구두구 긴장 고조 (상단 세리머니 포커스 + 하단 후보 도크 2존 분리 · 원형 링 관통 제거) */
      const lineup = tensionLineup(cat, nominees, members, rankedItems);
      const tensionCards = lineup
        .map((c, idx) => {
          const isMember = cat.type === 'member';
          const ytFb = c.videoId
            ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(c.videoId)}/hqdefault.jpg';}"`
            : '';
          return `
            <div class="ls-tension-card ${isMember ? 'is-member' : ''} k-pop" style="--d:${110 + idx * 48}ms">
              <div class="ls-tension-card__media">
                ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.label)}" loading="eager" decoding="async"${ytFb} />` : ''}
              </div>
              <span class="ls-tension-card__name">${keepShortTokens(c.label)}</span>
              ${pick(c)}
            </div>`;
        })
        .join('');

      html.push(`
        <section class="slide ${isGoty ? 'slide--obsidian-bronze' : 'slide--obsidian'} ls-tension-slide ${isGoty ? 'is-goty' : ''}" data-act="${actId}" data-time="${baseTime}" data-role="tension" data-sfx="roll" data-surface="obsidian" data-cut="iris-frame" data-ribbon="" aria-label="${esc(catTitle)} 발표 직전">
          <div class="ls-tension-stage">
            <div class="ls-tension-hero">
              <div class="ls-tension-kicker k-pop" style="--d:50ms">부문 ${esc(cat.indexLabel)} · ${esc(catTitle)}</div>
              <h2 class="ls-tension-cue">${K.kineticWords(isGoty ? '2026 올해의 게임은—' : '2026 수상작은—', 110, 46)}</h2>
            </div>
            <div class="ls-tension-dock">
              <div class="ls-tension-strip ${lineup.length === 5 ? 'is-five' : 'is-six'} ${cat.type === 'member' ? 'is-member' : ''}">${tensionCards}</div>
            </div>
          </div>
        </section>`);

      /* ③ 최종 수상작 발표 (일반 부문 vs GOTY 대상 Grand Finale 완전 차별화 · --gold-dim 수정) */
      const winner = rankedItems[0] || { label: '수상작 대기', image: '', videoId: '', votes: null, pct: null };
      const winYtFb = winner.videoId
        ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(winner.videoId)}/hqdefault.jpg';}"`
        : '';

      html.push(`
        <section class="slide slide--obsidian-bronze ls-winner-slide ${isGoty ? 'is-goty-finale' : ''}" data-act="${actId}" data-time="${baseTime}" data-role="winner" data-sfx="fanfare" data-surface="obsidian" data-cut="slash-gold" data-ribbon="" aria-label="${esc(catTitle)} 수상작 발표">
          ${winner.image && cat.type !== 'member' ? `<div class="ls-winner-backdrop" aria-hidden="true"><img src="${esc(winner.image)}" alt="" decoding="async"${winYtFb} /></div>` : ''}
          <div class="ls-winner-stage">
            ${
              isGoty
                ? `<div class="ls-goty-crest k-pop" style="--d:50ms">
                     <img src="../recap/assets/trophy/tt_00.webp" alt="" decoding="async" />
                     <span>2026 GAME OF THE YEAR</span>
                   </div>`
                : `<div class="ls-winner-kicker k-pop" style="--d:60ms">
                     <i aria-hidden="true"></i>
                     <span>2026 수상작 · 부문 ${esc(cat.indexLabel)}</span>
                     <i aria-hidden="true"></i>
                   </div>`
            }
            <div class="ls-winner-media ${cat.type === 'member' ? 'is-member' : ''}">
              ${winner.image ? `<img src="${esc(winner.image)}" alt="${esc(winner.label)}" decoding="async"${winYtFb} />` : `<div class="ls-rank-card__empty">${iconSvg('trophy')}</div>`}
              <div class="ls-winner-sheen" aria-hidden="true"></div>
            </div>
            <h2 class="ls-winner-name">${K.kineticWords(winner.label, 195, 38)}</h2>
            <p class="ls-winner-cat k-pop" style="--d:295ms">${isGoty ? '2026 게임발굴단 올해의 게임 대상' : esc(catTitle)}</p>
            ${pick(winner)}
          </div>
        </section>`);

      /* ④ 득표율 · 순위 공개 (비대칭 1위 히어로 + 2~6위 헤어라인 리더보드 / 멤버는 비례 기둥 차트 · 배지 오버레이 0건!) */
      const maxPct = isConfirmed ? Math.max(...rankedItems.map((c) => c.pct || 0), 1) : 100;
      let rankBodyHtml = '';

      if (cat.type === 'member') {
        const columns = rankedItems
          .map((c, idx) => {
            const isWin = isConfirmed && idx === 0;
            const heightPct = isConfirmed ? Math.max(16, Math.round(((c.pct || 0) / maxPct) * 100)) : 30;
            return `
              <div class="ls-mpod-col ${isWin ? 'is-winner' : ''} k-pop" style="--d:${110 + idx * 55}ms">
                <div class="ls-mpod-head">
                  <span class="ls-mpod-rank ${isWin ? 'is-winner' : ''}">${isWin ? iconSvg('trophy') : ''}<span>${c.rank}위</span></span>
                  <div class="ls-mpod-avatar">
                    ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.label)}" loading="eager" decoding="async" />` : ''}
                  </div>
                  <h3 class="ls-mpod-name">${esc(c.label)}</h3>
                  <div class="ls-mpod-pct">${isConfirmed ? `${c.pct.toFixed(1)}%` : '--.-%'}</div>
                  <div class="ls-mpod-votes">${isConfirmed ? `${fmt(c.votes)}표` : '—'}</div>
                </div>
                <div class="ls-mpod-bar-stage">
                  <div class="ls-mpod-bar" style="height:${heightPct}%;--d:${240 + idx * 65}ms"></div>
                </div>
              </div>`;
          })
          .join('');
        rankBodyHtml = `<div class="ls-member-podium">${columns}</div>`;
      } else {
        const winItem = rankedItems[0] || { rank: 1, label: '', votes: 0, pct: 0, image: '', videoId: '' };
        const runners = rankedItems.slice(1);
        const winFb = winItem.videoId
          ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(winItem.videoId)}/hqdefault.jpg';}"`
          : '';
        const runnerRows = runners
          .map((c, idx) => {
            const widthPct = isConfirmed ? Math.max(6, ((c.pct || 0) / maxPct) * 100) : 0;
            const ytFallback = c.videoId
              ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(c.videoId)}/hqdefault.jpg';}"`
              : '';
            return `
              <article class="ls-runner-row k-slide-r" style="--d:${150 + idx * 52}ms">
                <span class="ls-runner-row__rank">${c.rank}</span>
                <div class="ls-runner-row__thumb">
                  ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.label)}" loading="eager" decoding="async"${ytFallback} />` : ''}
                </div>
                <div class="ls-runner-row__mid">
                  <h4 class="ls-runner-row__title">${keepShortTokens(c.label)}</h4>
                  <div class="ls-rank-bar"><i style="width:${widthPct.toFixed(1)}%;--d:${240 + idx * 55}ms"></i></div>
                  ${pick(c)}
                </div>
                <div class="ls-runner-row__stat">
                  <strong>${isConfirmed ? `${c.pct.toFixed(1)}%` : '--.-%'}</strong>
                  <span>${isConfirmed ? `${fmt(c.votes)}표` : '—'}</span>
                </div>
              </article>`;
          })
          .join('');

        rankBodyHtml = `
          <div class="ls-podium-split">
            <article class="ls-podium-winner k-pop" style="--d:110ms">
              <div class="ls-podium-winner__media">
                ${winItem.image ? `<img src="${esc(winItem.image)}" alt="${esc(winItem.label)}" loading="eager" decoding="async"${winFb} />` : `<div class="ls-rank-card__empty">${iconSvg('trophy')}</div>`}
              </div>
              <div class="ls-podium-winner__body">
                <div class="ls-podium-winner__top">
                  <span class="ls-podium-winner__tag">${iconSvg('trophy')}<span>1위 수상</span></span>
                  <div class="ls-podium-winner__stat">
                    <strong>${isConfirmed ? `${winItem.pct.toFixed(1)}%` : '--.-%'}</strong>
                    <span>${isConfirmed ? `${fmt(winItem.votes)}표` : '—'}</span>
                  </div>
                </div>
                <h3 class="ls-podium-winner__title">${keepShortTokens(winItem.label)}</h3>
                ${pick(winItem)}
                <div class="ls-rank-bar ls-rank-bar--hero"><i style="width:${isConfirmed ? '100' : '0'}%;--d:220ms"></i></div>
              </div>
            </article>
            <div class="ls-runner-list ${runners.length === 4 ? 'is-four' : 'is-five'}">${runnerRows}</div>
          </div>`;
      }

      const resSurfaceClass = isGoty
        ? 'slide--obsidian-bronze'
        : surfacePref === 'cream'
          ? 'slide--cream'
          : surfacePref === 'bronze'
            ? 'slide--obsidian-bronze'
            : 'slide--obsidian';
      const resDataSurface = surfacePref === 'cream' && !isGoty ? 'cream' : 'obsidian';

      html.push(`
        <section class="slide ${resSurfaceClass}" data-act="${actId}" data-time="${baseTime}" data-slot="${isConfirmed ? 'ready' : 'tbd'}" data-surface="${resDataSurface}" data-cut="${isGoty ? 'slash-gold' : 'split-shear'}" data-ribbon="" aria-label="${esc(catTitle)} 득표율">
          ${renderHeader(
            K,
            `${catTitle} 득표율`,
            '',
            isConfirmed && rSlot.totalVotes ? `총 ${fmt(rSlot.totalVotes)}표` : ''
          )}
          ${rankBodyHtml}
        </section>`);
    }

    /* 전반 3부문 (01·02·03) */
    if (categories[0]) renderCategoryStage(categories[0], 'awards-1', '20:52', 'obsidian');
    if (categories[1]) renderCategoryStage(categories[1], 'awards-1', '21:02', 'cream');
    if (categories[2]) renderCategoryStage(categories[2], 'awards-1', '21:12', 'obsidian');

    /* ==================== ACT 4: 후반 3부문 (04·05·06 GOTY) + 럭키드로우 ROUND 2 ==================== */
    if (categories[3]) renderCategoryStage(categories[3], 'awards-2', '21:25', 'bronze');
    if (categories[4]) renderCategoryStage(categories[4], 'awards-2', '21:38', 'cream');
    if (categories[5]) renderCategoryStage(categories[5], 'awards-2', '21:51', 'obsidian');
    renderRouletteSlide(2, 'awards-2');

    /* ==================== ACT 5: Q&A (ASK THE CAST) · 럭키드로우 ROUND 3 · FINAL · 엔딩 크레딧 ==================== */

    /* S47: 시청자 Q&A (?clean=1&embed=1로 이중 헤더 제거) */
    const qa = slots.qaSession || { embedUrl: '' };
    const qnaStageUrl = (qa.embedUrl && qa.embedUrl.trim()) || '../qna/?clean=1&embed=1';

    html.push(`
      <section class="slide slide--obsidian ls-embed-slide" data-act="finale" data-time="22:10" data-embed-kind="qna" data-qna-src="${esc(qnaStageUrl)}" data-surface="obsidian" data-cut="curtain-up" data-ribbon="" aria-label="시청자 Q&A">
        ${renderHeader(K, '시청자 Q&A', 'ASK THE CAST · 사전 접수 질문 실시간 토크')}
        <div class="ls-embed-stage k-pop" style="--d:110ms" id="liveQnaStageBox"></div>
      </section>`);

    /* S48: 럭키드로우 ROUND 3 */
    renderRouletteSlide(3, 'finale');

    /* S49: 피날레 스페셜 럭키드로우 — GTA6 듀얼센스 1명 */
    renderRouletteSlide(4, 'finale');

    /* S50 (최종 페이지): 2026 게임발굴단 엔딩 크레딧 영상 (DOS 1080p60) */
    const endSlot = slots.endingVideo || {};
    const hasEndingVideo = Boolean(endSlot.videoSrc && endSlot.videoSrc.trim());
    html.push(`
      <section class="slide slide--obsidian ls-bumper-slide ls-ending-video-slide" data-act="finale" data-time="22:30" data-slot="${hasEndingVideo ? 'ready' : 'tbd'}" data-surface="obsidian" data-cut="iris-frame" data-ribbon="" aria-label="엔딩 크레딧">
        ${
          hasEndingVideo
            ? `<div class="ls-video-full k-pop" style="--d:80ms">
                 <video class="ls-video-el" playsinline preload="none" aria-label="2026 게임발굴단 엔딩 크레딧" ${endSlot.posterSrc ? `poster="${esc(endSlot.posterSrc)}"` : ''} src="${esc(endSlot.videoSrc)}"></video>
               </div>`
            : ''
        }
      </section>`);

    deckEl.innerHTML = html.join('');
    if (RB && typeof RB.bindRecapWidgets === 'function') {
      RB.bindRecapWidgets();
    }
  }

  function sanitizeRoulettePrizeHeading(iframe) {
    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const toastEl = doc.getElementById('toast');
      if (toastEl) {
        toastEl.classList.remove('show');
        toastEl.style.display = 'none';
      }
      const prizeEl = doc.getElementById('stagePrizeTitle');
      if (!prizeEl) return;
      const txt = (prizeEl.textContent || '').trim();
      if (!txt || DEFAULT_UNDECIDED_PRIZES.has(txt)) {
        prizeEl.textContent = '';
        prizeEl.style.display = 'none';
      } else {
        prizeEl.style.display = '';
      }
    } catch (_) {}
  }

  function bindIframeKeyBridge(iframe) {
    try {
      const win = iframe.contentWindow;
      if (!win || win.__liveBridgeBound) return;
      win.__liveBridgeBound = true;
      win.addEventListener('keydown', (e) => {
        if (W.GotyEditor?.active) return;
        if (e.key === 'F11') {
          e.preventDefault();
          W.LiveOBS?.toggleFullscreen();
          return;
        }
        const tag = win.document?.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          W.LiveOBS?.toggleFullscreen();
        } else if (e.key === 'PageDown' || (e.altKey && e.key === 'ArrowRight')) {
          e.preventDefault();
          W.LiveOBS?.next();
        } else if (e.key === 'PageUp' || (e.altKey && e.key === 'ArrowLeft')) {
          e.preventDefault();
          W.LiveOBS?.prev();
        }
      });
    } catch (_) {}
  }

  let sharedRouletteIframe = null;
  let desiredRouletteRound = 1;

  function ensureSharedRouletteIframe() {
    const overlay = document.getElementById('sharedRouletteOverlay');
    if (!overlay) return null;
    if (sharedRouletteIframe && overlay.contains(sharedRouletteIframe)) return sharedRouletteIframe;
    const iframe = document.createElement('iframe');
    iframe.className = 'ls-embed-iframe';
    iframe.allow = 'fullscreen';
    iframe.src = '../roulette/?clean=1&embed=1';
    iframe.title = '럭키드로우 추첨기';
    iframe.addEventListener('load', () => {
      try {
        iframe.contentWindow?.ROULETTE_APP?.switchRound(desiredRouletteRound);
        sanitizeRoulettePrizeHeading(iframe);
        bindIframeKeyBridge(iframe);
      } catch (_) {}
    });
    overlay.innerHTML = '';
    overlay.appendChild(iframe);
    sharedRouletteIframe = iframe;
    return iframe;
  }

  function syncSharedOverlayBounds(slide) {
    const overlay = document.getElementById('sharedRouletteOverlay');
    const stage = document.getElementById('stage');
    if (!overlay || !stage || !slide) return;
    const box = slide.querySelector('[data-roulette-box]');
    if (!box) return;
    const stageRect = stage.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    if (!stageRect.width || !boxRect.width) return;
    const scaleX = stageRect.width / 1920;
    const scaleY = stageRect.height / 1080;
    const left = (boxRect.left - stageRect.left) / scaleX;
    const top = (boxRect.top - stageRect.top) / scaleY;
    const width = boxRect.width / scaleX;
    const height = boxRect.height / scaleY;
    overlay.style.left = `${Math.round(left)}px`;
    overlay.style.top = `${Math.round(top)}px`;
    overlay.style.width = `${Math.round(width)}px`;
    overlay.style.height = `${Math.round(height)}px`;
    overlay.style.right = 'auto';
    overlay.style.bottom = 'auto';
  }

  function activateSlideEmbeds(slide, { prewarmOnly = false } = {}) {
    const overlay = document.getElementById('sharedRouletteOverlay');
    if (!slide) return;
    const kind = slide.dataset.embedKind;

    if (!prewarmOnly && overlay) {
      const showRoulette = kind === 'roulette';
      if (showRoulette) syncSharedOverlayBounds(slide);
      overlay.classList.toggle('is-visible', showRoulette);
      overlay.setAttribute('aria-hidden', showRoulette ? 'false' : 'true');
    }

    if (kind === 'roulette') {
      const roundNum = Number(slide.dataset.rouletteRound) || 1;
      const iframe = ensureSharedRouletteIframe();
      if (!prewarmOnly && iframe) {
        desiredRouletteRound = roundNum;
        try {
          iframe.contentWindow?.ROULETTE_APP?.switchRound(roundNum);
          sanitizeRoulettePrizeHeading(iframe);
        } catch (_) {}
      }
    } else if (kind === 'qna') {
      const url = slide.dataset.qnaSrc || '../qna/?clean=1&embed=1';
      const box = slide.querySelector('#liveQnaStageBox');
      if (!box || box.querySelector('iframe')) return;
      const iframe = document.createElement('iframe');
      iframe.className = 'ls-embed-iframe';
      iframe.allow = 'fullscreen';
      iframe.src = url;
      iframe.title = '시청자 Q&A';
      iframe.addEventListener('load', () => {
        bindIframeKeyBridge(iframe);
      });
      box.appendChild(iframe);
    }
  }

  function resetEmbedPool() {
    // Keep sharedRouletteIframe mounted across DEMO toggles so entrants & drawn state persist
  }

  W.LiveShowRenderer = { ACTS, buildFullShow, activateSlideEmbeds, syncSharedOverlayBounds, resetEmbedPool };
})(window);
