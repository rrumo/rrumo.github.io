/* 발굴단 GOTY 2026 — 통합 본방송 49장 풀 슬라이드 렌더러 (오프닝 · 리캡 15장 · 6부문×4단계 · 3회 룰렛 · Q&A · 클로징) */
(function (W) {
  'use strict';

  const ACTS = [
    { id: 'opening', label: '01 오프닝', time: '20:00' },
    { id: 'recap', label: '02 2026 리캡', time: '20:10' },
    { id: 'awards-1', label: '03 시상 전반', time: '20:45' },
    { id: 'awards-2', label: '04 시상 후반 · GOTY', time: '21:25' },
    { id: 'finale', label: '05 Q&A · 클로징', time: '22:10' },
  ];

  const DEFAULT_UNDECIDED_PRIZES = new Set([
    'CDPR 사이버펑크: 엣지러너 2 음료수 & 굿즈',
    '발굴단 멤버 사인 머그컵',
    'CFK 게임 한정판',
    '세가 패키지+게임 코드 & 굿즈',
    '피날레 1등 스페셜 경품 / 애장품',
  ]);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmt(n) {
    return Number(n).toLocaleString('ko-KR');
  }

  function iconSvg(kind) {
    if (kind === 'trophy') {
      return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v5a6 6 0 0 1-12 0V4Z"/><path d="M6 6H3v2a3 3 0 0 0 3 3"/><path d="M18 6h3v2a3 3 0 0 1-3 3"/><path d="M12 15v5"/><path d="M8 20h8"/></svg>`;
    }
    return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.5 2.5"/></svg>`;
  }

  function qrGraphicSvg() {
    return `
      <svg class="ls-qr-svg" viewBox="0 0 260 260" role="img" aria-label="럭키드로우 응모 QR 코드">
        <rect width="260" height="260" rx="8" fill="#0b0a08" />
        <rect x="20" y="20" width="66" height="66" fill="none" stroke="#e5b84b" stroke-width="9" />
        <rect x="38" y="38" width="30" height="30" fill="#e5b84b" />
        <rect x="174" y="20" width="66" height="66" fill="none" stroke="#e5b84b" stroke-width="9" />
        <rect x="192" y="38" width="30" height="30" fill="#e5b84b" />
        <rect x="20" y="174" width="66" height="66" fill="none" stroke="#e5b84b" stroke-width="9" />
        <rect x="38" y="192" width="30" height="30" fill="#e5b84b" />
        <g fill="#e5b84b">
          <rect x="104" y="24" width="18" height="18" /><rect x="138" y="24" width="18" height="18" />
          <rect x="104" y="58" width="52" height="18" /><rect x="24" y="104" width="52" height="18" />
          <rect x="94" y="96" width="22" height="22" /><rect x="128" y="96" width="32" height="22" />
          <rect x="108" y="130" width="44" height="22" /><rect x="24" y="138" width="26" height="20" />
          <rect x="64" y="138" width="22" height="20" />
          <rect x="180" y="104" width="18" height="52" /><rect x="214" y="120" width="22" height="36" />
          <rect x="104" y="178" width="34" height="18" /><rect x="152" y="178" width="34" height="18" />
          <rect x="104" y="212" width="56" height="22" /><rect x="180" y="212" width="56" height="22" />
        </g>
      </svg>`;
  }

  function renderVerticalTimetable() {
    const rows = [
      { t: '20:00', name: '오프닝', span: '20:00 – 20:10', tone: 'base' },
      { t: '20:10', name: '2026 리캡', span: '20:10 – 20:45', tone: 'base' },
      { t: '20:45', name: '시상식 전반 3부문', span: '20:45 – 21:20', tone: 'base' },
      { t: '21:20', name: '추첨 #1', span: '21:20 – 21:25', tone: 'gold' },
      { t: '21:25', name: '시상식 후반 3부문 & GOTY', span: '21:25 – 22:05', tone: 'peak' },
      { t: '22:05', name: '추첨 #2', span: '22:05 – 22:10', tone: 'gold' },
      { t: '22:10', name: 'Q&A · 추첨 #3 · 클로징', span: '22:10 – 22:30', tone: 'gold' },
    ];
    return `
      <div class="ls-timetable-v" role="list" aria-label="20:00부터 22:30까지 방송 타임테이블">
        ${rows
          .map(
            (r, idx) => `
          <div class="ls-tt-row ls-tt-row--${r.tone} k-slide-r" role="listitem" style="--d:${110 + idx * 38}ms">
            <span class="ls-tt-row__time">${esc(r.t)}</span>
            <strong class="ls-tt-row__name">${esc(r.name)}</strong>
            <span class="ls-tt-row__span">${esc(r.span)}</span>
          </div>`
          )
          .join('')}
      </div>`;
  }

  function renderHeader(K, title, sub = '', statBig = '', statMeta = '') {
    const hasRight = Boolean(statBig || statMeta);
    return `
      <header class="slide-head ${!sub ? 'slide-head--compact' : ''}">
        <div>
          <h2 class="slide-title">${K.kineticWords(title, 45, 34)}</h2>
          ${sub ? `<p class="slide-sub k-pop" style="--d:145ms">${esc(sub)}</p>` : ''}
        </div>
        ${
          hasRight
            ? `<div class="slide-head__stat k-slide-r" style="--d:165ms">
                 ${statBig ? `<div class="slide-head__big">${esc(statBig)}</div>` : ''}
                 ${statMeta ? `<div class="slide-head__meta">${esc(statMeta)}</div>` : ''}
               </div>`
            : ''
        }
      </header>`;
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

    /* S01: 오프닝 */
    html.push(`
      <section class="slide slide--obsidian" data-act="opening" data-time="20:00" data-surface="obsidian" data-cut="iris-frame" data-ribbon="2026 BALGULDAN GOTY" aria-label="오프닝">
        <div class="s01-grid">
          <div id="coverTrophyStage" class="s01-trophy-stage k-pop" style="--d:60ms">
            <div class="s01-trophy-aura" aria-hidden="true"></div>
            <div class="s01-crosshair" aria-hidden="true"></div>
            <div class="s01-sheen" aria-hidden="true"></div>
            <img class="s01-trophy-img" src="../recap/assets/trophy/tt_00.webp" alt="발굴단 GOTY 골드 트로피" decoding="async" fetchpriority="high" />
          </div>
          <div class="s01-lockup">
            <img class="s01-logo k-pop" style="--d:70ms" src="../recap/assets/brand/logo.webp" alt="게임발굴단" decoding="async" fetchpriority="high" />
            <div class="s01-year k-slam" style="--d:120ms">2026</div>
            <h1 class="s01-main-title">${K.kineticWords('게임발굴단 GOTY', 180, 50)}</h1>
            <div class="s01-rule k-rule-draw" style="--d:280ms"></div>
            <div class="s01-meta-strip s01-meta-strip--lg k-pop" style="--d:350ms">
              <div>2026. 12. 30 (수) <span>· 20:00 – 22:30</span></div>
            </div>
          </div>
        </div>
      </section>`);

    /* S02: 식순 (세로 풀폭 타임테이블 + 3구간 시간 요약) */
    html.push(`
      <section class="slide slide--obsidian" data-act="opening" data-time="20:03" data-surface="obsidian" data-cut="split-shear" data-ribbon="RUNDOWN 20:00 - 22:30" aria-label="식순">
        ${renderHeader(K, '식순', '', '20:00 – 22:30')}
        <div class="ls-rundown-wrap">
          ${renderVerticalTimetable()}
          <div class="ls-rundown-cols">
            <div class="ls-hairline-col k-pop" style="--d:360ms">
              <div class="ls-hairline-col__time">20:00 – 20:45</div>
              <h3 class="ls-hairline-col__title">오프닝 &amp; 2026 리캡</h3>
            </div>
            <div class="ls-hairline-col ls-hairline-col--gold k-pop" style="--d:400ms">
              <div class="ls-hairline-col__time">20:45 – 22:05</div>
              <h3 class="ls-hairline-col__title">6개 부문 시상식 &amp; 추첨 #1</h3>
            </div>
            <div class="ls-hairline-col k-pop" style="--d:440ms">
              <div class="ls-hairline-col__time">22:05 – 22:30</div>
              <h3 class="ls-hairline-col__title">추첨 #2 · Q&amp;A · 클로징</h3>
            </div>
          </div>
        </div>
      </section>`);

    /* S03: 럭키드로우 응모 안내 */
    const gw = slots.giveaway;
    const hasFormUrl = Boolean(gw.formShortUrl && gw.formShortUrl.trim());
    const hasQrImg = Boolean(gw.qrImageSrc && gw.qrImageSrc.trim());

    html.push(`
      <section class="slide slide--gold" data-act="opening" data-time="20:06" data-slot="${hasFormUrl && hasQrImg ? 'ready' : 'tbd'}" data-surface="gold" data-cut="slash-gold" data-ribbon="LUCKY DRAW" aria-label="럭키드로우 응모 안내">
        ${renderHeader(K, '럭키드로우 응모 안내')}
        <div class="ls-giveaway-layout">
          <div class="ls-giveaway-grid">
            <div class="ls-qr-card k-pop" style="--d:130ms">
              <div class="ls-qr-card__media">
                ${hasQrImg ? `<img src="${esc(gw.qrImageSrc)}" alt="럭키드로우 응모 QR 코드" />` : qrGraphicSvg()}
              </div>
              <div class="ls-qr-card__url-box">
                <span class="ls-qr-card__label">${hasFormUrl ? '응모 링크' : '응모 방법'}</span>
                <strong class="ls-qr-card__url">${hasFormUrl ? esc(gw.formShortUrl) : 'QR 스캔 · 채팅 고정 댓글'}</strong>
              </div>
            </div>

            <div class="ls-round-stack k-slide-r" style="--d:175ms">
              <div class="ls-round-bar">
                <span class="ls-round-bar__name">ROUND 1</span>
                <strong class="ls-round-bar__count">3명 추첨</strong>
              </div>
              <div class="ls-round-bar">
                <span class="ls-round-bar__name">ROUND 2</span>
                <strong class="ls-round-bar__count">3명 추첨</strong>
              </div>
              <div class="ls-round-bar ls-round-bar--finale">
                <span class="ls-round-bar__name">ROUND 3</span>
                <strong class="ls-round-bar__count">4명 추첨</strong>
              </div>
            </div>
          </div>

          <div class="ls-rule-banner k-pop" style="--d:240ms">
            <span class="ls-rule-banner__badge">당첨 확정 규칙</span>
            <strong class="ls-rule-banner__text">${esc(gw.survivalRule)}</strong>
          </div>
        </div>
      </section>`);

    /* ==================== ACT 2: 2026 게임발굴단 리캡 15장 통합 (S04 ~ S18) ==================== */
    if (RB && typeof RB.buildRecapSlidesHtml === 'function') {
      html.push(...RB.buildRecapSlidesHtml());
    }

    /* ==================== ACT 3: 6개 부문 후보 오버뷰 + 사전 투표 참여율 + 전반 3부문 + 추첨 #1 ==================== */

    /* S19: 2026 게임발굴단 GOTY 부문 (6개 시상 부문 오버뷰) */
    const catMatrixCards = categories
      .map(
        (cat, idx) => `
        <article class="ls-cat-tile k-pop ${cat.isGoty ? 'is-goty' : ''}" style="--d:${120 + idx * 50}ms">
          <span class="ls-cat-tile__num">${esc(cat.indexLabel)}</span>
          <div class="ls-cat-tile__body">
            <h3 class="ls-cat-tile__title">${esc(cat.homeTitle || cat.title)}</h3>
            <p class="ls-cat-tile__desc">${esc(cat.description)}</p>
          </div>
        </article>`
      )
      .join('');

    html.push(`
      <section class="slide slide--obsidian" data-act="awards-1" data-time="20:45" data-surface="obsidian" data-cut="iris-frame" data-ribbon="2026 BALGULDAN GOTY" aria-label="2026 게임발굴단 GOTY 부문">
        ${renderHeader(K, '2026 게임발굴단 GOTY 부문')}
        <div class="ls-cat-matrix">${catMatrixCards}</div>
      </section>`);

    /* S20: 사전 투표 참여율 (첫 번째 시상 시작하기 바로 전 배치) */
    const vo = slots.voteOverview;
    const hasVoterCount = typeof vo.totalVoters === 'number' && vo.totalVoters > 0;
    const hasQaCount = typeof vo.totalQuestions === 'number' && vo.totalQuestions >= 0;
    const turnoutRows = categories
      .map((cat, idx) => {
        const t = (vo.categoryTurnout && vo.categoryTurnout[cat.id]) || {};
        const vCount = typeof t.votes === 'number' ? t.votes : null;
        const pct = hasVoterCount && vCount != null ? Math.min(100, Math.round((vCount / vo.totalVoters) * 100)) : null;
        return `
          <div class="ls-turnout-row k-slide-r" style="--d:${140 + idx * 42}ms">
            <div class="ls-turnout-row__head">
              <span class="ls-turnout-row__idx">${esc(cat.indexLabel)}</span>
              <strong class="ls-turnout-row__name">${esc(cat.homeTitle || cat.title)}</strong>
              <span class="ls-turnout-row__val">${vCount != null ? `${fmt(vCount)}표${pct != null ? ` (${pct}%)` : ''}` : '—'}</span>
            </div>
            <div class="ls-turnout-row__bar">
              <i style="width:${pct != null ? Math.max(8, pct) : 0}%"></i>
            </div>
          </div>`;
      })
      .join('');

    html.push(`
      <section class="slide slide--obsidian-bronze" data-act="awards-1" data-time="20:46" data-slot="${hasVoterCount ? 'ready' : 'tbd'}" data-surface="obsidian" data-cut="shutter-vertical" data-ribbon="VOTER TURNOUT" aria-label="사전 투표 참여율">
        ${renderHeader(K, '사전 투표 참여율', vo.votePeriod || '')}
        <div class="ls-turnout-grid">
          <div class="ls-turnout-kpis k-pop" style="--d:130ms">
            <div class="ls-kpi-hero">
              <span class="ls-kpi-hero__label">총 투표 참여 인원</span>
              <div class="ls-kpi-hero__num">
                ${hasVoterCount ? `${K.createSlotOdometer(vo.totalVoters, { baseDelay: 90, step: 36 })}<small>명</small>` : `<span class="ls-slot-placeholder">—</span>`}
              </div>
            </div>
            <div class="ls-kpi-pair">
              <div class="ls-kpi-sub">
                <span>ASK THE CAST 질문</span>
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

    /* ==================== 부문별 4단계 구성: [① 후보 영상] → [② 두구두구 긴장 고조] → [③ 최종 수상작 발표] → [④ 득표율·순위] ==================== */
    function renderCategoryPair(cat, actId, baseTime, surfacePref) {
      const catTitle = cat.homeTitle || cat.title;
      const vSlot = (slots.awardVideos && slots.awardVideos[cat.id]) || {};
      const rSlot = (slots.awardResults && slots.awardResults[cat.id]) || {};
      const hasVideo = Boolean(vSlot.videoSrc && vSlot.videoSrc.trim());
      const isGoty = Boolean(cat.isGoty);
      const isConfirmed = Boolean(rSlot.confirmed && Array.isArray(rSlot.rankings) && rSlot.rankings.length);
      const nominees = Array.isArray(cat.nominees) ? cat.nominees : [];

      function matchAsset(lbl) {
        if (!lbl) return { image: '', videoId: '' };
        if (cat.type === 'member') {
          const m = members.find((it) => it.name === lbl || lbl.includes(it.name));
          return m ? { image: '../' + m.avatar, videoId: '' } : { image: '', videoId: '' };
        }
        const n = nominees.find((it) => it.title === lbl || lbl.includes(it.title) || it.title.includes(lbl));
        if (n) return { image: n.image || '', videoId: n.videoId || '' };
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

      /* ① 후보 영상 (발표 전 그리드까지) / 부문 범퍼 슬라이드 */
      html.push(`
        <section class="slide slide--obsidian" data-act="${actId}" data-time="${baseTime}" data-slot="${hasVideo ? 'ready' : 'tbd'}" data-surface="obsidian" data-cut="iris-frame" data-ribbon="${esc(cat.en)}" aria-label="${esc(cat.indexLabel)} · ${esc(catTitle)}">
          ${
            hasVideo
              ? `<div class="ls-video-full k-pop" style="--d:90ms">
                   <video class="ls-video-el" controls preload="metadata" ${vSlot.posterSrc ? `poster="${esc(vSlot.posterSrc)}"` : ''} src="${esc(vSlot.videoSrc)}"></video>
                 </div>`
              : `<div class="ls-cat-bumper ${isGoty ? 'is-goty' : ''}">
                   <img class="ls-cat-bumper__trophy k-pop" style="--d:70ms" src="../recap/assets/trophy/tt_00.webp" alt="" decoding="async" />
                   <div class="ls-cat-bumper__en k-pop" style="--d:120ms">${esc(cat.en)}</div>
                   <h2 class="ls-cat-bumper__title">${K.kineticWords(catTitle, 140, 48)}</h2>
                   <div class="ls-cat-bumper__rule k-rule-draw" style="--d:240ms"></div>
                   <p class="ls-cat-bumper__desc k-pop" style="--d:300ms">${esc(cat.description)}</p>
                 </div>`
          }
        </section>`);

      /* ② 긴장 고조 (두구두구두구 효과음 루프 + 후보 라인업 스포트라이트) */
      const tensionCards = rankedItems
        .map((c, idx) => {
          const isMember = cat.type === 'member';
          const ytFb = c.videoId
            ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(c.videoId)}/hqdefault.jpg';}"`
            : '';
          return `
            <div class="ls-tension-card ${isMember ? 'is-member' : ''} k-pop" style="--d:${100 + idx * 55}ms">
              <div class="ls-tension-card__media">
                ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.label)}" loading="lazy" decoding="async"${ytFb} />` : ''}
              </div>
              <span class="ls-tension-card__name">${esc(c.label)}</span>
            </div>`;
        })
        .join('');

      html.push(`
        <section class="slide slide--obsidian ls-tension-slide ${isGoty ? 'is-goty' : ''}" data-act="${actId}" data-time="${baseTime}" data-sfx="drumroll" data-surface="obsidian" data-cut="iris-frame" data-ribbon="" aria-label="${esc(catTitle)} 발표 직전">
          <div class="ls-tension-aura" aria-hidden="true"></div>
          <div class="ls-tension-ring" aria-hidden="true"></div>
          <div class="ls-tension-stage">
            <div class="ls-tension-en k-pop" style="--d:60ms">${esc(cat.en)}</div>
            <h2 class="ls-tension-title">${K.kineticWords(catTitle, 110, 40)}</h2>
            <div class="ls-tension-strip ${rankedItems.length === 5 ? 'is-five' : 'is-six'} ${cat.type === 'member' ? 'is-member' : ''}">${tensionCards}</div>
            <p class="ls-tension-cue k-slam" style="--d:320ms">2026 수상작은—</p>
          </div>
        </section>`);

      /* ③ 최종 수상작 발표 슬라이드 (팡파레 효과음 + 대형 히어로 프레임 + 중앙 정렬) */
      const winner = rankedItems[0] || { label: '수상작 대기', image: '', videoId: '', votes: null, pct: null };
      const winYtFb = winner.videoId
        ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(winner.videoId)}/hqdefault.jpg';}"`
        : '';

      html.push(`
        <section class="slide slide--obsidian-bronze ls-winner-slide ${isGoty ? 'is-goty' : ''}" data-act="${actId}" data-time="${baseTime}" data-sfx="fanfare" data-surface="obsidian" data-cut="slash-gold" data-ribbon="WINNER" aria-label="${esc(catTitle)} 수상작 발표">
          <div class="ls-winner-bloom" aria-hidden="true"></div>
          <div class="ls-winner-stage">
            <div class="ls-winner-media ${cat.type === 'member' ? 'is-member' : ''} k-slam" style="--d:70ms">
              ${winner.image ? `<img src="${esc(winner.image)}" alt="${esc(winner.label)}" decoding="async"${winYtFb} />` : `<div class="ls-rank-card__empty">${iconSvg('trophy')}</div>`}
              <div class="ls-winner-sheen" aria-hidden="true"></div>
            </div>
            <div class="ls-winner-kicker k-pop" style="--d:170ms">
              <i aria-hidden="true"></i>
              <span>WINNER</span>
              <i aria-hidden="true"></i>
            </div>
            <h2 class="ls-winner-name">${K.kineticWords(winner.label, 220, 42)}</h2>
            <p class="ls-winner-cat k-pop" style="--d:330ms">${esc(catTitle)} · ${esc(cat.en)}</p>
          </div>
        </section>`);

      /* ④ 득표율 · 순위 공개 슬라이드 */
      const maxPct = isConfirmed ? Math.max(...rankedItems.map((c) => c.pct || 0), 1) : 100;
      let rankGridHtml = '';

      if (cat.type === 'member') {
        const cols = rankedItems.length === 4 ? 'ls-rank-members--four' : 'ls-rank-members--five';
        const cards = rankedItems
          .map((c, idx) => {
            const isWin = isConfirmed && idx === 0;
            const widthPct = isConfirmed ? Math.max(8, ((c.pct || 0) / maxPct) * 100) : 0;
            return `
              <article class="ls-rank-member ${isWin ? 'is-winner' : ''} k-pop" style="--d:${115 + idx * 55}ms">
                <span class="ls-rank-pill ${isWin ? 'is-winner' : ''}">${isWin ? iconSvg('trophy') : ''}<span>${c.rank}위</span></span>
                <div class="ls-rank-member__avatar">
                  ${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.label)}" loading="lazy" decoding="async" />` : ''}
                </div>
                <h3 class="ls-rank-member__name">${esc(c.label)}</h3>
                <div class="ls-rank-member__stat">
                  <strong>${isConfirmed ? `${c.pct.toFixed(1)}%` : '--.-%'}</strong>
                  ${isConfirmed ? `<span>${fmt(c.votes)}표</span>` : ''}
                </div>
                <div class="ls-rank-bar"><i style="width:${widthPct.toFixed(1)}%;--d:${260 + idx * 65}ms"></i></div>
              </article>`;
          })
          .join('');
        rankGridHtml = `<div class="ls-rank-members ${cols}">${cards}</div>`;
      } else {
        const isFive = rankedItems.length === 5;
        const cards = rankedItems
          .map((c, idx) => {
            const isWin = isConfirmed && idx === 0;
            const widthPct = isConfirmed ? Math.max(6, ((c.pct || 0) / maxPct) * 100) : 0;
            const ytFallback = c.videoId
              ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(c.videoId)}/hqdefault.jpg';}"`
              : '';
            return `
              <article class="ls-rank-card ${isWin ? 'is-winner' : ''} ${!c.image ? 'is-slot' : ''} k-pop" style="--d:${110 + idx * 50}ms">
                <div class="ls-rank-card__media">
                  ${
                    c.image
                      ? `<img src="${esc(c.image)}" alt="${esc(c.label)}" loading="lazy" decoding="async"${ytFallback} />`
                      : `<div class="ls-rank-card__empty">${iconSvg('trophy')}<span>${c.rank}위</span></div>`
                  }
                  <span class="ls-rank-badge ${isWin ? 'is-winner' : ''}">${isWin ? iconSvg('trophy') : ''}<span>${c.rank}위</span></span>
                </div>
                <div class="ls-rank-card__cap">
                  <div class="ls-rank-card__row">
                    <h3 class="ls-rank-card__title">${esc(c.label)}</h3>
                    <div class="ls-rank-card__stat">
                      <strong>${isConfirmed ? `${c.pct.toFixed(1)}%` : '--.-%'}</strong>
                      ${isConfirmed ? `<small>${fmt(c.votes)}표</small>` : ''}
                    </div>
                  </div>
                  <div class="ls-rank-bar"><i style="width:${widthPct.toFixed(1)}%;--d:${250 + idx * 60}ms"></i></div>
                </div>
              </article>`;
          })
          .join('');
        rankGridHtml = `<div class="ls-nom-grid ${isFive ? 'ls-nom-grid--five' : 'ls-nom-grid--six'}">${cards}</div>`;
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
        <section class="slide ${resSurfaceClass}" data-act="${actId}" data-time="${baseTime}" data-slot="${isConfirmed ? 'ready' : 'tbd'}" data-surface="${resDataSurface}" data-cut="${isGoty ? 'slash-gold' : 'split-shear'}" data-ribbon="${esc(cat.en)}" aria-label="${esc(catTitle)} 득표율">
          ${renderHeader(
            K,
            `${catTitle} 득표율`,
            '',
            isConfirmed && rSlot.totalVotes ? `총 ${fmt(rSlot.totalVotes)}표` : ''
          )}
          ${rankGridHtml}
        </section>`);
    }

    function renderRouletteSlide(roundNum, actId) {
      const rInfo = (slots.giveaway && slots.giveaway.rounds && slots.giveaway.rounds[roundNum]) || {
        time: '21:20',
        slots: roundNum === 3 ? 4 : 3,
      };
      const isFinale = roundNum === 3;

      html.push(`
        <section class="slide ${isFinale ? 'slide--obsidian-bronze' : 'slide--obsidian'}" data-act="${actId}" data-time="${esc(rInfo.time)}" data-embed-kind="roulette" data-roulette-round="${roundNum}" data-surface="obsidian" data-cut="slash-gold" data-ribbon="LUCKY DRAW ROUND ${roundNum}" aria-label="럭키드로우 ROUND ${roundNum}">
          ${renderHeader(K, `럭키드로우 ROUND ${roundNum}`, '', `${rInfo.slots}명 추첨`)}
          <div class="ls-embed-stage k-pop" style="--d:120ms" data-roulette-box="${roundNum}"></div>
        </section>`);
    }

    /* 전반 3부문 (01·02·03) + 럭키드로우 ROUND 1 */
    if (categories[0]) renderCategoryPair(categories[0], 'awards-1', '20:48', 'obsidian');
    if (categories[1]) renderCategoryPair(categories[1], 'awards-1', '20:58', 'cream');
    if (categories[2]) renderCategoryPair(categories[2], 'awards-1', '21:08', 'obsidian');
    renderRouletteSlide(1, 'awards-1');

    /* ==================== ACT 4: 후반 3부문 (04·05·06 GOTY) + 럭키드로우 ROUND 2 ==================== */
    if (categories[3]) renderCategoryPair(categories[3], 'awards-2', '21:25', 'bronze');
    if (categories[4]) renderCategoryPair(categories[4], 'awards-2', '21:38', 'cream');
    if (categories[5]) renderCategoryPair(categories[5], 'awards-2', '21:51', 'obsidian');
    renderRouletteSlide(2, 'awards-2');

    /* ==================== ACT 5: Q&A (ASK THE CAST) · 럭키드로우 ROUND 3 · 클로징 ==================== */

    /* S35: 시청자 Q&A */
    const qa = slots.qaSession || { embedUrl: '' };
    const qnaStageUrl = (qa.embedUrl && qa.embedUrl.trim()) || '../qna/?clean=1';

    html.push(`
      <section class="slide slide--obsidian" data-act="finale" data-time="22:10" data-embed-kind="qna" data-qna-src="${esc(qnaStageUrl)}" data-surface="obsidian" data-cut="curtain-up" data-ribbon="ASK THE CAST" aria-label="시청자 Q&A">
        ${renderHeader(K, '시청자 Q&A')}
        <div class="ls-embed-stage k-pop" style="--d:120ms" id="liveQnaStageBox"></div>
      </section>`);

    /* S36: 럭키드로우 ROUND 3 */
    renderRouletteSlide(3, 'finale');

    /* S37: 클로징 — 깔끔하게 '감사합니다!' 단독 배치 */
    html.push(`
      <section class="slide slide--obsidian ls-closing-slide" data-act="finale" data-time="22:28" data-surface="obsidian" data-cut="iris-frame" data-ribbon="" aria-label="클로징">
        <div class="ls-closing-only">
          <h2 class="ls-closing-only__text">${K.kineticWords('감사합니다!', 100, 40)}</h2>
        </div>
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
    iframe.allowFullscreen = true;
    iframe.src = '../roulette/?clean=1';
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

  function activateSlideEmbeds(slide, { prewarmOnly = false } = {}) {
    const overlay = document.getElementById('sharedRouletteOverlay');
    if (!slide) return;
    const kind = slide.dataset.embedKind;

    if (!prewarmOnly && overlay) {
      const showRoulette = kind === 'roulette';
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
      const url = slide.dataset.qnaSrc || '../qna/?clean=1';
      const box = slide.querySelector('#liveQnaStageBox');
      if (!box || box.querySelector('iframe')) return;
      const iframe = document.createElement('iframe');
      iframe.className = 'ls-embed-iframe';
      iframe.allow = 'fullscreen';
      iframe.allowFullscreen = true;
      iframe.src = url;
      iframe.title = '시청자 Q&A';
      iframe.addEventListener('load', () => {
        bindIframeKeyBridge(iframe);
      });
      box.appendChild(iframe);
    }
  }

  function resetEmbedPool() {
    // Keep sharedRouletteIframe mounted across DEMO toggles so it never reloads
  }

  W.LiveShowRenderer = { ACTS, buildFullShow, activateSlideEmbeds, resetEmbedPool };
})(window);
