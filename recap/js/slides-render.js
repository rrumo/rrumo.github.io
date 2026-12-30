/* 발굴단 GOTY 2026 리캡 — Unified Single-Source 15-Slide Broadcast Renderer
   Shared by BOTH standalone /recap/ and integrated /live/ (Zero Duplicate Fork!) */
(function (W) {
  'use strict';

  function fmt(n) {
    return Number(n).toLocaleString('ko-KR');
  }

  function nl2br(str) {
    return String(str || '').replace(/\n/g, '<br />');
  }

  function plain(str) {
    return String(str || '').replace(/\n/g, ' ');
  }

  function resolveAsset(rel, prefix) {
    if (!rel) return '';
    if (/^(https?:|data:|\.\.\/)/i.test(rel)) return rel;
    return (prefix || '') + String(rel).replace(/^\.?\//, '');
  }

  function pixelAvatarSvg(kind) {
    if (kind === 'mono') {
      return `
        <svg class="s15-pixel-svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <rect width="16" height="16" fill="#000000" />
          <rect x="4" y="2" width="8" height="2" fill="#e5b84b" />
          <rect x="3" y="3" width="2" height="4" fill="#e5b84b" />
          <rect x="11" y="3" width="2" height="4" fill="#e5b84b" />
          <rect x="2" y="7" width="3" height="5" fill="#f3d684" />
          <rect x="11" y="7" width="3" height="5" fill="#f3d684" />
          <rect x="5" y="8" width="1" height="3" fill="#b88920" />
          <rect x="10" y="8" width="1" height="3" fill="#b88920" />
          <rect x="7" y="6" width="2" height="5" fill="#f4efe6" />
          <rect x="9" y="6" width="2" height="1" fill="#f4efe6" />
          <rect x="6" y="10" width="2" height="2" fill="#f4efe6" />
          <rect x="5" y="13" width="6" height="1" fill="#6b5626" />
        </svg>`;
    }
    if (kind === 'ezio') {
      return `
        <svg class="s15-pixel-svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <rect width="16" height="16" fill="#000000" />
          <rect x="6" y="2" width="4" height="2" fill="#f4efe6" />
          <rect x="4" y="4" width="8" height="2" fill="#f4efe6" />
          <rect x="3" y="6" width="10" height="4" fill="#e4ddd0" />
          <rect x="5" y="6" width="6" height="3" fill="#18161a" />
          <rect x="6" y="7" width="1" height="1" fill="#f3d684" />
          <rect x="9" y="7" width="1" height="1" fill="#f3d684" />
          <rect x="7" y="5" width="2" height="2" fill="#f4efe6" />
          <rect x="4" y="10" width="8" height="4" fill="#f4efe6" />
          <rect x="7" y="10" width="2" height="4" fill="#c83e37" />
          <rect x="6" y="11" width="4" height="1" fill="#e5b84b" />
        </svg>`;
    }
    return `
      <svg class="s15-pixel-svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="16" height="16" fill="#000000" />
        <rect x="4" y="2" width="2" height="5" fill="#f4efe6" />
        <rect x="10" y="2" width="2" height="5" fill="#f4efe6" />
        <rect x="5" y="3" width="1" height="3" fill="#e89a8d" />
        <rect x="10" y="3" width="1" height="3" fill="#e89a8d" />
        <rect x="3" y="7" width="10" height="6" fill="#f4efe6" />
        <rect x="4" y="13" width="8" height="1" fill="#dcd3c4" />
        <rect x="5" y="9" width="1" height="2" fill="#171614" />
        <rect x="10" y="9" width="1" height="2" fill="#171614" />
        <rect x="4" y="11" width="1" height="1" fill="#e89a8d" />
        <rect x="11" y="11" width="1" height="1" fill="#e89a8d" />
        <rect x="7" y="11" width="2" height="1" fill="#e5b84b" />
      </svg>`;
  }

  function buildSlidesHtml({ assetPrefix = '', mode = 'standalone' } = {}) {
    const D = W.RECAP_2026;
    const K = W.RecapKinetic;
    if (!D || !K) return [];

    const isLive = mode === 'live';
    const actAttr = isLive ? ' data-act="recap"' : '';
    const asset = (p) => resolveAsset(p, assetPrefix);

    function renderHead(title, sub = '', statBig = '', statMeta = '') {
      return `
        <header class="slide-head">
          <div>
            <h2 class="slide-title">${K.kineticWords(title, 40, 32)}</h2>
            ${sub ? `<p class="slide-sub k-pop" style="--d:135ms">${nl2br(sub)}</p>` : ''}
          </div>
          ${
            statBig
              ? `<div class="slide-head__stat k-slide-r" style="--d:155ms">
                   <div class="slide-head__big">${statBig}</div>
                   ${statMeta ? `<div class="slide-head__meta">${statMeta}</div>` : ''}
                 </div>`
              : ''
          }
        </header>`;
    }

    const html = [];

    /* R01: 리캡 오프닝 — 2026 하이라이트 콘택트 월 + 에디토리얼 록업 (S01 트로피 커버와 완전 분리!) */
    const mosaicItems = (D.meta.openerMosaic || [])
      .map(
        (m, idx) => `
        <figure class="r01-mosaic__tile k-pop" style="--d:${110 + idx * 55}ms">
          <img src="${asset(m.src)}" alt="${m.alt}" loading="eager" decoding="async" />
        </figure>`
      )
      .join('');

    html.push(`
      <section class="slide slide--obsidian-bronze"${actAttr} data-time="20:10" data-surface="obsidian" data-cut="slash-gold" data-ribbon="BALGULDAN 2026 RECAP" aria-label="2026 리캡 오프닝">
        <div class="r01-grid">
          <div class="r01-lockup">
            <div class="r01-kicker k-pop" style="--d:60ms">2026 연말 결산 · 360일의 기록</div>
            <div class="r01-year k-slam" style="--d:105ms">2026</div>
            <h2 class="r01-title">${K.kineticWords('게임발굴단 리캡', 165, 48)}</h2>
            <div class="r01-rule k-rule-draw" style="--d:250ms"></div>
            <div class="r01-stats k-pop" style="--d:310ms">
              <div class="r01-stat"><strong>${D.volume.publicCount}편</strong><span>연간 공개 영상</span></div>
              <div class="r01-stat"><strong>${D.volume.publicHours}시간</strong><span>누적 재생 분량</span></div>
              <div class="r01-stat"><strong>${Math.round(D.heroViews.views2026 / 10000)}만</strong><span>연간 조회수 (${D.heroViews.yoyPct})</span></div>
            </div>
          </div>
          <div class="r01-mosaic" aria-label="2026년 게임발굴단 주요 장면">${mosaicItems}</div>
        </div>
      </section>`);

    /* R02: 연간 채널 조회수 7,481,272회 (상단 좌우 균형 + 깔끔한 막대 비교 + 대형 4대 지표) */
    html.push(`
      <section class="slide slide--gold"${actAttr} data-time="20:12" data-surface="gold" data-cut="slash-gold" data-ribbon="${fmt(D.heroViews.views2026)} VIEWS" aria-label="리캡 · 연간 채널 조회수">
        <div class="s02-wrap">
          <div class="s02-top-grid">
            <div class="s02-top-left">
              <div class="s02-hero-num-row">
                <div class="s02-odo">${K.createSlotOdometer(D.heroViews.views2026, { baseDelay: 70, step: 30 })}</div>
                <span class="s02-unit k-slam" style="--d:250ms">회</span>
              </div>
              <h2 class="s02-headline">${K.kineticWords('2026 연간 채널 총 조회수', 140, 28)}</h2>
              <p class="analogy-note analogy-note--on-gold k-pop" style="--d:220ms">${D.heroViews.viewsAnalogy}</p>
            </div>
            <div class="s02-yoy-block k-slide-r" style="--d:170ms">
              <div class="s02-yoy-pct">${D.heroViews.yoyPct}</div>
              <div class="s02-yoy-delta">전년 대비 ${D.heroViews.deltaViews}</div>
            </div>
          </div>

          <div class="s02-compare k-pop" style="--d:230ms">
            <div class="s02-bar-row">
              <div class="s02-bar-year">2026</div>
              <div class="s02-bar-track">
                <div class="s02-bar-fill s02-bar-fill--2026" style="--d:190ms">
                  <span>${fmt(D.heroViews.views2026)}회</span>
                  <span>${D.heroViews.yoyPct}</span>
                </div>
              </div>
            </div>
            <div class="s02-bar-row">
              <div class="s02-bar-year">2025</div>
              <div class="s02-bar-track">
                <div class="s02-bar-fill s02-bar-fill--2025" style="--d:290ms">
                  <span>${fmt(D.heroViews.views2025)}회</span>
                </div>
                <span class="s02-bar-outside-meta">동일 361일 기준</span>
              </div>
            </div>
          </div>

          <div class="s02-ledger">
            <div class="s02-stat k-pop" style="--d:210ms"><div class="s02-stat__val">${D.heroViews.impressions}</div><div class="s02-stat__label">연간 썸네일 노출</div></div>
            <div class="s02-stat k-pop" style="--d:255ms"><div class="s02-stat__val">${D.heroViews.watchHours}</div><div class="s02-stat__label">누적 시청 시간</div></div>
            <div class="s02-stat k-pop" style="--d:300ms"><div class="s02-stat__val">${D.heroViews.likes}</div><div class="s02-stat__label">누적 좋아요</div></div>
            <div class="s02-stat k-pop" style="--d:345ms"><div class="s02-stat__val">${D.heroViews.peakDayViews}</div><div class="s02-stat__label">일일 최고 조회수 (09. 17)</div></div>
          </div>
        </div>
      </section>`);

    /* R03: 제작 편수와 분량 (무중복·무박스 헤어라인 비율 매트릭스) */
    const fmtRows = D.volume.formats
      .map(
        (f, i) => `
        <button type="button" class="s03-row k-slide-r ${i === 0 ? 'is-selected' : ''}" data-fmt="${f.id}" style="--d:${150 + i * 70}ms">
          <div class="s03-row__top">
            <span class="s03-row__name">${f.name}</span>
            <div class="s03-row__metrics">
              <span class="s03-row__count">${f.count}${f.countUnit} <small>(${f.countPct}%)</small></span>
              <span class="s03-row__runtime">${f.runtime}</span>
            </div>
          </div>
          <div class="s03-row__meter">
            <i style="width:${Math.max(f.hoursPct, 3)}%;--d:${230 + i * 80}ms"></i>
          </div>
          <div class="s03-row__foot">
            <span class="s03-row__note">${nl2br(f.note)}</span>
            <span class="s03-row__pct">분량 ${f.hoursPct}%</span>
          </div>
        </button>`
      )
      .join('');

    html.push(`
      <section class="slide slide--obsidian"${actAttr} data-time="20:14" data-surface="obsidian" data-cut="split-shear" data-ribbon="${D.volume.publicCount} VIDEOS ${D.volume.publicHours} HOURS" aria-label="리캡 · 제작 편수와 분량">
        ${renderHead('연간 업로드 포맷과 제작 분량', D.volume.memberNote)}
        <div class="s03-body">
          <div class="s03-left k-pop" style="--d:110ms">
            <div class="s03-giant-group">
              <div class="s03-giant-item">
                <div class="s03-giant-num">${K.createSlotOdometer(D.volume.publicCount, { baseDelay: 95, step: 40 })}<small>편 공개</small></div>
                <div class="s03-giant-sub">${D.volume.paceAnalogy}</div>
              </div>
              <div class="s03-giant-item">
                <div class="s03-giant-num">${K.createSlotOdometer(D.volume.publicHours, { baseDelay: 185, step: 40 })}<small>시간&nbsp;${String(D.volume.publicMinutes ?? 36).padStart(2, '0')}분</small></div>
                <div class="s03-giant-sub">${D.volume.nonstopDays}</div>
              </div>
            </div>
            <p class="analogy-note k-pop" style="--d:270ms">${D.volume.analogy}</p>
          </div>
          <div id="s03FormatList" class="s03-right">${fmtRows}</div>
        </div>
      </section>`);

    /* R04: 월별 조회수 파동 (단일 인코딩 에디토리얼 컬럼 차트 — 스플라인 라벨 충돌 제거) */
    html.push(`
      <section class="slide slide--cream"${actAttr} data-time="20:16" data-surface="cream" data-cut="curtain-up" data-ribbon="MONTHLY WAVE 2026" aria-label="리캡 · 월별 조회수 파동">
        ${renderHead('월별 조회수 추이', '6월 쇼케이스 128.9만 1차 도약 · 9월 143.5만 연간 최고치 경신', '1,434,938회', '9월 월간 최고')}
        <div class="s04-body">
          <div class="s04-chart-stage k-pop" style="--d:120ms">
            <svg id="s04WaveSvg" class="s04-svg" viewBox="0 0 1760 620" role="img" aria-label="2026년 1월~12월 월별 조회수 막대 차트"></svg>
          </div>
          <div class="s04-footnote k-pop" style="--d:260ms">
            <span class="s04-footnote__tag">일일 최고 기록</span>
            <strong class="s04-footnote__val">09. 17 · ${D.heroViews.peakDayViews}</strong>
            <span class="s04-footnote__ctx">${D.heroViews.peakDayContext}</span>
          </div>
        </div>
      </section>`);

    /* R05: 라이브 최고 동시 시청자 TOP 5 (배경 얼룩 제거 · 16:9 선명 프레임 + 우측 랭킹 스위처) */
    const firstLive = D.livePeaks[0];
    const maxLivePeak = firstLive.peak;
    const liveItems = D.livePeaks
      .map(
        (lv, idx) => `
        <button type="button" class="s05-item k-slide-r ${idx === 0 ? 'is-active' : ''}" data-lidx="${idx}" style="--d:${135 + idx * 50}ms">
          <span class="s05-item__rank">${lv.rank}</span>
          <img class="s05-item__thumb" src="${asset(lv.thumb)}" alt="${plain(lv.title)}" loading="eager" decoding="async" />
          <div class="s05-item__mid">
            <div class="s05-item__title">${nl2br(lv.listTitle || lv.title)}</div>
            <div class="s05-item__bar"><i style="width:${((lv.peak / maxLivePeak) * 100).toFixed(1)}%;--d:${220 + idx * 50}ms"></i></div>
          </div>
          <div class="s05-item__right">
            <div class="s05-item__peak">${fmt(lv.peak)}명</div>
            <div class="s05-item__avg">${lv.date} · 평균 ${fmt(lv.avg)}명</div>
          </div>
        </button>`
      )
      .join('');

    html.push(`
      <section class="slide slide--obsidian"${actAttr} data-time="20:19" data-surface="obsidian" data-cut="iris-frame" data-ribbon="LIVE PEAK 7,027" aria-label="리캡 · 라이브 최고 동접 TOP 5">
        ${renderHead('라이브 최고 동시 시청자', '닌텐도 다이렉트와 젤다 40주년 생중계가 상위권 석권', '73편 생중계', '회원 전용 21편 별도')}
        <div class="s05-grid">
          <div id="s05HeroPanel" class="s05-hero-panel k-pop" style="--d:110ms">
            <div class="s05-hero-thumb">
              <img id="s05HeroImg" src="${asset(firstLive.thumb)}" alt="${plain(firstLive.title)}" decoding="async" />
            </div>
            <div class="s05-hero-num">
              <div id="s05PeakOdoWrap" class="s05-peak-odo">${K.createSlotOdometer(firstLive.peak, { baseDelay: 80, step: 36 })}</div>
              <span class="s05-peak-unit">명</span>
            </div>
            <p id="s05HeroAnalogy" class="analogy-note">${firstLive.analogy}</p>
            <h3 id="s05HeroTitle" class="s05-hero-title">${nl2br(firstLive.title)}</h3>
            <div id="s05HeroMeta" class="s05-hero-meta">${firstLive.date} · 평균 동접 ${fmt(firstLive.avg)}명 · 누적 ${firstLive.views}</div>
            <p id="s05HeroDesc" class="s05-hero-desc">${nl2br(firstLive.detail)}</p>
          </div>
          <div id="s05Ladder" class="s05-ladder">${liveItems}</div>
        </div>
      </section>`);

    /* R06: 본편 · 라이브 누적 조회수 TOP 3 (썸네일 위 배지 오버레이 전면 제거!) */
    function renderPodiumCol(heading, subLabel, arr, colIdx) {
      const top = arr[0];
      const runners = arr
        .slice(1)
        .map(
          (r, ri) => `
          <article class="s06-runner k-pop" style="--d:${220 + colIdx * 65 + ri * 65}ms">
            <div class="s06-runner__thumb">
              <img src="${asset(r.thumb)}" alt="${plain(r.title)}" loading="eager" decoding="async" />
            </div>
            <div class="s06-runner__body">
              <div class="s06-rank-line"><span>${r.rank}위</span><small>${r.date}</small></div>
              <div class="s06-runner__views">${fmt(r.views)}회</div>
              <h4 class="s06-runner__title">${nl2br(r.title)}</h4>
            </div>
          </article>`
        )
        .join('');
      return `
        <div class="s06-col k-pop" style="--d:${120 + colIdx * 85}ms">
          <div class="s06-col-head"><h3>${heading}</h3><span>${subLabel}</span></div>
          <article class="s06-hero-card">
            <div class="s06-hero-thumb-wrap">
              <img src="${asset(top.thumb)}" alt="${plain(top.title)}" loading="eager" decoding="async" />
            </div>
            <div class="s06-hero-info">
              <div class="s06-rank-line s06-rank-line--top"><span>1위</span><small>${top.date}</small></div>
              <div class="s06-hero-views">${fmt(top.views)}회</div>
              <h4 class="s06-hero-title">${nl2br(top.title)}</h4>
            </div>
          </article>
          <div class="s06-runners">${runners}</div>
        </div>`;
    }

    html.push(`
      <section class="slide slide--obsidian-bronze"${actAttr} data-time="20:22" data-surface="obsidian" data-cut="shutter-vertical" data-ribbon="TOP VOD & LIVE ARCHIVE" aria-label="리캡 · 본편 및 라이브 TOP 3">
        ${renderHead('본편 · 라이브 누적 조회수 TOP 3', '2026년 시청자가 가장 많이 찾은 대표 히트작')}
        <div class="s06-cols">
          ${renderPodiumCol('본편 영상 TOP 3', '공개 91편 중 최고 실적', D.vodTop3, 0)}
          ${renderPodiumCol('라이브 다시보기 TOP 3', '공개 73편 누적 조회수', D.liveViewsTop3, 1)}
        </div>
      </section>`);

    /* R07: 쇼츠 조회수 TOP 3 (중복 막대 삭제 · 풀블리드 9:16 쇼츠 포스터) */
    const shortsSum = D.shortsTop3.reduce((acc, s) => acc + s.views, 0);
    const shortsPeak = D.shortsTop3[0].views;
    const shortsFormat = D.volume.formats.find((f) => f.id === 'shorts');
    const shortsPosters = D.shortsTop3
      .map(
        (s, i) => `
        <article class="s07-poster k-card-fan" style="--d:${140 + i * 85}ms">
          <div class="s07-poster__img"><img src="${asset(s.thumb)}" alt="${plain(s.title)}" loading="eager" decoding="async" /></div>
          <div class="s07-poster__body">
            <div class="s07-poster__meta">
              <span class="s07-poster__rank">${s.rank}위 · ${s.date}</span>
              <span class="s07-poster__views">${fmt(s.views)}회</span>
            </div>
            <h3 class="s07-poster__title">${nl2br(s.title)}</h3>
          </div>
        </article>`
      )
      .join('');

    html.push(`
      <section class="slide slide--gold"${actAttr} data-time="20:25" data-surface="gold" data-cut="slash-gold" data-ribbon="SHORTS ${fmt(shortsPeak)} PEAK" aria-label="리캡 · 쇼츠 조회수 TOP 3">
        ${renderHead('쇼츠 조회수 TOP 3', `연간 ${shortsFormat ? shortsFormat.count : 101}편 중 상위 3편이 누적 ${fmt(shortsSum)}회 견인`)}
        <div class="s07-grid">
          <div class="s07-left">
            <div class="s07-left-top">
              <div class="s07-hero-num">${K.createSlotOdometer(shortsPeak, { baseDelay: 80, step: 32 })}<small>회</small></div>
              <p class="s07-hero-lead k-pop" style="--d:175ms">35초 단일 쇼츠로 51.2만 돌파<br />2026년 전 포맷 최다 조회수</p>
              <p class="analogy-note analogy-note--on-gold k-pop" style="--d:235ms;margin-top:22px">단일 영상 하나로 합산 207일치 시청 유발</p>
            </div>
            <div class="s07-summary k-pop" style="--d:285ms">
              <div class="s07-summary__item"><span>연간 쇼츠 업로드</span><strong>${shortsFormat ? shortsFormat.count : 101}편</strong></div>
              <div class="s07-summary__item"><span>상위 3편 합산</span><strong>${fmt(shortsSum)}회</strong></div>
            </div>
          </div>
          <div class="s07-posters">${shortsPosters}</div>
        </div>
      </section>`);

    /* R08: 최다 언급 게임 · 시리즈 (헤어라인 리더보드 + 공동 5위 명시 + 정품 파판 대표 아트워크) */
    const maxFr = D.franchises[0].total;
    const frRows = D.franchises
      .map(
        (f, idx) => `
        <button type="button" class="s08-row k-pop ${idx === 0 ? 'is-active' : ''}" data-fidx="${idx}" style="--d:${100 + idx * 42}ms">
          <div class="s08-row__top">
            <span class="s08-row__rank">${f.rankLabel || `${f.rank}위`}</span>
            <span class="s08-row__name">${f.name}</span>
            <span class="s08-row__total">${f.total}편</span>
          </div>
          <div class="s08-row__track"><div class="s08-row__fill" style="width:${((f.total / maxFr) * 100).toFixed(1)}%;--d:${165 + idx * 48}ms"></div></div>
        </button>`
      )
      .join('');
    const fr0 = D.franchises[0];

    html.push(`
      <section class="slide slide--obsidian"${actAttr} data-time="20:27" data-surface="obsidian" data-cut="split-shear" data-ribbon="TOP GAME SERIES 2026" aria-label="리캡 · 최다 등장 게임 시리즈">
        ${renderHead('올해 가장 많이 다룬 게임 · 시리즈', '동일 영상 내 중복 등장은 1편으로 합산', `${D.franchises[0].total}편 1위`, D.franchises[0].name)}
        <div class="s08-grid">
          <div id="s08List" class="s08-list">${frRows}</div>
          <aside id="s08Monitor" class="s08-monitor k-slide-r" style="--d:180ms">
            <div class="s08-monitor__thumb"><img id="s08Thumb" src="${asset(fr0.thumb)}" alt="${fr0.name}" loading="eager" decoding="async" /></div>
            <div class="s08-monitor__body">
              <div id="s08Count" class="s08-monitor__count">${fr0.total}편 등장</div>
              <h3 id="s08Name" class="s08-monitor__name">${fr0.name}</h3>
              <p id="s08Desc" class="s08-monitor__desc">${nl2br(fr0.sample)}</p>
            </div>
          </aside>
        </div>
      </section>`);

    /* R09: 커뮤니티 온도와 마라톤 기록 (헤어라인 3대 지표 + 최장 켠왕 마라톤 완결) */
    const cm = D.communityAndMarathon;
    const maxMar = cm.marathons[0].hours;
    const marRows = cm.marathons
      .map(
        (m, i) => `
        <div class="s09-ruler-row">
          <div class="s09-ruler-row__top"><span class="s09-ruler-row__title">${m.rank}위 · ${m.title} (${m.date})</span><span class="s09-ruler-row__time">${m.runtime}</span></div>
          <div class="s09-ruler-row__bar"><i style="width:${((m.hours / maxMar) * 100).toFixed(1)}%;--d:${220 + i * 65}ms"></i></div>
        </div>`
      )
      .join('');

    html.push(`
      <section class="slide slide--cream"${actAttr} data-time="20:29" data-surface="cream" data-cut="curtain-up" data-ribbon="COMMUNITY & MARATHON" aria-label="리캡 · 커뮤니티와 마라톤 기록">
        ${renderHead('커뮤니티 성장과 마라톤 기록', '전년 동기 대비 댓글·공유 모두 꾸준한 성장')}
        <div class="s09-body">
          <div class="s09-metrics">
            <div class="s09-metric k-pop" style="--d:115ms">
              <div class="s09-metric__val-row"><span class="s09-metric__val">${cm.netSubs}</span></div>
              <div class="s09-metric__title">연간 구독자 순증</div>
              <div class="s09-metric__sub">${cm.milestone}</div>
            </div>
            <div class="s09-metric k-pop" style="--d:170ms">
              <div class="s09-metric__val-row"><span class="s09-metric__val">${cm.comments}</span><span class="s09-metric__delta">${cm.commentsYoY}</span></div>
              <div class="s09-metric__title">누적 댓글</div>
              <div class="s09-metric__sub">${cm.commentsSub}</div>
            </div>
            <div class="s09-metric k-pop" style="--d:225ms">
              <div class="s09-metric__val-row"><span class="s09-metric__val">${cm.shares}</span><span class="s09-metric__delta">${cm.sharesYoY}</span></div>
              <div class="s09-metric__title">콘텐츠 공유</div>
              <div class="s09-metric__sub">${cm.sharesSub}</div>
            </div>
          </div>
          <div class="s09-marathon k-pop" style="--d:230ms">
            <div class="s09-marathon__hero">
              <img src="${asset(cm.marathons[0].thumb)}" alt="${cm.marathons[0].title}" loading="eager" decoding="async" />
              <div class="s09-marathon__stamp"><strong>11:54:58</strong><span>${cm.marathonAnalogy}</span></div>
            </div>
            <div class="s09-marathon__list">
              <h3 class="s09-ruler-head">연간 최장 러닝타임 방송 TOP 4</h3>
              <div class="s09-ruler-list">${marRows}</div>
            </div>
          </div>
        </div>
      </section>`);

    /* R10–R13: 1~4분기 결산 (4개 분기 100% 통일된 에디토리얼 타임라인 시리즈, R09 중복 제거) */
    const qCuts = ['iris-frame', 'split-shear', 'slash-gold', 'shutter-vertical'];
    const qTimes = ['20:31', '20:33', '20:36', '20:38'];
    D.quarters.forEach((q, qi) => {
      const surfaceClass = q.surface === 'obsidian-bronze' ? 'slide--obsidian-bronze' : 'slide--obsidian';
      const subPhotos = q.subThumbs
        .map(
          (st, si) => `
          <figure class="sq-sub-photo k-pop" style="--d:${210 + si * 70}ms">
            <img src="${asset(st.src)}" alt="${st.label}" loading="eager" decoding="async" />
            <figcaption class="sq-photo-cap">${st.label}</figcaption>
          </figure>`
        )
        .join('');

      const evHtml = q.events
        .map(
          (ev, ei) => `
          <div class="sq-event k-slide-r" style="--d:${135 + ei * 52}ms">
            <div class="sq-event__date">${ev.date}</div>
            <div class="sq-event__text">${nl2br(ev.text)}</div>
          </div>`
        )
        .join('');

      html.push(`
        <section class="slide ${surfaceClass}"${actAttr} data-time="${qTimes[qi]}" data-surface="obsidian" data-cut="${qCuts[qi]}" data-ribbon="${q.q} ${q.span}" aria-label="리캡 · ${q.q} 결산">
          ${renderHead(`${q.q} 결산`, q.span, q.statBig, q.statMeta)}
          <div class="sq-grid">
            <div class="sq-collage">
              <figure class="sq-hero-photo k-pop" style="--d:115ms">
                <img src="${asset(q.heroThumb)}" alt="${q.heroCaption}" loading="eager" decoding="async" />
                <figcaption class="sq-photo-cap">${q.heroCaption}</figcaption>
              </figure>
              <div class="sq-sub-photos">${subPhotos}</div>
            </div>
            <div class="sq-timeline">${evHtml}</div>
          </div>
        </section>`);
    });

    /* R14: 2026 게스트 · 개발자 인터뷰 (시간순 정렬 · 무박스 매거진 2x3 그리드) */
    const guestCards = D.guestsAndInterviews
      .map((g, gi) => {
        const row = Math.floor(gi / 2);
        const col = gi % 2;
        const diagDelay = 110 + (row + col) * 65;
        return `
        <article class="s14-card k-pop" style="--d:${diagDelay}ms">
          <div class="s14-card__thumb"><img src="${asset(g.thumb)}" alt="${g.name} — ${plain(g.work)}" loading="eager" decoding="async" /></div>
          <div class="s14-card__body">
            <div>
              <div class="s14-card__date">${g.date}</div>
              <h3 class="s14-card__name">${g.name}</h3>
              <div class="s14-card__work">${nl2br(g.work)}</div>
            </div>
            <p class="s14-card__desc">${nl2br(g.highlight)}</p>
          </div>
        </article>`;
      })
      .join('');

    html.push(`
      <section class="slide slide--cream"${actAttr} data-time="20:41" data-surface="cream" data-cut="curtain-up" data-ribbon="DEVELOPERS & GUESTS" aria-label="리캡 · 게스트 및 개발자 인터뷰">
        ${renderHead('2026 게스트 · 개발자 인터뷰', '5월부터 9월까지 함께한 6인의 개발자·창작자·해설위원')}
        <div id="s14Grid" class="s14-grid">${guestCards}</div>
      </section>`);

    /* R15: 함께 만든 2026 패밀리 월 (카드 중첩 전면 제거 · 2계층 위계: 코어 6인 + 스페셜 6인) */
    const coreMembers = D.castCredits.members.filter((m) => m.core);
    const guestMembers = D.castCredits.members.filter((m) => !m.core);

    const coreTiles = coreMembers
      .map((m, mi) => {
        const avatarMedia = m.avatar
          ? `<img class="s15-pixel-img" src="${asset(m.avatar)}" alt="${m.name}" loading="eager" decoding="async" />`
          : pixelAvatarSvg(m.pixelIcon);
        return `
          <div class="s15-core-item k-pop" style="--d:${120 + mi * 48}ms">
            <div class="s15-core-frame">${avatarMedia}</div>
            <strong class="s15-core-name">${m.name}</strong>
            <span class="s15-core-count">${m.count}</span>
          </div>`;
      })
      .join('');

    const guestTiles = guestMembers
      .map((m, mi) => {
        const avatarMedia = m.avatar
          ? `<img class="s15-pixel-img" src="${asset(m.avatar)}" alt="${m.name}" loading="eager" decoding="async" />`
          : pixelAvatarSvg(m.pixelIcon);
        return `
          <div class="s15-sub-item k-pop" style="--d:${340 + mi * 42}ms">
            <div class="s15-sub-frame">${avatarMedia}</div>
            <div class="s15-sub-meta">
              <strong class="s15-sub-name">${m.name}</strong>
              <span class="s15-sub-count">${m.count}</span>
            </div>
          </div>`;
      })
      .join('');

    html.push(`
      <section class="slide slide--obsidian"${actAttr} data-time="20:43" data-surface="obsidian" data-cut="iris-frame" data-ribbon="BALGULDAN FAMILY 2026" aria-label="리캡 · 함께 만든 10인 패밀리 월">
        ${renderHead('함께 만든 2026 게임발굴단', `올 한 해 ${D.volume.totalWithMemberCount}편의 방송을 함께 채운 10인`)}
        <div class="s15-stage">
          <div class="s15-core-row">${coreTiles}</div>
          <div class="s15-divider" aria-hidden="true"></div>
          <div class="s15-sub-row">${guestTiles}</div>
        </div>
      </section>`);

    return html;
  }

  function bindWidgets({ assetPrefix = '' } = {}) {
    const D = W.RECAP_2026;
    const K = W.RecapKinetic;
    if (!D || !K) return;
    const asset = (p) => resolveAsset(p, assetPrefix);

    /* R03 interactive focus */
    const s03List = document.getElementById('s03FormatList');
    if (s03List) {
      s03List.addEventListener('click', (e) => {
        const row = e.target.closest('.s03-row');
        if (!row) return;
        [...s03List.children].forEach((el) => el.classList.toggle('is-selected', el === row));
      });
    }

    /* R04 Clean Single-Encoding Column Chart (Zero overlapping curve or colliding labels) */
    const svg = document.getElementById('s04WaveSvg');
    if (svg) {
      const dock = document.body.classList.contains('studio-dock');
      const Wd = dock ? 1180 : 1760;
      const Ht = dock ? 680 : 620;
      const padL = dock ? 76 : 86;
      const padR = dock ? 12 : 32;
      const padT = 104;
      const padB = 64;
      const plotW = Wd - padL - padR;
      const plotH = Ht - padT - padB;
      const baseY = padT + plotH;
      const maxV = 1550000;
      const stepX = plotW / 12;
      const bw = dock ? 62 : 78;
      svg.setAttribute('viewBox', `0 0 ${Wd} ${Ht}`);

      const pts = D.monthly.map((m, i) => ({
        x: padL + stepX * i + stepX * 0.5,
        y: baseY - (m.views / maxV) * plotH,
        m,
        i,
      }));

      function renderChart() {
        const grids = [0, 500000, 1000000, 1500000]
          .map((gv) => {
            const gy = baseY - (gv / maxV) * plotH;
            const lbl = gv === 0 ? '0' : `${gv / 10000}만`;
            return `
              <line x1="${padL}" y1="${gy.toFixed(1)}" x2="${Wd - padR}" y2="${gy.toFixed(1)}" stroke="${gv === 0 ? 'rgba(18,17,15,0.45)' : 'rgba(18,17,15,0.12)'}" stroke-width="${gv === 0 ? '2' : '1.5'}" />
              <text x="${padL - 16}" y="${(gy + 7).toFixed(1)}" text-anchor="end" fill="#524d43" font-family="Hahmlet, Pretendard Variable, serif" font-size="20" font-weight="700">${lbl}</text>`;
          })
          .join('');

        const bars = pts
          .map((p) => {
            const bh = Math.max(4, baseY - p.y);
            const fill = p.m.best ? '#0c0b09' : p.m.peak ? '#d6a432' : '#cfc7b7';
            const delay = 110 + p.i * 34;
            const valText = `${(p.m.views / 10000).toFixed(1)}만`;
            const lblY = p.y - 16;
            const callout = p.m.callout
              ? `<g class="s04-callout" style="--d:${delay + 200}ms">
                   <line x1="${p.x.toFixed(1)}" y1="${(lblY - 26).toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${(lblY - 46).toFixed(1)}" stroke="${p.m.best ? '#0c0b09' : '#805707'}" stroke-width="2" />
                   <text x="${p.x.toFixed(1)}" y="${(lblY - 54).toFixed(1)}" text-anchor="middle" fill="${p.m.best ? '#0c0b09' : '#805707'}" font-family="Hahmlet, Pretendard Variable, serif" font-size="19" font-weight="800">${p.m.callout}</text>
                 </g>`
              : '';
            return `
              <g class="s04-bar" data-midx="${p.i}">
                <rect class="s04-col-rect" x="${(p.x - bw / 2).toFixed(1)}" y="${p.y.toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" rx="3" fill="${fill}" style="transform-origin:${p.x.toFixed(1)}px ${baseY}px;--d:${delay}ms" />
                <text class="s04-val-lbl" x="${p.x.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" fill="${p.m.best || p.m.peak ? '#0c0b09' : '#524d43'}" font-family="Hahmlet, Pretendard Variable, serif" font-size="${p.m.best ? 24 : 21}" font-weight="${p.m.best || p.m.peak ? 900 : 700}" style="--d:${delay + 120}ms">${valText}</text>
                ${callout}
                <text x="${p.x.toFixed(1)}" y="${baseY + 38}" text-anchor="middle" fill="${p.m.best ? '#0c0b09' : '#524d43'}" font-family="Hahmlet, Pretendard Variable, serif" font-size="22" font-weight="${p.m.best ? 900 : 700}">${p.m.m}</text>
              </g>`;
          })
          .join('');

        svg.innerHTML = `${grids}${bars}`;
      }

      svg._replayWave = renderChart;
      renderChart();
    }

    /* R05 Live Peak interactive switcher */
    const ladder = document.getElementById('s05Ladder');
    if (ladder) {
      ladder.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-lidx]');
        if (!btn) return;
        const idx = Number(btn.dataset.lidx);
        const lv = D.livePeaks[idx];
        if (!lv) return;
        [...ladder.children].forEach((c, ci) => c.classList.toggle('is-active', ci === idx));
        const heroImg = document.getElementById('s05HeroImg');
        if (heroImg) {
          heroImg.src = asset(lv.thumb);
          heroImg.alt = plain(lv.title);
        }
        const odoWrap = document.getElementById('s05PeakOdoWrap');
        if (odoWrap) {
          odoWrap.innerHTML = K.createSlotOdometer(lv.peak, { baseDelay: 10, step: 26 });
          K.resetSlotOdometers(odoWrap);
          requestAnimationFrame(() => {
            requestAnimationFrame(() => K.fireSlotOdometers(odoWrap));
          });
        }
        const titleEl = document.getElementById('s05HeroTitle');
        const metaEl = document.getElementById('s05HeroMeta');
        const descEl = document.getElementById('s05HeroDesc');
        const analogyEl = document.getElementById('s05HeroAnalogy');
        if (titleEl) titleEl.innerHTML = nl2br(lv.title);
        if (metaEl) metaEl.textContent = `${lv.date} · 평균 동접 ${fmt(lv.avg)}명 · 누적 ${lv.views}`;
        if (descEl) descEl.innerHTML = nl2br(lv.detail);
        if (analogyEl) analogyEl.textContent = lv.analogy;
      });
    }

    /* R08 Franchise switcher */
    const s08List = document.getElementById('s08List');
    if (s08List) {
      s08List.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-fidx]');
        if (!btn) return;
        const idx = Number(btn.dataset.fidx);
        const f = D.franchises[idx];
        if (!f) return;
        [...s08List.children].forEach((c, ci) => c.classList.toggle('is-active', ci === idx));
        const thumb = document.getElementById('s08Thumb');
        if (thumb) {
          thumb.src = asset(f.thumb);
          thumb.alt = f.name;
        }
        const countEl = document.getElementById('s08Count');
        const nameEl = document.getElementById('s08Name');
        const descEl = document.getElementById('s08Desc');
        if (countEl) countEl.textContent = `${f.total}편 등장`;
        if (nameEl) nameEl.textContent = f.name;
        if (descEl) descEl.innerHTML = nl2br(f.sample);
      });
    }
  }

  function buildAllSlides(deckEl) {
    if (!deckEl) return;
    deckEl.innerHTML = buildSlidesHtml({ assetPrefix: '', mode: 'standalone' }).join('');
    bindWidgets({ assetPrefix: '' });
  }

  W.RecapRenderer = { buildSlidesHtml, bindWidgets, buildAllSlides };
})(window);
