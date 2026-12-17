/* 발굴단 GOTY 2026 — 통합 본방송 44장 풀 슬라이드 렌더러 (오프닝 · 리캡 15장 · 6부문 시상 · 3회 룰렛 · Q&A · 엔딩) */
(function (W) {
  'use strict';

  const ACTS = [
    { id: 'opening', label: '01 오프닝 · 안내', time: '20:00' },
    { id: 'recap', label: '02 2026 리캡', time: '20:10' },
    { id: 'awards-1', label: '03 시상 전반 · 추첨#1', time: '20:45' },
    { id: 'awards-2', label: '04 시상 후반 · GOTY · 추첨#2', time: '21:25' },
    { id: 'finale', label: '05 Q&A · 추첨#3 · 엔딩', time: '22:10' },
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmt(n) {
    return Number(n).toLocaleString('ko-KR');
  }

  function iconSvg(kind) {
    if (kind === 'trophy') {
      return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v5a6 6 0 0 1-12 0V4Z"/><path d="M6 6H3v2a3 3 0 0 0 3 3"/><path d="M18 6h3v2a3 3 0 0 1-3 3"/><path d="M12 15v5"/><path d="M8 20h8"/></svg>`;
    }
    if (kind === 'play') {
      return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><polygon points="7 5 19 12 7 19 7 5" fill="currentColor" stroke="none"/></svg>`;
    }
    if (kind === 'ext') {
      return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></svg>`;
    }
    if (kind === 'copy') {
      return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    }
    return `<svg class="ls-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.5 2.5"/></svg>`;
  }

  function qrPlaceholderSvg() {
    return `
      <svg class="ls-qr-svg" viewBox="0 0 260 260" role="img" aria-label="QR 코드 등록 슬롯">
        <rect width="260" height="260" rx="8" fill="#0b0a08" />
        <rect x="20" y="20" width="64" height="64" fill="none" stroke="#e5b84b" stroke-width="8" />
        <rect x="38" y="38" width="28" height="28" fill="#e5b84b" />
        <rect x="176" y="20" width="64" height="64" fill="none" stroke="#e5b84b" stroke-width="8" />
        <rect x="194" y="38" width="28" height="28" fill="#e5b84b" />
        <rect x="20" y="176" width="64" height="64" fill="none" stroke="#e5b84b" stroke-width="8" />
        <rect x="38" y="194" width="28" height="28" fill="#e5b84b" />
        <g fill="rgba(229,184,75,0.34)">
          <rect x="104" y="28" width="16" height="16" /><rect x="136" y="28" width="16" height="16" />
          <rect x="104" y="60" width="48" height="16" /><rect x="28" y="104" width="48" height="16" />
          <rect x="184" y="104" width="16" height="48" /><rect x="216" y="120" width="16" height="32" />
          <rect x="104" y="184" width="32" height="16" /><rect x="152" y="184" width="32" height="16" />
          <rect x="184" y="212" width="48" height="20" />
        </g>
        <rect x="90" y="96" width="80" height="68" rx="4" fill="#0b0a08" stroke="#f5d67b" stroke-width="3" stroke-dasharray="7 5" />
        <text x="130" y="136" text-anchor="middle" fill="#f5d67b" font-size="14" font-weight="800" font-family="sans-serif">QR 대기</text>
      </svg>`;
  }

  function waveformCueSvg() {
    const heights = [28, 46, 72, 38, 96, 122, 84, 54, 110, 134, 92, 64, 128, 88, 48, 76, 118, 94, 62, 104, 70, 42, 86, 56, 32];
    const bars = heights
      .map((h, i) => {
        const x = 26 + i * 22;
        const y = 90 - h / 2;
        const hi = i % 4 === 1 || h > 105;
        return `<rect x="${x}" y="${y.toFixed(1)}" width="11" height="${h}" rx="3" fill="${hi ? '#e5b84b' : 'rgba(255,255,255,0.22)'}" />`;
      })
      .join('');
    return `
      <svg class="ls-wave-svg" viewBox="0 0 580 180" aria-hidden="true">
        <line x1="12" y1="90" x2="568" y2="90" stroke="rgba(229,184,75,0.24)" stroke-width="1.5" stroke-dasharray="6 6" />
        ${bars}
      </svg>`;
  }

  function rundownTimelineSvg() {
    const segs = [
      { x: 0, w: 112, t: '20:00', name: '오프닝', dur: '10분', gold: false },
      { x: 120, w: 348, t: '20:10', name: '2026 리캡 결산', dur: '35분', gold: false },
      { x: 476, w: 348, t: '20:45', name: '시상식 전반 3부문', dur: '35분', gold: false },
      { x: 832, w: 132, t: '21:20', name: '추첨 #1', dur: '3명', gold: true },
      { x: 972, w: 392, t: '21:25', name: '시상식 후반 & GOTY', dur: '40분', gold: false, peak: true },
      { x: 1372, w: 132, t: '22:05', name: '추첨 #2', dur: '3명', gold: true },
      { x: 1512, w: 264, t: '22:10', name: 'Q&A · 추첨 #3 · 엔딩', dur: '20분', gold: true },
    ];
    const nodes = segs
      .map((s) => {
        const fill = s.gold ? '#e5b84b' : s.peak ? '#1c170e' : '#131318';
        const stroke = s.gold || s.peak ? '#e5b84b' : 'rgba(255,255,255,0.18)';
        const ink = s.gold ? '#0b0a08' : '#ffffff';
        const subInk = s.gold ? 'rgba(11,10,8,0.78)' : '#e5b84b';
        return `
          <g>
            <rect x="${s.x}" y="38" width="${s.w}" height="156" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="2" />
            <text x="${s.x + 18}" y="74" fill="${subInk}" font-size="19" font-weight="800" font-family="Paperlogy, sans-serif">${s.t}</text>
            <text x="${s.x + 18}" y="118" fill="${ink}" font-size="23" font-weight="800" font-family="Pretendard Variable, sans-serif">${s.name}</text>
            <text x="${s.x + 18}" y="166" fill="${s.gold ? '#0b0a08' : '#b9b8c0'}" font-size="18" font-weight="700" font-family="Pretendard Variable, sans-serif">${s.dur}</text>
          </g>`;
      })
      .join('');
    return `
      <svg class="ls-rundown-svg" viewBox="0 0 1776 214" role="img" aria-label="20:00부터 22:30까지 150분 방송 타임테이블">
        <line x1="0" y1="18" x2="1776" y2="18" stroke="rgba(229,184,75,0.45)" stroke-width="2" />
        <circle cx="6" cy="18" r="6" fill="#e5b84b" />
        <circle cx="1770" cy="18" r="6" fill="#e5b84b" />
        ${nodes}
      </svg>`;
  }

  function renderHeader(K, title, sub, statBig = '', statMeta = '') {
    return `
      <header class="slide-head">
        <div>
          <h2 class="slide-title">${K.kineticWords(title, 45, 34)}</h2>
          ${sub ? `<p class="slide-sub k-pop" style="--d:145ms">${esc(sub)}</p>` : ''}
        </div>
        ${
          statBig
            ? `<div class="slide-head__stat k-slide-r" style="--d:165ms">
                 <div class="slide-head__big">${esc(statBig)}</div>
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
    const memberById = {};
    members.forEach((m) => {
      memberById[m.id] = m;
    });

    const html = [];

    /* ==================== ACT 1: 오프닝 & 진행 안내 (S01 ~ S05) ==================== */

    /* S01 [0-1 오프닝]: 본방송 오프닝 갈라 모뉴먼트 */
    html.push(`
      <section class="slide slide--obsidian" data-act="opening" data-time="20:00" data-surface="obsidian" data-cut="iris-frame" data-ribbon="2026 BALGULDAN GOTY" aria-label="0-1 오프닝">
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
            <div class="s01-meta-strip k-pop" style="--d:350ms">
              <div>2026. 12. 30 (수) <span>· 20:00 – 22:30 LIVE</span></div>
              <div>2026 연간 리캡 <span>· 6개 부문 시상 · 럭키드로우 10명</span></div>
            </div>
          </div>
        </div>
      </section>`);

    /* S02 [0-2 연말 인사]: 출연진 5인 송년 인사 */
    const castRoles = {
      rrumo: { role: 'HOST · 단독 MC', note: '전 부문 진행 · 사전 시상 제작' },
      nohpd: { role: 'PANEL · 프로듀서', note: '채널 총괄 · 레트로 & 패키지' },
      sonyahee: { role: 'PANEL · 고정 패널', note: '6월 합류 · 메가드라이브 & JRPG' },
      weezlo: { role: 'PANEL · 큐레이터', note: '위즐로라이크 선정 · 직접 시상' },
      aesop: { role: 'PANEL · 테크 & 편집', note: '사전 시상 합성 · 생중계 파트너' },
    };
    const castOrder = ['rrumo', 'nohpd', 'sonyahee', 'weezlo', 'aesop'];
    const castCards = castOrder
      .map((id, idx) => {
        const m = memberById[id] || { id, name: id, avatar: 'assets/members/rrumo.png' };
        const meta = castRoles[id] || { role: 'PANEL', note: '' };
        const isHost = id === 'rrumo';
        return `
          <article class="ls-cast-pillar k-pop ${isHost ? 'is-host' : ''}" style="--d:${130 + idx * 55}ms">
            <div class="ls-cast-pillar__stage">
              <img src="../${esc(m.avatar)}" alt="${esc(m.name)}" decoding="async" />
            </div>
            <div class="ls-cast-pillar__body">
              <span class="ls-cast-pillar__role">${esc(meta.role)}</span>
              <h3 class="ls-cast-pillar__name">${esc(m.name)}</h3>
              <p class="ls-cast-pillar__note">${esc(meta.note)}</p>
            </div>
          </article>`;
      })
      .join('');

    html.push(`
      <section class="slide slide--cream" data-act="opening" data-time="20:02" data-surface="cream" data-cut="curtain-up" data-ribbon="YEAR-END GREETINGS 2026" aria-label="0-2 연말 인사 및 출연진">
        ${renderHeader(K, '2026년의 마지막 밤을 여는 연말 인사', '올 한 해 게임발굴단과 함께 달린 스튜디오 5인 완전체 송년 생방송', 'B STUDIO', '5인 라이브 토크 & 시상')}
        <div class="ls-cast-grid">${castCards}</div>
      </section>`);

    /* S03 [0-3 진행 안내 (식순)]: 150분 전체 타임테이블 */
    html.push(`
      <section class="slide slide--obsidian" data-act="opening" data-time="20:04" data-surface="obsidian" data-cut="split-shear" data-ribbon="LIVE RUNDOWN 20:00 - 22:30" aria-label="0-3 진행 안내 (식순)">
        ${renderHeader(K, '오늘 밤 150분 생방송 진행 식순', '20:10 연간 리캡 결산 후 전반·후반 6개 부문 시상과 3회 럭키드로우 교차 진행', '20:00 – 22:30', '총 5파트 · 추첨 3회 10명')}
        <div class="ls-rundown-wrap">
          <div class="ls-rundown-diagram k-pop" style="--d:140ms">${rundownTimelineSvg()}</div>
          <div class="ls-rundown-cols">
            <div class="ls-hairline-col k-pop" style="--d:210ms">
              <div class="ls-hairline-col__time">20:00 – 20:45 · PART 1 &amp; 2</div>
              <h3 class="ls-hairline-col__title">오프닝 &amp; 2026 연간 리캡</h3>
              <ul class="ls-clean-ul">
                <li>20:00 연말 인사 · 당일 럭키드로우 응모 오픈</li>
                <li>20:08 사전 투표 참여 결산 브리핑</li>
                <li>20:10 데이터와 분기별 사건으로 본 2026 리캡 (35분)</li>
              </ul>
            </div>
            <div class="ls-hairline-col ls-hairline-col--gold k-pop" style="--d:270ms">
              <div class="ls-hairline-col__time">20:45 – 22:05 · PART 3 &amp; 4</div>
              <h3 class="ls-hairline-col__title">6개 부문 시상식 &amp; 추첨 #1</h3>
              <ul class="ls-clean-ul">
                <li>20:45 전반 3부문: 올해의 영상 · 리플레이 · 멤버</li>
                <li>21:20 럭키드로우 ROUND 1 실시간 추첨 (3명)</li>
                <li>21:25 후반 3부문: 위즐로라이크 · 멤버스 초이스 · GOTY</li>
              </ul>
            </div>
            <div class="ls-hairline-col k-pop" style="--d:330ms">
              <div class="ls-hairline-col__time">22:05 – 22:30 · PART 5 FINALE</div>
              <h3 class="ls-hairline-col__title">추첨 #2 · Q&amp;A · 피날레 추첨 #3</h3>
              <ul class="ls-clean-ul">
                <li>22:05 럭키드로우 ROUND 2 실시간 추첨 (3명)</li>
                <li>22:10 ASK THE CAST 시청자 사전·현장 Q&amp;A</li>
                <li>22:18 럭키드로우 ROUND 3 (4명 · 1등 경품) 및 엔딩</li>
              </ul>
            </div>
          </div>
        </div>
      </section>`);

    /* S04 [0-4 당일 추첨 링크 & 고정 댓글]: QR + 단축링크 + 고정댓글 복붙 */
    const gw = slots.giveaway;
    const hasFormUrl = Boolean(gw.formShortUrl && gw.formShortUrl.trim());
    const hasQrImg = Boolean(gw.qrImageSrc && gw.qrImageSrc.trim());
    const sponsorTags = (gw.sponsors || []).map((sp) => `<span class="ls-sponsor-chip">${esc(sp)}</span>`).join('');

    html.push(`
      <section class="slide slide--gold" data-act="opening" data-time="20:06" data-slot="${hasFormUrl && hasQrImg ? 'ready' : 'tbd'}" data-surface="gold" data-cut="slash-gold" data-ribbon="LIVE LUCKY DRAW 3-3-4" aria-label="0-4 당일 추첨 링크 및 고정 댓글">
        ${renderHeader(K, '당일 실시간 럭키드로우 응모 안내', '로그인·연락처 수집 없는 단 1문항(유튜브 채팅 닉네임) 응모 · 총 3회 10명 추첨', '3 · 3 · 4 = 10명', '21:20 / 22:05 / 22:18')}
        <div class="ls-giveaway-grid">
          <div class="ls-qr-card k-pop" style="--d:140ms">
            <div class="ls-qr-card__media">
              ${hasQrImg ? `<img src="${esc(gw.qrImageSrc)}" alt="럭키드로우 응모 QR 코드" />` : qrPlaceholderSvg()}
            </div>
            <div class="ls-qr-card__url-box">
              <span class="ls-qr-card__label">단축 응모 링크 ${hasFormUrl ? '' : '· D-1 슬롯 대기'}</span>
              <strong class="ls-qr-card__url">${hasFormUrl ? esc(gw.formShortUrl) : 'forms.gle / [D-1 링크 입력 슬롯]'}</strong>
            </div>
          </div>

          <div class="ls-giveaway-right k-slide-r" style="--d:190ms">
            <div class="ls-pinned-box">
              <div class="ls-pinned-box__head">
                <span>유튜브 실시간 채팅 고정 댓글 안내</span>
                <button type="button" class="ls-copy-btn" data-copy="${esc(gw.pinnedComment)}">${iconSvg('copy')}<span>고정 댓글 복사</span></button>
              </div>
              <p class="ls-pinned-box__text">${esc(gw.pinnedComment)}</p>
            </div>

            <div class="ls-round-trio">
              <div class="ls-round-mini">
                <span class="ls-round-mini__time">21:20 · ROUND 1</span>
                <strong>3명 추첨</strong>
                <p>사인 머그컵 · CDPR 엣지러너 2 · 세가 코드 &amp; 굿즈</p>
              </div>
              <div class="ls-round-mini">
                <span class="ls-round-mini__time">22:05 · ROUND 2</span>
                <strong>3명 추첨</strong>
                <p>세가 실물 패키지+코드 · CFK 게임 한정판</p>
              </div>
              <div class="ls-round-mini ls-round-mini--finale">
                <span class="ls-round-mini__time">22:18 · ROUND 3</span>
                <strong>4명 · 1등 포함</strong>
                <p>한정판 세트 3명 + 마지막 피날레 1등 대형 경품</p>
              </div>
            </div>

            <div class="ls-rule-strip">
              <strong>당첨 확정 규칙:</strong> ${esc(gw.survivalRule)}
              <div class="ls-sponsor-row">${sponsorTags}</div>
            </div>
          </div>
        </div>
      </section>`);

    /* S05 [0-5 이번 투표 참여 결산 (무스포일러)]: 총 투표 참여자 · 부문별 참여 열기 */
    const vo = slots.voteOverview;
    const hasVoterCount = typeof vo.totalVoters === 'number' && vo.totalVoters > 0;
    const hasQaCount = typeof vo.totalQuestions === 'number' && vo.totalQuestions >= 0;
    const turnoutRows = categories
      .map((cat, idx) => {
        const t = (vo.categoryTurnout && vo.categoryTurnout[cat.id]) || {};
        const vCount = typeof t.votes === 'number' ? t.votes : null;
        const pct = hasVoterCount && vCount != null ? Math.min(100, Math.round((vCount / vo.totalVoters) * 100)) : null;
        return `
          <div class="ls-turnout-row k-slide-r" style="--d:${150 + idx * 45}ms">
            <div class="ls-turnout-row__head">
              <span class="ls-turnout-row__idx">${esc(cat.indexLabel)}</span>
              <strong class="ls-turnout-row__name">${esc(cat.homeTitle || cat.title)}</strong>
              <span class="ls-turnout-row__note">${esc(t.note || '')}</span>
              <span class="ls-turnout-row__val">${vCount != null ? `${fmt(vCount)}표 (${pct || 100}%)` : '집계 대기'}</span>
            </div>
            <div class="ls-turnout-row__bar">
              <i style="width:${pct != null ? Math.max(8, pct) : 0}%"></i>
            </div>
          </div>`;
      })
      .join('');

    html.push(`
      <section class="slide slide--obsidian-bronze" data-act="opening" data-time="20:08" data-slot="${hasVoterCount ? 'ready' : 'tbd'}" data-surface="obsidian" data-cut="shutter-vertical" data-ribbon="VOTER TURNOUT OVERVIEW" aria-label="0-5 사전 투표 참여 현황">
        ${renderHeader(K, '사전 투표 참여 결산 브리핑', `${vo.votePeriod} · 후보별 득표율은 각 부문 시상 영상 직후 공개`, hasVoterCount ? `${fmt(vo.totalVoters)}명 참여` : '12.21 마감 집계 슬롯', '시청자 투표 100% 반영')}
        <div class="ls-turnout-grid">
          <div class="ls-turnout-kpis k-pop" style="--d:130ms">
            <div class="ls-kpi-hero">
              <span class="ls-kpi-hero__label">총 투표 참여 인원 (중복 제외)</span>
              <div class="ls-kpi-hero__num">
                ${hasVoterCount ? `${K.createSlotOdometer(vo.totalVoters, { baseDelay: 90, step: 36 })}<small>명</small>` : `<span class="ls-slot-placeholder">집계 대기 슬롯</span>`}
              </div>
            </div>
            <div class="ls-kpi-pair">
              <div class="ls-kpi-sub">
                <span>ASK THE CAST 접수 질문</span>
                <strong>${hasQaCount ? `${fmt(vo.totalQuestions)}건` : '집계 대기'}</strong>
              </div>
              <div class="ls-kpi-sub">
                <span>주관식 GOTY 언급 타이틀</span>
                <strong>${typeof vo.gotyUniqueGames === 'number' ? `${fmt(vo.gotyUniqueGames)}종` : '집계 대기'}</strong>
              </div>
            </div>
            <div class="ls-kpi-callout">
              <strong>관전 포인트</strong>
              <p>${esc(vo.closestMarginNote || '12월 21일 사전 투표 최종 마감 집계 후 최소 표차 접전 부문과 유효 참여 지표 반영 예정')}</p>
            </div>
          </div>
          <div class="ls-turnout-list">${turnoutRows}</div>
        </div>
      </section>`);

    /* ==================== ACT 2: 2026 게임발굴단 리캡 15장 통합 (S06 ~ S20) ==================== */
    if (RB && typeof RB.buildRecapSlidesHtml === 'function') {
      html.push(...RB.buildRecapSlidesHtml());
    }

    /* ==================== ACT 3 & 4 공통 헬퍼: 부문 후보 / 영상 / 결과 인포그래픽 · 룰렛 ==================== */

    /* S21 [0-6 시상 부문 오버뷰]: 6개 시상 부문 공식 라인업 */
    const catMatrixCards = categories
      .map((cat, idx) => {
        const countLabel =
          cat.type === 'member'
            ? '고정 멤버 5인'
            : cat.type === 'open'
              ? '시청자 주관식 결선 TOP 6'
              : `확정 후보 ${(cat.nominees || []).length}선`;
        const partLabel = idx < 3 ? '전반부 (20:45~)' : '후반부 (21:25~)';
        return `
          <article class="ls-cat-tile k-pop ${cat.isGoty ? 'is-goty' : ''}" style="--d:${120 + idx * 50}ms">
            <div class="ls-cat-tile__top">
              <span class="ls-cat-tile__num">${esc(cat.indexLabel)}</span>
              <span class="ls-cat-tile__part">${partLabel}</span>
            </div>
            <h3 class="ls-cat-tile__title">${esc(cat.homeTitle || cat.title)}</h3>
            <p class="ls-cat-tile__desc">${esc(cat.description)}</p>
            <div class="ls-cat-tile__foot">
              <span>${countLabel}</span>
              <strong>${cat.isGoty ? '주관식 100%' : '객관식 100%'}</strong>
            </div>
          </article>`;
      })
      .join('');

    html.push(`
      <section class="slide slide--obsidian" data-act="awards-1" data-time="20:45" data-surface="obsidian" data-cut="iris-frame" data-ribbon="6 OFFICIAL AWARD CATEGORIES" aria-label="0-6 6개 시상 부문 공식 라인업">
        ${renderHeader(K, '2026 게임발굴단 GOTY — 6개 시상 부문 개막', '부문별 사전 시상 영상(2분) 송출 직후 전체 득표율 인포그래픽 공개 및 스튜디오 토크 진행', '100% 시청자 투표', '전반 3부문 · 후반 3부문')}
        <div class="ls-cat-matrix">${catMatrixCards}</div>
      </section>`);

    function renderCategoryTrio(cat, actId, baseTime, surfacePref) {
      const catTitle = cat.homeTitle || cat.title;
      const vSlot = (slots.awardVideos && slots.awardVideos[cat.id]) || {};
      const rSlot = (slots.awardResults && slots.awardResults[cat.id]) || {};
      const hasVideo = Boolean(vSlot.videoSrc && vSlot.videoSrc.trim());
      const isGoty = Boolean(cat.isGoty);

      /* 1) 부문 소개 & 후보 라인업 슬라이드 */
      let nomineesBodyHtml = '';
      let nomSlotState = 'ready';

      if (cat.type === 'member') {
        const cards = members
          .map(
            (m, i) => `
            <article class="ls-nom-member k-pop" style="--d:${130 + i * 55}ms">
              <div class="ls-nom-member__avatar"><img src="../${esc(m.avatar)}" alt="${esc(m.name)}" loading="lazy" decoding="async" /></div>
              <h3 class="ls-nom-member__name">${esc(m.name)}</h3>
            </article>`
          )
          .join('');
        nomineesBodyHtml = `<div class="ls-nom-members-row">${cards}</div>`;
      } else if (isGoty) {
        const gotyList = Array.isArray(slots.gotyNominees) && slots.gotyNominees.length ? slots.gotyNominees : null;
        nomSlotState = gotyList ? 'ready' : 'tbd';
        const items =
          gotyList ||
          Array.from({ length: 6 }, (_, i) => ({
            code: String(i + 1).padStart(2, '0'),
            title: `주관식 최다 득표 결선 후보 #${i + 1}`,
            studio: '12.21 투표 마감 후 집계 반영 슬롯',
            image: '',
            isPlaceholder: true,
          }));
        const cards = items
          .map(
            (n, i) => `
            <article class="ls-nom-card ls-nom-card--goty k-pop ${n.isPlaceholder ? 'is-slot' : ''}" style="--d:${120 + i * 50}ms">
              <div class="ls-nom-card__media">
                ${
                  n.image
                    ? `<img src="${esc(n.image)}" alt="${esc(n.title)}" loading="lazy" decoding="async" />`
                    : `<div class="ls-nom-card__empty">${iconSvg('trophy')}<span>TOP ${esc(n.code || String(i + 1))}</span></div>`
                }
              </div>
              <div class="ls-nom-card__cap">
                <h3 class="ls-nom-card__title">${esc(n.title)}</h3>
                <span class="ls-nom-card__sub">${esc(n.studio || '')}</span>
              </div>
            </article>`
          )
          .join('');
        nomineesBodyHtml = `<div class="ls-nom-grid ls-nom-grid--six">${cards}</div>`;
      } else {
        const noms = cat.nominees || [];
        const isFive = noms.length === 5;
        const cards = noms
          .map((n, i) => {
            const picker = n.pickerId && memberById[n.pickerId] ? memberById[n.pickerId] : null;
            const ytFallback = n.videoId ? ` onerror="if(this.src.indexOf('maxresdefault')!==-1){this.src='https://i.ytimg.com/vi/${esc(n.videoId)}/hqdefault.jpg';}"` : '';
            return `
              <article class="ls-nom-card k-pop" style="--d:${115 + i * 48}ms">
                <div class="ls-nom-card__media">
                  <img src="${esc(n.image)}" alt="${esc(n.title)}" loading="lazy" decoding="async"${ytFallback} />
                  ${
                    picker
                      ? `<span class="ls-nom-card__picker"><img src="../${esc(picker.avatar)}" alt="" />${esc(picker.name)} 추천</span>`
                      : ''
                  }
                </div>
                <div class="ls-nom-card__cap">
                  <h3 class="ls-nom-card__title">${esc(n.title)}</h3>
                  <span class="ls-nom-card__sub">${esc(n.studio || '')}</span>
                </div>
              </article>`;
          })
          .join('');
        nomineesBodyHtml = `<div class="ls-nom-grid ${isFive ? 'ls-nom-grid--five' : 'ls-nom-grid--six'}">${cards}</div>`;
      }

      const nomSurfaceClass =
        surfacePref === 'cream' ? 'slide--cream' : surfacePref === 'bronze' ? 'slide--obsidian-bronze' : 'slide--obsidian';
      const nomDataSurface = surfacePref === 'cream' ? 'cream' : 'obsidian';

      html.push(`
        <section class="slide ${nomSurfaceClass}" data-act="${actId}" data-time="${baseTime}" data-slot="${nomSlotState}" data-surface="${nomDataSurface}" data-cut="split-shear" data-ribbon="${esc(cat.en)}" aria-label="부문 ${esc(cat.indexLabel)} 후보 · ${esc(catTitle)}">
          ${renderHeader(
            K,
            `${cat.indexLabel} · ${catTitle} 후보 라인업`,
            cat.description,
            cat.en,
            isGoty ? '시청자 주관식 집계 결선' : `최종 후보 ${cat.type === 'member' ? 5 : (cat.nominees || []).length}선`
          )}
          ${nomineesBodyHtml}
        </section>`);

      /* 2) [0-7] 사전 시상 영상 송출 스테이지 */
      html.push(`
        <section class="slide slide--obsidian" data-act="${actId}" data-time="${baseTime}" data-slot="${hasVideo ? 'ready' : 'tbd'}" data-surface="obsidian" data-cut="iris-frame" data-ribbon="${esc(cat.en)} AWARD VIDEO" aria-label="부문 ${esc(cat.indexLabel)} 시상 영상 · ${esc(catTitle)}">
          ${renderHeader(K, `${catTitle} — 사전 시상 영상 송출`, vSlot.presenter || '사전 제작 시상 영상 풀스크린 송출', vSlot.runtime || '약 2분 10초', 'OBS FULLSCREEN CUE')}
          <div class="ls-video-stage k-pop" style="--d:130ms">
            ${
              hasVideo
                ? `<div class="ls-video-player-wrap">
                     <video class="ls-video-el" controls preload="metadata" ${vSlot.posterSrc ? `poster="${esc(vSlot.posterSrc)}"` : ''} src="${esc(vSlot.videoSrc)}"></video>
                   </div>`
                : `<div class="ls-video-cue ${isGoty ? 'is-goty' : ''}">
                     <div class="ls-video-cue__badge">${iconSvg('play')}<span>PRE-RECORDED AWARD FILM STAGE</span></div>
                     <h3 class="ls-video-cue__title">${esc(catTitle)} 수상작 발표 영상</h3>
                     ${waveformCueSvg()}
                     <div class="ls-video-cue__meta">
                       <span>나레이션 · 호명: ${esc(vSlot.presenter || '루모 기본 호명')}</span>
                       <span>·</span>
                       <span>${esc(vSlot.cueNote || '사전 제작 시상 영상 풀스크린 송출 후 결과 화면으로 복귀')}</span>
                     </div>
                   </div>`
            }
          </div>
        </section>`);

      /* 3) [0-8] 수상 결과 & 득표율 인포그래픽 슬라이드 */
      const isConfirmed = Boolean(rSlot.confirmed && Array.isArray(rSlot.rankings) && rSlot.rankings.length);
      let baseCandidates = [];
      if (isConfirmed) {
        const sumV =
          Number(rSlot.totalVotes) ||
          rSlot.rankings.reduce((acc, item) => acc + (Number(item.votes) || 0), 0) ||
          1;
        baseCandidates = rSlot.rankings.map((item, i) => {
          const votes = Number(item.votes) || 0;
          const pct = typeof item.pct === 'number' ? item.pct : Number(((votes / sumV) * 100).toFixed(1));
          return {
            rank: i + 1,
            label: item.label,
            votes,
            pct,
            sub: item.sub || '',
            image: item.image || '',
          };
        });
      } else if (cat.type === 'member') {
        baseCandidates = members.map((m, i) => ({ rank: i + 1, label: m.name, votes: null, pct: null, image: '../' + m.avatar }));
      } else if (Array.isArray(cat.nominees) && cat.nominees.length) {
        baseCandidates = cat.nominees.map((n, i) => ({ rank: i + 1, label: n.title, votes: null, pct: null, image: n.image }));
      } else {
        baseCandidates = Array.from({ length: 6 }, (_, i) => ({
          rank: i + 1,
          label: `주관식 GOTY 상위 득표작 #${i + 1}`,
          votes: null,
          pct: null,
          image: '',
        }));
      }

      const maxPct = isConfirmed ? Math.max(...baseCandidates.map((c) => c.pct || 0), 1) : 100;
      const barRowsHtml = baseCandidates
        .map((c, idx) => {
          const widthPct = isConfirmed ? Math.max(5, ((c.pct || 0) / maxPct) * 100) : 0;
          return `
            <div class="ls-bar-row ${isConfirmed && idx === 0 ? 'is-winner' : ''} k-slide-r" style="--d:${140 + idx * 45}ms">
              <div class="ls-bar-row__top">
                <span class="ls-bar-row__rank">${isConfirmed ? `${c.rank}위` : `후보 ${String(idx + 1).padStart(2, '0')}`}</span>
                <strong class="ls-bar-row__label">${esc(c.label)}</strong>
                <span class="ls-bar-row__stats">${isConfirmed ? `<b>${c.pct.toFixed(1)}%</b> (${fmt(c.votes)}표)` : '집계 대기 (--.-%)'}</span>
              </div>
              <div class="ls-bar-row__track">
                <i style="width:${widthPct.toFixed(1)}%"></i>
              </div>
            </div>`;
        })
        .join('');

      const topWinner = isConfirmed ? baseCandidates[0] : null;
      const winImg = (rSlot && rSlot.winnerImage) || (topWinner && topWinner.image) || '';
      const isPixelMember = cat.type === 'member';
      const quotesHtml =
        isGoty && Array.isArray(rSlot.voterQuotes) && rSlot.voterQuotes.length
          ? `<div class="ls-goty-quotes">${rSlot.voterQuotes.slice(0, 2).map((q) => `<p>“${esc(q)}”</p>`).join('')}</div>`
          : '';

      const resSurfaceClass =
        isGoty || cat.id === 'member-of-the-year'
          ? 'slide--gold'
          : surfacePref === 'cream'
            ? 'slide--cream'
            : 'slide--obsidian-bronze';
      const resDataSurface =
        isGoty || cat.id === 'member-of-the-year' ? 'gold' : surfacePref === 'cream' ? 'cream' : 'obsidian';

      html.push(`
        <section class="slide ${resSurfaceClass}" data-act="${actId}" data-time="${baseTime}" data-slot="${isConfirmed ? 'ready' : 'tbd'}" data-surface="${resDataSurface}" data-cut="${isGoty ? 'slash-gold' : 'curtain-up'}" data-ribbon="${esc(cat.en)} RESULTS" aria-label="부문 ${esc(cat.indexLabel)} 결과 인포그래픽 · ${esc(catTitle)}">
          ${renderHeader(
            K,
            `${catTitle} — 최종 수상 결과 및 득표율`,
            isConfirmed
              ? rSlot.highlightNote || `총 ${fmt(rSlot.totalVotes || 0)}표 집계 완료 · 시청자 투표 100%`
              : '사전 투표 최종 집계 마감 후 본방송에서 후보별 득표율 및 순위 공개',
            isConfirmed && rSlot.totalVotes ? `총 ${fmt(rSlot.totalVotes)}표` : '최종 집계 대기',
            cat.en
          )}
          <div class="ls-result-grid">
            <article class="ls-winner-card k-pop ${isConfirmed ? 'is-confirmed' : 'is-pending'} ${isPixelMember ? 'is-pixel' : ''}" data-slot-key="awardResults.${esc(cat.id)}" style="--d:125ms">
              <div class="ls-winner-card__head">
                ${iconSvg('trophy')}
                <span>${isGoty ? '2026 GAME OF THE YEAR WINNER' : `${esc(cat.en)} WINNER`}</span>
              </div>
              <div class="ls-winner-card__media">
                ${
                  isConfirmed && winImg
                    ? `<img src="${esc(winImg)}" alt="${esc(rSlot.winnerLabel || topWinner.label)}" loading="lazy" decoding="async" />`
                    : `<div class="ls-winner-card__slot">
                         <img class="ls-winner-card__trophy" src="../recap/assets/trophy/tt_00.webp" alt="" />
                         <span>최종 수상작 공개 대기</span>
                       </div>`
                }
              </div>
              <div class="ls-winner-card__body">
                <h3 class="ls-winner-card__title">${isConfirmed ? esc(rSlot.winnerLabel || topWinner.label) : '수상작 집계 대기'}</h3>
                <p class="ls-winner-card__sub">${isConfirmed ? esc(rSlot.winnerSub || `${topWinner.pct.toFixed(1)}% · ${fmt(topWinner.votes)}표 획득`) : '12. 21 투표 마감 후 최종 확정'}</p>
                ${
                  isConfirmed && topWinner
                    ? `<div class="ls-winner-card__kpi"><strong>${topWinner.pct.toFixed(1)}%</strong><span>최종 1위 득표율 (${fmt(topWinner.votes)}표)</span></div>`
                    : ''
                }
                ${quotesHtml}
              </div>
            </article>

            <div class="ls-bars-panel">
              <div class="ls-bars-panel__list">${barRowsHtml}</div>
            </div>
          </div>
        </section>`);
    }

    function renderRouletteSlide(roundNum, actId) {
      const rInfo = (slots.giveaway && slots.giveaway.rounds && slots.giveaway.rounds[roundNum]) || {
        time: '21:20',
        timing: '',
        slots: 3,
        tierLabel: `ROUND ${roundNum}`,
        items: [],
      };
      const isFinale = roundNum === 3;
      const itemLis = (rInfo.items || []).map((it) => `<li>${esc(it)}</li>`).join('');

      html.push(`
        <section class="slide ${isFinale ? 'slide--obsidian-bronze' : 'slide--obsidian'}" data-act="${actId}" data-time="${esc(rInfo.time)}" data-roulette-round="${roundNum}" data-surface="obsidian" data-cut="slash-gold" data-ribbon="LUCKY DRAW ROUND ${roundNum}" aria-label="0-9 럭키드로우 ROUND ${roundNum}">
          ${renderHeader(
            K,
            `실시간 럭키드로우 — ${rInfo.tierLabel}`,
            `${rInfo.timing} · 기당첨자 및 노쇼 닉네임 자동 중복 배제`,
            `${rInfo.slots}명 추첨`,
            `${rInfo.time} LIVE DRAW`
          )}
          <div class="ls-roulette-grid">
            <aside class="ls-roulette-info k-pop" style="--d:130ms">
              <div class="ls-roulette-info__box">
                <span class="ls-roulette-info__kicker">배정 경품 라인업</span>
                <ul class="ls-clean-ul">${itemLis}</ul>
              </div>
              <div class="ls-roulette-info__rule">
                <strong>60초 실시간 생존 인증</strong>
                <p>호명 후 60초 이내 유튜브 채팅 미응답 시 슬롯 우상단 재추첨 실행</p>
              </div>
              <div class="ls-roulette-actions">
                <button type="button" class="ls-btn ls-btn--gold" data-mount-roulette="${roundNum}">${iconSvg('play')}<span>슬라이드 내 룰렛 가동</span></button>
                <a class="ls-btn ls-btn--ghost" href="../roulette/?clean=1" target="_blank" rel="noopener">${iconSvg('ext')}<span>새 창으로 열기</span></a>
              </div>
            </aside>

            <div class="ls-roulette-stage k-slide-r" style="--d:175ms" data-roulette-box="${roundNum}">
              <div class="ls-roulette-placeholder">
                <img src="../recap/assets/brand/logo.webp" alt="게임발굴단" />
                <h3>MINI ROULETTE · ROUND ${roundNum} (${rInfo.slots}명)</h3>
                <p>좌측 [슬라이드 내 룰렛 가동] 클릭 시 이 프레임 안에서 즉시 추첨기가 실행되며 ROUND ${roundNum} 탭으로 자동 동기화됨</p>
              </div>
            </div>
          </div>
        </section>`);
    }

    /* ==================== ACT 3: 전반 3부문 (01·02·03) + 럭키드로우 #1 ==================== */
    if (categories[0]) renderCategoryTrio(categories[0], 'awards-1', '20:47', 'obsidian');
    if (categories[1]) renderCategoryTrio(categories[1], 'awards-1', '20:58', 'cream');
    if (categories[2]) renderCategoryTrio(categories[2], 'awards-1', '21:09', 'obsidian');
    renderRouletteSlide(1, 'awards-1');

    /* ==================== ACT 4: 후반 3부문 (04·05·06 GOTY) + 럭키드로우 #2 ==================== */
    if (categories[3]) renderCategoryTrio(categories[3], 'awards-2', '21:25', 'bronze');
    if (categories[4]) renderCategoryTrio(categories[4], 'awards-2', '21:38', 'cream');
    if (categories[5]) renderCategoryTrio(categories[5], 'awards-2', '21:51', 'obsidian');
    renderRouletteSlide(2, 'awards-2');

    /* ==================== ACT 5: Q&A (ASK THE CAST) · 럭키드로우 #3 · 엔딩 ==================== */

    /* S42 [0-10 Q&A]: ASK THE CAST 시청자 질문 보드 (/qna/ 실시간 앱 직결 + 슬롯 호환) */
    const qa = slots.qaSession || { embedUrl: '', questions: [] };
    const qnaStageUrl = (qa.embedUrl && qa.embedUrl.trim()) || '../qna/?clean=1';

    html.push(`
      <section class="slide slide--obsidian" data-act="finale" data-time="22:10" data-surface="obsidian" data-cut="curtain-up" data-ribbon="ASK THE CAST LIVE Q&A" aria-label="0-10 ASK THE CAST Q&A">
        ${renderHeader(K, 'ASK THE CAST — 시청자 Q&A', '사전 투표 수합 질문(구글 시트 연동) 및 유튜브 실시간 채팅 소통 · 보조 모니터 리모컨 제어 지원', 'LIVE Q&A', '22:10 소통 코너')}
        <div class="ls-roulette-grid">
          <aside class="ls-roulette-info k-pop" style="--d:130ms">
            <div class="ls-roulette-info__box">
              <span class="ls-roulette-info__kicker">Q&amp;A 진행 가이드</span>
              <ul class="ls-clean-ul">
                <li>대상별 질문 분류: 발굴단 전체 · 루모 · 노피디 · 손야희 · 위즐로 · 이솝</li>
                <li>구글 시트 실시간 질문 동기화 및 현장 채팅 질문 즉시 송출</li>
                <li>질문 진행 중 구글폼 럭키드로우 응모 최종 마감 전환</li>
              </ul>
            </div>
            <div class="ls-roulette-actions">
              <button type="button" class="ls-btn ls-btn--gold" data-mount-qna="${esc(qnaStageUrl)}">${iconSvg('play')}<span>슬라이드 내 Q&amp;A 보드 가동</span></button>
              <a class="ls-btn ls-btn--ghost" href="../qna/?clean=1" target="_blank" rel="noopener">${iconSvg('ext')}<span>Q&amp;A 스테이지 새 창</span></a>
              <a class="ls-btn ls-btn--ghost" href="../qna/?dock=1" target="_blank" rel="noopener">${iconSvg('ext')}<span>오퍼레이터 리모컨 독 열기</span></a>
            </div>
          </aside>

          <div class="ls-roulette-stage k-slide-r" style="--d:175ms" id="liveQnaStageBox">
            <div class="ls-roulette-placeholder">
              <img src="../recap/assets/brand/logo.webp" alt="게임발굴단" />
              <h3>ASK THE CAST · LIVE Q&amp;A STAGE</h3>
              <p>좌측 [슬라이드 내 Q&amp;A 보드 가동] 클릭 시 /qna/ 실시간 질문 스테이지가 이 프레임 안에서 바로 실행되며, 보조 모니터 리모컨 독(?dock=1)과 실시간 연동됨</p>
            </div>
          </div>
        </div>
      </section>`);

    /* S43 [0-9 럭키드로우 ROUND 3 FINALE · 4명 (1등 포함)] */
    renderRouletteSlide(3, 'finale');

    /* S44 [0-11 엔딩]: 2026 송년 피날레 & 크레딧 */
    html.push(`
      <section class="slide slide--obsidian" data-act="finale" data-time="22:27" data-surface="obsidian" data-cut="iris-frame" data-ribbon="THANK YOU 2026 · HELLO 2027" aria-label="0-11 엔딩 피날레">
        <div class="s01-grid">
          <div class="s01-trophy-stage k-pop" style="--d:60ms">
            <div class="s01-trophy-aura" aria-hidden="true"></div>
            <div class="s01-crosshair" aria-hidden="true"></div>
            <div class="s01-sheen" aria-hidden="true"></div>
            <img class="s01-trophy-img" src="../recap/assets/trophy/tt_00.webp" alt="발굴단 GOTY 골드 트로피" loading="lazy" decoding="async" />
          </div>
          <div class="ls-ending-lockup">
            <img class="s01-logo k-pop" style="--d:70ms" src="../recap/assets/brand/logo.webp" alt="게임발굴단" loading="lazy" decoding="async" />
            <div class="ls-ending-kicker k-pop" style="--d:110ms">GOODBYE 2026 · SEE YOU IN 2027</div>
            <h2 class="ls-ending-title">${K.kineticWords('올 한 해 함께해주신\n모든 발굴단원께 감사함', 150, 44)}</h2>
            <div class="s01-rule k-rule-draw" style="--d:280ms"></div>
            <div class="ls-ending-credits k-pop" style="--d:340ms">
              <div><span>HOST &amp; SYSTEM</span><strong>루모</strong></div>
              <div><span>CAST</span><strong>노피디 · 손야희 · 위즐로 · 이솝</strong></div>
              <div><span>PRIZE PARTNERS</span><strong>CFK · SEGA · CDPR · 게임발굴단</strong></div>
            </div>
          </div>
        </div>
      </section>`);

    deckEl.innerHTML = html.join('');
    if (RB && typeof RB.bindRecapWidgets === 'function') {
      RB.bindRecapWidgets();
    }
    bindShowWidgets(slots);
  }

  function bindShowWidgets(slots) {
    /* 1. 고정 댓글 클립보드 복사 */
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const text = btn.getAttribute('data-copy') || '';
        const span = btn.querySelector('span');
        try {
          await navigator.clipboard.writeText(text);
          if (span) span.textContent = '복사 완료';
        } catch (_) {
          if (span) span.textContent = '수동 복사 필요';
        }
        setTimeout(() => {
          if (span) span.textContent = '고정 댓글 복사';
        }, 2000);
      });
    });

    /* 2. 슬라이드 내 미니 룰렛 지연 마운트 + 라운드 자동 동기화 */
    document.querySelectorAll('[data-mount-roulette]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const roundNum = Number(btn.getAttribute('data-mount-roulette')) || 1;
        const box = document.querySelector(`[data-roulette-box="${roundNum}"]`);
        if (!box) return;
        const existing = box.querySelector('iframe');
        if (existing) {
          try {
            existing.contentWindow?.ROULETTE_APP?.switchRound(roundNum);
          } catch (_) {}
          return;
        }
        const iframe = document.createElement('iframe');
        iframe.className = 'ls-roulette-iframe';
        iframe.src = '../roulette/?clean=1';
        iframe.title = `발굴단 GOTY 미니 룰렛 ROUND ${roundNum}`;
        iframe.addEventListener('load', () => {
          try {
            iframe.contentWindow?.ROULETTE_APP?.switchRound(roundNum);
          } catch (_) {}
        });
        box.innerHTML = '';
        box.appendChild(iframe);
        const span = btn.querySelector('span');
        if (span) span.textContent = `ROUND ${roundNum} 동기화됨`;
      });
    });

    /* 3. 슬라이드 내 ASK THE CAST (/qna/) 지연 마운트 */
    document.querySelectorAll('[data-mount-qna]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const url = btn.getAttribute('data-mount-qna') || '../qna/?clean=1';
        const box = document.getElementById('liveQnaStageBox');
        if (!box || box.querySelector('iframe')) return;
        const iframe = document.createElement('iframe');
        iframe.className = 'ls-roulette-iframe';
        iframe.src = url;
        iframe.title = '발굴단 GOTY ASK THE CAST Q&A 스테이지';
        box.innerHTML = '';
        box.appendChild(iframe);
        const span = btn.querySelector('span');
        if (span) span.textContent = 'Q&A 스테이지 실행 중';
      });
    });
  }

  W.LiveShowRenderer = { ACTS, buildFullShow };
})(window);
