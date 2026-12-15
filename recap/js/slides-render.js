/* 발굴단 GOTY 2026 리캡 — 15-Slide Production Broadcast Renderer & Living Interactive Modules */
(() => {
  'use strict';

  const D = window.RECAP_2026;
  const K = window.RecapKinetic;

  function fmt(n) {
    return Number(n).toLocaleString('ko-KR');
  }

  function nl2br(str) {
    return String(str || '').replace(/\n/g, '<br />');
  }

  function plain(str) {
    return String(str || '').replace(/\n/g, ' ');
  }

  /* Bespoke 16x16 Crisp Pixel-Art Avatars for Members without PNG (matches 64x64 black-box pixel portraits!) */
  function pixelAvatarSvg(kind) {
    if (kind === 'mono') {
      // Warm 8-bit headphones & music wave emblem for Mono
      return `
        <svg class="s15-pixel-svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <rect width="16" height="16" fill="#000000" />
          <rect x="4" y="2" width="8" height="2" fill="#e5b84b" />
          <rect x="3" y="3" width="2" height="4" fill="#e5b84b" />
          <rect x="11" y="3" width="2" height="4" fill="#e5b84b" />
          <rect x="2" y="7" width="3" height="5" fill="#f5d67b" />
          <rect x="11" y="7" width="3" height="5" fill="#f5d67b" />
          <rect x="5" y="8" width="1" height="3" fill="#b88920" />
          <rect x="10" y="8" width="1" height="3" fill="#b88920" />
          <rect x="7" y="6" width="2" height="5" fill="#f4efe6" />
          <rect x="9" y="6" width="2" height="1" fill="#f4efe6" />
          <rect x="6" y="10" width="2" height="2" fill="#f4efe6" />
          <rect x="5" y="13" width="6" height="1" fill="#6b5626" />
        </svg>
      `;
    }
    if (kind === 'ezio') {
      // Crisp 8-bit Assassin hood & ivory/crimson crest for White_Ezio
      return `
        <svg class="s15-pixel-svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <rect width="16" height="16" fill="#000000" />
          <rect x="6" y="2" width="4" height="2" fill="#f4efe6" />
          <rect x="4" y="4" width="8" height="2" fill="#f4efe6" />
          <rect x="3" y="6" width="10" height="4" fill="#e4ddd0" />
          <rect x="5" y="6" width="6" height="3" fill="#18161a" />
          <rect x="6" y="7" width="1" height="1" fill="#f5d67b" />
          <rect x="9" y="7" width="1" height="1" fill="#f5d67b" />
          <rect x="7" y="5" width="2" height="2" fill="#f4efe6" />
          <rect x="4" y="10" width="8" height="4" fill="#f4efe6" />
          <rect x="7" y="10" width="2" height="4" fill="#c83e37" />
          <rect x="6" y="11" width="4" height="1" fill="#e5b84b" />
        </svg>
      `;
    }
    // Cute 8-bit warm rabbit emblem for Kkangto (깡토)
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
      </svg>
    `;
  }

  function renderHead(title, sub, statBig = '', statMeta = '') {
    return `
      <header class="slide-head">
        <div>
          <h2 class="slide-title">${K.kineticWords(title, 45, 36)}</h2>
          <p class="slide-sub k-pop" style="--d:150ms">${nl2br(sub)}</p>
        </div>
        ${
          statBig
            ? `<div class="slide-head__stat k-slide-r" style="--d:170ms">
                 <div class="slide-head__big">${statBig}</div>
                 ${statMeta ? `<div class="slide-head__meta">${statMeta}</div>` : ''}
               </div>`
            : ''
        }
      </header>
    `;
  }

  function buildAllSlides(deckEl) {
    const html = [];

    /* SLIDE 01: MONUMENT GALA COVER — STATIC FRONT-FACING TROPHY WITH SILKY GPU GLINT */
    html.push(`
      <section class="slide slide--obsidian" data-surface="obsidian" data-cut="iris-frame" data-ribbon="BALGULDAN 2026 RECAP" aria-label="오프닝">
        <div class="s01-grid">
          <div id="coverTrophyStage" class="s01-trophy-stage k-pop" style="--d:60ms">
            <div class="s01-trophy-aura" aria-hidden="true"></div>
            <div class="s01-crosshair" aria-hidden="true"></div>
            <div class="s01-sheen" aria-hidden="true"></div>
            <img class="s01-trophy-img" src="${D.meta.trophyFront}" alt="발굴단 GOTY 트로피" decoding="async" fetchpriority="high" />
          </div>
          <div class="s01-lockup">
            <img class="s01-logo k-pop" style="--d:70ms" src="${D.meta.logo}" alt="게임발굴단" decoding="async" fetchpriority="high" />
            <div class="s01-year k-slam" style="--d:120ms">2026</div>
            <h1 class="s01-main-title">${K.kineticWords('게임발굴단 리캡', 190, 52)}</h1>
            <div class="s01-rule k-rule-draw" style="--d:290ms"></div>
            <div class="s01-meta-strip k-pop" style="--d:360ms">
              <div>공개 ${D.volume.publicCount}편 <span>· ${D.volume.publicHours}시간 1분</span></div>
              <div>조회수 ${fmt(D.heroViews.views2026)}회 <span>· ${D.heroViews.yoyPct}</span></div>
              <div><span>집계</span> 2026. 01. 01 — 12. 10</div>
            </div>
          </div>
        </div>
      </section>
    `);

    /* SLIDE 02: 7,481,272 DRENCHED GOLD SLAM + INTUITIVE ANALOGIES */
    html.push(`
      <section class="slide slide--gold" data-surface="gold" data-cut="slash-gold" data-ribbon="${fmt(D.heroViews.views2026)} VIEWS ${D.heroViews.yoyPct}" aria-label="연간 채널 조회수">
        <div class="s02-wrap">
          <div>
            <div class="s02-hero-num-row">
              <div class="s02-odo">${K.createSlotOdometer(D.heroViews.views2026, { baseDelay: 70, step: 32 })}</div>
              <span class="s02-unit k-slam" style="--d:270ms">회</span>
            </div>
            <div class="s02-headline-row">
              <h2 class="s02-headline">${K.kineticWords(`연간 채널 조회수 · 전년 대비 ${D.heroViews.yoyPct} (${D.heroViews.deltaViews} 증가)`, 160, 28)}</h2>
              <span class="analogy-pill analogy-pill--on-gold k-pop" style="--d:260ms">${D.heroViews.viewsAnalogy}</span>
            </div>
          </div>

          <div class="s02-compare k-pop" style="--d:220ms">
            <div class="s02-bar-row">
              <div class="s02-bar-year">2026</div>
              <div class="s02-bar-track">
                <div class="s02-bar-fill s02-bar-fill--2026" style="--d:200ms">
                  <span>${fmt(D.heroViews.views2026)}회</span>
                  <span>${D.heroViews.yoyPct}</span>
                </div>
              </div>
            </div>
            <div class="s02-bar-row">
              <div class="s02-bar-year">2025</div>
              <div class="s02-bar-track">
                <div class="s02-bar-fill s02-bar-fill--2025" style="--d:310ms">
                  <span>${fmt(D.heroViews.views2025)}회</span>
                  <span>동일 344일 기준</span>
                </div>
              </div>
            </div>
          </div>

          <div class="s02-ledger">
            <div class="s02-stat k-pop" style="--d:300ms">
              <div class="s02-stat__val">${D.heroViews.impressions}</div>
              <div class="s02-stat__label">연간 썸네일 노출</div>
            </div>
            <div class="s02-stat k-pop" style="--d:360ms">
              <div class="s02-stat__val">${D.heroViews.watchHours}</div>
              <div class="s02-stat__label">누적 시청 시간</div>
              <div class="s02-stat__analogy">${D.heroViews.watchAnalogy}</div>
            </div>
            <div class="s02-stat k-pop" style="--d:420ms">
              <div class="s02-stat__val">${D.heroViews.likes}</div>
              <div class="s02-stat__label">누적 좋아요</div>
            </div>
            <div class="s02-stat k-pop" style="--d:480ms">
              <div class="s02-stat__val">${D.heroViews.peakDayViews}</div>
              <div class="s02-stat__label">일일 최고 조회수 (09. 17)</div>
            </div>
          </div>
        </div>
      </section>
    `);

    /* SLIDE 03: 261 UPLOADS & 232 HOURS FORMAT MATRIX + NETFLIX / MOVIE ANALOGY */
    const fmtRows = D.volume.formats
      .map(
        (f, i) => `
        <button type="button" class="s03-row k-slide-r ${i === 0 ? 'is-selected' : ''}" data-fmt="${f.id}" style="--d:${170 + i * 75}ms">
          <div class="s03-row__top">
            <span class="s03-row__name">${f.name}</span>
            <div class="s03-row__metrics">
              <span class="s03-row__count">${f.count}${f.countUnit}</span>
              <span class="s03-row__runtime">${f.runtime}</span>
            </div>
          </div>
          <div class="s03-row__meter"><i style="width:${Math.max(f.hoursPct, 4)}%;--d:${260 + i * 85}ms"></i></div>
          <div class="s03-row__note">${nl2br(f.note)}</div>
        </button>
      `
      )
      .join('');

    html.push(`
      <section class="slide slide--obsidian" data-surface="obsidian" data-cut="split-shear" data-ribbon="${D.volume.publicCount} VIDEOS ${D.volume.publicHours} HOURS" aria-label="연간 제작 편수와 분량">
        ${renderHead(
          `${D.volume.publicCount}편 · ${D.volume.publicHours}시간 1분의 기록`,
          `쉬지 않고 9일 16시간 연속 재생 분량 · 회원 전용 라이브 ${D.volume.totalWithMemberCount - D.volume.publicCount}편 합산 시 총 ${D.volume.totalWithMemberCount}편 (266시간 28분)`,
          `${D.volume.totalWithMemberCount}편`,
          `공개 ${D.volume.publicCount} + 회원 ${D.volume.totalWithMemberCount - D.volume.publicCount}`
        )}
        <div class="s03-body">
          <div class="s03-left k-pop" style="--d:130ms">
            <div class="s03-giant-pair">
              <div>
                <div class="s03-giant-num">${K.createSlotOdometer(D.volume.publicCount, { baseDelay: 110, step: 42 })}<small>편&nbsp;공개</small></div>
              </div>
              <div>
                <div class="s03-giant-num">${K.createSlotOdometer(D.volume.publicHours, { baseDelay: 200, step: 42 })}<small>시간&nbsp;01분</small></div>
              </div>
              <div class="s03-analogy-box k-pop" style="--d:290ms">
                <strong>${D.volume.analogy}</strong>
                <span>${D.volume.paceAnalogy}</span>
              </div>
              <p class="s03-giant-desc">쇼츠가 최다 편수(101편)로 진입 장벽을 낮추고,<br />라이브(165.5시간)와 본편(65.2시간)이 채널의 깊이를 채움</p>
            </div>

            <div class="s03-tape-group">
              <div>
                <div class="s03-tape-title">재생 분량 비중 (232시간 01분)</div>
                <div class="s03-tape-bar">
                  <div class="s03-seg s03-seg--live" style="width:71.4%;--d:260ms">라이브 71.4%</div>
                  <div class="s03-seg s03-seg--vod" style="width:28.1%;--d:340ms">본편 28.1%</div>
                  <div class="s03-seg s03-seg--shorts" style="width:2.5%;--d:400ms"></div>
                </div>
              </div>
              <div>
                <div class="s03-tape-title">업로드 편수 비중 (261편)</div>
                <div class="s03-tape-bar">
                  <div class="s03-seg s03-seg--shorts" style="width:38.7%;--d:310ms">쇼츠 101편</div>
                  <div class="s03-seg s03-seg--vod" style="width:34.1%;--d:380ms">본편 89편</div>
                  <div class="s03-seg s03-seg--live" style="width:27.2%;--d:450ms">라이브 71편</div>
                </div>
              </div>
            </div>
          </div>
          <div id="s03FormatList" class="s03-right">${fmtRows}</div>
        </div>
      </section>
    `);

    /* SLIDE 04: 12-MONTH VIEWERSHIP WAVE (ANIMATED SVG LINE + RISING BARS + PULSING BEACON) */
    html.push(`
      <section class="slide slide--cream" data-surface="cream" data-cut="curtain-up" data-ribbon="MONTHLY WAVE 2026" aria-label="월별 조회수 흐름">
        ${renderHead(
          '월별 조회수 파동',
          '6월 여름 쇼케이스 시즌 128.9만 1차 폭발 이후 9월 143.5만 연간 최고치 경신',
          '1,434,938회',
          '9월 연간 최고 월간 기록'
        )}
        <div class="s04-body">
          <div class="s04-chart-frame k-pop" style="--d:140ms">
            <svg id="s04WaveSvg" class="s04-svg" viewBox="0 0 1720 510" role="img" aria-label="2026년 1월~12월 월별 조회수 차트"></svg>
          </div>
          <div id="s04FooterBar" class="s04-footer-bar k-pop" style="--d:240ms">
            <div id="s04SelMonth" class="s04-sel-month">9월 · 1,434,938회</div>
            <div>
              <div id="s04SelEvent" class="s04-sel-event">연간 최고 월간 조회수 · 9/17 일일 112,085회 · 젤다 &amp; 닌다 · 임형철 · 모노 합류</div>
              <div id="s04SelSub" class="s04-sel-sub">공개 23편 (본편 9 · 라이브 8 · 쇼츠 6) · 27:24:47</div>
            </div>
            <div class="s04-daily-record">
              <strong>09. 17 · 112,085회</strong>
              <span>서풍의 광시곡 + TGS 당일 최고 기록</span>
            </div>
          </div>
        </div>
      </section>
    `);

    /* SLIDE 05: LIVE PEAK 7,027 CINEMA SWITCHER (CLEAN LINE BREAKS + CINEMA ANALOGY) */
    const firstLive = D.livePeaks[0];
    const maxLivePeak = firstLive.peak;
    const liveBgs = D.livePeaks
      .map((lv, idx) => `<img class="s05-bg-img ${idx === 0 ? 'is-active' : ''}" data-lbg="${idx}" src="${lv.thumb}" alt="" loading="lazy" decoding="async" />`)
      .join('');
    const liveItems = D.livePeaks
      .map(
        (lv, idx) => `
        <button type="button" class="s05-item k-slide-r ${idx === 0 ? 'is-active' : ''}" data-lidx="${idx}" style="--d:${150 + idx * 55}ms">
          <img class="s05-item__thumb" src="${lv.thumb}" alt="${plain(lv.title)}" loading="lazy" decoding="async" />
          <div>
            <div class="s05-item__title">${lv.rank}위 · ${nl2br(lv.listTitle || lv.title)}</div>
            <div class="s05-item__bar"><i style="width:${((lv.peak / maxLivePeak) * 100).toFixed(1)}%;--d:${240 + idx * 55}ms"></i></div>
          </div>
          <div class="s05-item__right">
            <div class="s05-item__peak">${fmt(lv.peak)}명</div>
            <div class="s05-item__avg">${lv.date} · 평균 ${fmt(lv.avg)}명</div>
          </div>
        </button>
      `
      )
      .join('');

    html.push(`
      <section class="slide slide--obsidian" data-surface="obsidian" data-cut="iris-frame" data-ribbon="LIVE PEAK 7,027" aria-label="라이브 최고 동시 시청자">
        <div class="s05-bg-wrap" aria-hidden="true">
          ${liveBgs}
          <div class="s05-scrim"></div>
        </div>
        ${renderHead(
          '라이브 최고 동시 시청자',
          '공개 라이브 71편 실시간 동접 집계 · 닌텐도 다이렉트와 젤다 40주년 생중계가 상위권 석권',
          '71편 생중계',
          '회원 전용 19편 별도'
        )}
        <div class="s05-grid">
          <div id="s05HeroPanel" class="s05-hero-panel">
            <div class="s05-hero-num">
              <div id="s05PeakOdoWrap" class="s05-peak-odo">${K.createSlotOdometer(firstLive.peak, { baseDelay: 80, step: 40 })}</div>
              <span class="s05-peak-unit">명</span>
            </div>
            <div id="s05HeroAnalogy" class="analogy-pill analogy-pill--on-dark k-pop" style="--d:150ms">${firstLive.analogy}</div>
            <h3 id="s05HeroTitle" class="s05-hero-title k-pop" style="--d:190ms">${nl2br(firstLive.title)}</h3>
            <div id="s05HeroMeta" class="s05-hero-meta k-pop" style="--d:240ms">${firstLive.date} · 평균 동접 ${fmt(firstLive.avg)}명 · 누적 ${firstLive.views}</div>
            <p id="s05HeroDesc" class="s05-hero-desc k-pop" style="--d:280ms">${nl2br(firstLive.detail)}</p>
          </div>
          <div id="s05Ladder" class="s05-ladder">${liveItems}</div>
        </div>
      </section>
    `);

    /* SLIDE 06: VOD TOP 3 + LIVE CUMULATIVE VIEWS TOP 3 (EXACT 16:9 HORIZONTAL PODIUM) */
    function renderPodiumCol(heading, subLabel, arr, colIdx) {
      const top = arr[0];
      const runners = arr
        .slice(1)
        .map(
          (r, ri) => `
          <article class="s06-runner k-pop" style="--d:${240 + colIdx * 70 + ri * 70}ms">
            <div class="s06-runner__thumb">
              <img src="${r.thumb}" alt="${plain(r.title)}" loading="lazy" decoding="async" />
              <span class="s06-runner__badge">${r.rank}위 · ${r.date}</span>
            </div>
            <div class="s06-runner__body">
              <div class="s06-runner__views">${fmt(r.views)}회</div>
              <h4 class="s06-runner__title">${nl2br(r.title)}</h4>
              <p class="s06-runner__note">${nl2br(r.note)}</p>
            </div>
          </article>
        `
        )
        .join('');
      return `
        <div class="s06-col k-pop" style="--d:${140 + colIdx * 90}ms">
          <div class="s06-col-head">
            <h3>${heading}</h3>
            <span>${subLabel}</span>
          </div>
          <article class="s06-hero-card tilt-card">
            <div class="s06-hero-thumb-wrap">
              <img src="${top.thumb}" alt="${plain(top.title)}" loading="lazy" decoding="async" />
              <span class="s06-rank-flag">1위 · ${top.date}</span>
            </div>
            <div class="s06-hero-info">
              <div class="s06-hero-views">${fmt(top.views)}회</div>
              <h4 class="s06-hero-title">${nl2br(top.title)}</h4>
              <p class="s06-hero-note">${nl2br(top.note)}</p>
            </div>
          </article>
          <div class="s06-runners">${runners}</div>
        </div>
      `;
    }

    html.push(`
      <section class="slide slide--obsidian-bronze" data-surface="obsidian" data-cut="shutter-vertical" data-ribbon="TOP VOD & LIVE ARCHIVE" aria-label="본편 및 라이브 누적 조회수 TOP 3">
        ${renderHead(
          '본편 · 라이브 누적 조회수 TOP 3',
          '2026년 신규 게시 영상 기준 (12월 12일 공개 조회수 확인분)',
          '137,535회',
          '본편 최고 · 서풍의 광시곡 리마스터'
        )}
        <div class="s06-cols">
          ${renderPodiumCol('본편 영상 TOP 3', '공개 89편 중 최고 실적', D.vodTop3, 0)}
          ${renderPodiumCol('라이브 다시보기 포함 TOP 3', '공개 71편 누적 조회수', D.liveViewsTop3, 1)}
        </div>
      </section>
    `);

    /* SLIDE 07: SHORTS TOP 3 (DRENCHED GOLD POSTER TRIO WITH FAN-IN DEAL) */
    const maxShorts = D.shortsTop3[0].views;
    const shortsBars = D.shortsTop3
      .map(
        (s, i) => `
        <div class="s07-bar-item">
          <div class="s07-bar-item__head">
            <span>${s.rank}위 · ${s.barTitle || plain(s.title)}</span>
            <span>${fmt(s.views)}회</span>
          </div>
          <div class="s07-bar-item__track"><i style="width:${((s.views / maxShorts) * 100).toFixed(1)}%;--d:${230 + i * 85}ms"></i></div>
        </div>
      `
      )
      .join('');
    const fanAngles = ['-2.6deg', '0deg', '2.6deg'];
    const shortsPosters = D.shortsTop3
      .map(
        (s, i) => `
        <article class="s07-poster k-card-fan" style="--d:${150 + i * 95}ms;--fan-rot:${fanAngles[i]}">
          <div class="s07-poster__img">
            <img src="${s.thumb}" alt="${plain(s.title)}" loading="lazy" decoding="async" />
          </div>
          <div class="s07-poster__body">
            <div>
              <div class="s07-poster__head-row">
                <div class="s07-poster__views">${fmt(s.views)}회</div>
                <span class="s07-poster__rank">${s.rank}위 · ${s.date}</span>
              </div>
              <h3 class="s07-poster__title">${nl2br(s.title)}</h3>
            </div>
            <p class="s07-poster__note">${nl2br(s.note)}</p>
          </div>
        </article>
      `
      )
      .join('');

    const shortsSum = D.shortsTop3.reduce((acc, s) => acc + s.views, 0);
    const shortsPeak = D.shortsTop3[0].views;
    const shortsFormat = D.volume.formats.find((f) => f.id === 'shorts');
    html.push(`
      <section class="slide slide--gold" data-surface="gold" data-cut="slash-gold" data-ribbon="SHORTS ${fmt(shortsPeak)} PEAK" aria-label="쇼츠 조회수 TOP 3">
        ${renderHead(
          '쇼츠 조회수 TOP 3',
          `연간 ${shortsFormat ? shortsFormat.count : 101}편의 쇼츠 중 상위 3편만으로 누적 ${fmt(shortsSum)}회 달성`,
          `${fmt(shortsSum)}회`,
          '상위 3편 합산 조회수'
        )}
        <div class="s07-grid">
          <div class="s07-left">
            <div>
              <div class="s07-hero-num">${K.createSlotOdometer(shortsPeak, { baseDelay: 85, step: 34 })}<small>회</small></div>
              <p class="s07-hero-lead k-pop" style="--d:190ms">35초 단일 쇼츠로 51.2만 돌파<br />2026년 전체 영상 중 최다 조회수</p>
              <div class="analogy-pill analogy-pill--on-gold k-pop" style="--d:250ms;margin-top:16px">35초 영상 하나로 합산 207일치 시청 유발</div>
            </div>
            <div class="s07-bars k-pop" style="--d:270ms">${shortsBars}</div>
          </div>
          <div class="s07-posters">${shortsPosters}</div>
        </div>
      </section>
    `);

    /* SLIDE 08: TOP FRANCHISES LEADERBOARD & PROOF MONITOR */
    const maxFr = D.franchises[0].total;
    const frRows = D.franchises
      .map(
        (f, idx) => `
        <button type="button" class="s08-row k-pop ${idx === 0 ? 'is-active' : ''}" data-fidx="${idx}" style="--d:${110 + idx * 45}ms">
          <div class="s08-row__top">
            <span class="s08-row__name">${f.rank}위 · ${f.name}</span>
            <div class="s08-row__meta">
              <span class="s08-row__split">제목 ${f.inTitle} · 설명 ${f.inDesc}</span>
              <span class="s08-row__total">${f.total}편</span>
            </div>
          </div>
          <div class="s08-row__track">
            <div class="s08-row__fill" style="width:${((f.total / maxFr) * 100).toFixed(1)}%;--d:${180 + idx * 55}ms"></div>
          </div>
        </button>
      `
      )
      .join('');
    const fr0 = D.franchises[0];

    html.push(`
      <section class="slide slide--obsidian" data-surface="obsidian" data-cut="split-shear" data-ribbon="TOP GAME SERIES 2026" aria-label="올해 가장 많이 다룬 게임 시리즈">
        ${renderHead(
          '올해 가장 많이 다룬 게임 · 시리즈',
          `공개 ${D.volume.publicCount}편 제목 및 설명란 1차 색인 기준 (한 영상 내 중복 등장은 1편으로 합산)`,
          '30편 1위',
          '파이널 판타지 최다 등장'
        )}
        <div class="s08-grid">
          <div id="s08List" class="s08-list">${frRows}</div>
          <aside id="s08Monitor" class="s08-monitor k-slide-r" style="--d:200ms">
            <div class="s08-monitor__thumb">
              <img id="s08Thumb" src="${fr0.thumb}" alt="${fr0.name}" loading="lazy" decoding="async" />
            </div>
            <div class="s08-monitor__body">
              <div>
                <div id="s08Count" class="s08-monitor__count">${fr0.total}편 등장</div>
                <h3 id="s08Name" class="s08-monitor__name">${fr0.name}</h3>
                <p id="s08Desc" class="s08-monitor__desc">${nl2br(fr0.sample)}</p>
              </div>
              <div class="s08-row__split">제목 직접 표기 ${fr0.inTitle}편 · 설명란·챕터 확인 ${fr0.inDesc}편</div>
            </div>
          </aside>
        </div>
      </section>
    `);

    /* SLIDE 09: COMMUNITY & MARATHON RECORDS (EDITORIAL CREAM + ANALOGIES) */
    const cm = D.communityAndMarathon;
    const maxMar = cm.marathons[0].hours;
    const marRows = cm.marathons
      .map(
        (m, i) => `
        <div class="s09-ruler-row">
          <div class="s09-ruler-row__top">
            <span class="s09-ruler-row__title">${m.rank}위 · ${m.title} (${m.date})</span>
            <span class="s09-ruler-row__time">${m.runtime}</span>
          </div>
          <div class="s09-ruler-row__bar"><i style="width:${((m.hours / maxMar) * 100).toFixed(1)}%;--d:${240 + i * 75}ms"></i></div>
        </div>
      `
      )
      .join('');

    html.push(`
      <section class="slide slide--cream" data-surface="cream" data-cut="curtain-up" data-ribbon="COMMUNITY & 11H55M MARATHON" aria-label="커뮤니티 성장과 마라톤 기록">
        ${renderHead(
          '커뮤니티 온도와 마라톤 기록',
          '전년 동기 대비 두 자릿수 증가한 댓글 · 공유와 12시간에 육박한 최장 생방송',
          '25,000명+',
          '06. 22 채널 구독자 돌파'
        )}
        <div class="s09-body">
          <div class="s09-metrics">
            <div class="s09-metric k-pop" style="--d:130ms">
              <div class="s09-metric__val-row">
                <span class="s09-metric__val">${cm.netSubs}</span>
              </div>
              <div class="s09-metric__title">연간 구독자 순증</div>
              <div class="s09-metric__sub">${cm.milestone} · ${cm.subGainLoss}</div>
            </div>
            <div class="s09-metric k-pop" style="--d:190ms">
              <div class="s09-metric__val-row">
                <span class="s09-metric__val">${cm.comments}</span>
                <span class="s09-metric__delta">${cm.commentsYoY}</span>
              </div>
              <div class="s09-metric__title">추가된 댓글 · ${cm.commentsAnalogy}</div>
              <div class="s09-metric__sub">2025년 9,747개 → 2026년 10,878개</div>
            </div>
            <div class="s09-metric k-pop" style="--d:250ms">
              <div class="s09-metric__val-row">
                <span class="s09-metric__val">${cm.shares}</span>
                <span class="s09-metric__delta">${cm.sharesYoY}</span>
              </div>
              <div class="s09-metric__title">콘텐츠 공유 · ${cm.sharesAnalogy}</div>
              <div class="s09-metric__sub">2025년 6,379회 → 2026년 7,103회</div>
            </div>
          </div>

          <div class="s09-marathon k-pop" style="--d:240ms">
            <div class="s09-marathon__hero">
              <img src="${cm.marathons[0].thumb}" alt="${cm.marathons[0].title}" loading="lazy" decoding="async" />
              <div class="s09-marathon__stamp">
                <strong>11:54:58</strong>
                <span>${cm.marathonAnalogy}</span>
              </div>
            </div>
            <div>
              <h3 class="s09-ruler-head">연간 최장 러닝타임 방송 TOP 4</h3>
              <div class="s09-ruler-list">${marRows}</div>
            </div>
          </div>
        </div>
      </section>
    `);

    /* SLIDES 10–13: Q1–Q4 EDITORIAL BROADCAST COLLAGES */
    const qCuts = ['iris-frame', 'slash-gold', 'slash-gold', 'shutter-vertical'];
    D.quarters.forEach((q, qi) => {
      const surfaceClass =
        q.surface === 'gold'
          ? 'slide--gold'
          : q.surface === 'obsidian-bronze'
            ? 'slide--obsidian-bronze'
            : 'slide--obsidian';
      const dataSurface = q.surface === 'gold' ? 'gold' : 'obsidian';
      const subPhotos = q.subThumbs
        .map(
          (st, si) => `
          <figure class="sq-sub-photo k-pop" style="--d:${230 + si * 75}ms">
            <img src="${st.src}" alt="${st.label}" loading="lazy" decoding="async" />
            <figcaption class="sq-photo-cap">${st.label}</figcaption>
          </figure>
        `
        )
        .join('');

      let rightColHtml = '';
      if (q.spotlight) {
        const sp = q.spotlight;
        const ledgerHtml = sp.ledger
          .map(
            (item) => `
            <div class="sq-spotlight-stat">
              <strong>${item.val}</strong>
              <span>${item.label}</span>
            </div>
          `
          )
          .join('');
        rightColHtml = `
          <div class="sq-events sq-events--spotlight">
            <article class="sq-spotlight-card k-slide-r" style="--d:170ms">
              <div>
                <div class="sq-spotlight-date">${sp.date}</div>
                <div class="sq-spotlight-big">${sp.big}</div>
                <h3 class="sq-spotlight-title">${sp.title}</h3>
                <p class="sq-spotlight-desc">${sp.desc}</p>
                ${sp.analogy ? `<div class="analogy-pill analogy-pill--on-dark" style="margin-top:16px">${sp.analogy}</div>` : ''}
              </div>
              <div class="sq-spotlight-ledger">${ledgerHtml}</div>
            </article>
          </div>
        `;
      } else {
        const isDense = q.events.length >= 5;
        const evHtml = q.events
          .map(
            (ev, ei) => `
            <div class="sq-event k-slide-r" style="--d:${145 + ei * 55}ms">
              <div class="sq-event__date">${ev.date}</div>
              <div class="sq-event__text">${nl2br(ev.text)}</div>
            </div>
          `
          )
          .join('');
        rightColHtml = `<div class="sq-events ${isDense ? 'sq-events--dense' : ''}">${evHtml}</div>`;
      }

      html.push(`
        <section class="slide ${surfaceClass}" data-surface="${dataSurface}" data-cut="${qCuts[qi]}" data-ribbon="${q.q} ${q.span}" aria-label="${q.q} 주요 사건">
          ${renderHead(`${q.q} · ${q.headline}`, `${q.span} · ${q.stats}`, q.statBig, q.statMeta)}
          <div class="sq-grid">
            <div class="sq-collage">
              <figure class="sq-hero-photo k-pop" style="--d:130ms">
                <img src="${q.heroThumb}" alt="${q.heroCaption}" loading="lazy" decoding="async" />
                <figcaption class="sq-photo-cap">${q.heroCaption}</figcaption>
              </figure>
              <div class="sq-sub-photos">${subPhotos}</div>
            </div>
            ${rightColHtml}
          </div>
        </section>
      `);
    });

    /* SLIDE 14: GUEST & DEVELOPER INTERVIEW 6-FRAME CONTACT SHEET (DIAGONAL WAVE CASCADE) */
    const guestCards = D.guestsAndInterviews
      .map((g, gi) => {
        const row = Math.floor(gi / 2);
        const col = gi % 2;
        const diagDelay = 120 + (row + col) * 75;
        return `
        <button type="button" class="s14-card k-pop ${gi === 0 ? 'is-selected' : ''}" style="--d:${diagDelay}ms">
          <div class="s14-card__thumb">
            <img src="${g.thumb}" alt="${g.name} — ${plain(g.work)}" loading="lazy" decoding="async" />
          </div>
          <div class="s14-card__body">
            <div>
              <div class="s14-card__head">
                <span class="s14-card__date">${g.date}</span>
                <h3 class="s14-card__name">${g.name}</h3>
              </div>
              <div class="s14-card__work">${nl2br(g.work)}</div>
            </div>
            <p class="s14-card__desc">${nl2br(g.highlight)}</p>
          </div>
        </button>
      `;
      })
      .join('');

    html.push(`
      <section class="slide slide--cream" data-surface="cream" data-cut="curtain-up" data-ribbon="DEVELOPERS & SPECIAL GUESTS" aria-label="2026 게스트 및 개발자 인터뷰">
        ${renderHead(
          '2026 게스트 · 개발자 인터뷰',
          'PlayX4 · BIC 현장과 스튜디오에서 직접 만난 원작자 · 디렉터 · 스페셜 게스트 6선',
          '현장 & 초대석',
          '공식 공개 인터뷰 아카이브'
        )}
        <div id="s14Grid" class="s14-grid">${guestCards}</div>
      </section>
    `);

    /* SLIDE 15: WARM 12-MEMBER PIXEL-ART FAMILY WALL & STATIC FRONT TROPHY FINALE */
    const memberTiles = D.castCredits.members
      .map((m, mi) => {
        const row = Math.floor(mi / 4);
        const col = mi % 4;
        const waveDelay = 150 + (row + col) * 52;
        const avatarMedia = m.avatar
          ? `<img class="s15-pixel-img" src="${m.avatar}" alt="${m.name}" loading="lazy" decoding="async" />`
          : pixelAvatarSvg(m.pixelIcon);
        return `
          <div class="s15-member-card k-pop ${m.core ? 'is-core' : ''}" style="--d:${waveDelay}ms">
            <div class="s15-member-frame">
              ${avatarMedia}
            </div>
            <div class="s15-member-info">
              <strong class="s15-member-name">${m.name}</strong>
              <span class="s15-member-count">${m.count}</span>
            </div>
          </div>
        `;
      })
      .join('');

    html.push(`
      <section class="slide slide--obsidian" data-surface="obsidian" data-cut="iris-frame" data-ribbon="BALGULDAN GOTY 2026" aria-label="함께 만든 2026 피날레">
        <div class="s15-grid">
          <div class="s15-cast-stage k-pop" style="--d:90ms">
            <div class="s15-cast-header">
              <h2 class="s15-cast-headline">${K.kineticWords('함께 만든 2026 게임발굴단', 70, 42)}</h2>
              <p class="s15-cast-sub">${D.castCredits.note} · 공개 ${D.volume.publicCount}편과 회원 방송 ${D.volume.totalWithMemberCount - D.volume.publicCount}편의 여정</p>
            </div>
            <div class="s15-member-grid">${memberTiles}</div>
            <div class="s15-warm-footer k-pop" style="--d:420ms">
              <span>${D.castCredits.warmClosing}</span>
            </div>
          </div>

          <div class="s15-bridge k-slide-r" style="--d:180ms">
            <img class="s15-logo" src="${D.meta.logo}" alt="게임발굴단" loading="lazy" decoding="async" />
            <div class="s15-trophy-wrap">
              <div class="s15-trophy-aura" aria-hidden="true"></div>
              <img class="s15-trophy" src="${D.meta.trophyFront}" alt="발굴단 GOTY 트로피" loading="lazy" decoding="async" />
            </div>
            <div>
              <h2 class="s15-goty-title">발굴단 GOTY 2026</h2>
              <p class="s15-goty-sub">본 시상식 개막 · ${D.meta.ceremonyDate}</p>
            </div>
            <div class="s15-goty-summary">
              <span>${Math.round(D.heroViews.views2026 / 10000)}만 조회수</span>
              <span>·</span>
              <span>${D.volume.publicCount}편 공개</span>
              <span>·</span>
              <span>${D.volume.publicHours}시간의 기록</span>
            </div>
          </div>
        </div>
      </section>
    `);

    deckEl.innerHTML = html.join('');
    initInteractiveModules();
  }

  /* ===== LIVING INTERACTIVE CHART & SWITCHERS ===== */
  function initInteractiveModules() {
    // Slide 3 format selection
    const s03List = document.getElementById('s03FormatList');
    if (s03List) {
      s03List.addEventListener('click', (e) => {
        const row = e.target.closest('.s03-row');
        if (!row) return;
        [...s03List.children].forEach((el) => el.classList.toggle('is-selected', el === row));
      });
    }

    // Slide 4 Animated SVG 12-month hybrid column + spline chart + pulsing peak beacon
    const svg = document.getElementById('s04WaveSvg');
    if (svg) {
      let activeIdx = 8; // 9월 peak default
      const W = 1720;
      const H = 510;
      const padL = 74;
      const padR = 54;
      const padT = 62;
      const padB = 64;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const maxV = 1550000;
      const stepX = plotW / 12;

      const pts = D.monthly.map((m, i) => ({
        x: padL + stepX * i + stepX * 0.5,
        y: baseY - (m.views / maxV) * plotH,
        m,
        i,
      }));

      function smoothPath(points) {
        let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
        for (let i = 0; i < points.length - 1; i++) {
          const p0 = points[i === 0 ? 0 : i - 1];
          const p1 = points[i];
          const p2 = points[i + 1];
          const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
          const c1x = p1.x + (p2.x - p0.x) / 6;
          const c1y = p1.y + (p2.y - p0.y) / 6;
          const c2x = p2.x - (p3.x - p1.x) / 6;
          const c2y = p2.y - (p3.y - p1.y) / 6;
          d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        }
        return d;
      }

      const lineD = smoothPath(pts);

      function renderChart({ animateDraw = false } = {}) {
        const gridVals = [0, 500000, 1000000, 1500000];
        const grids = gridVals
          .map((gv) => {
            const gy = baseY - (gv / maxV) * plotH;
            const lbl = gv === 0 ? '0' : `${gv / 10000}만`;
            return `
              <line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="rgba(18,17,15,0.12)" stroke-width="1.5" />
              <text x="${padL - 14}" y="${(gy + 6).toFixed(1)}" text-anchor="end" fill="#575248" font-size="16" font-weight="700">${lbl}</text>
            `;
          })
          .join('');

        const bars = pts
          .map((p) => {
            const isSel = p.i === activeIdx;
            const bw = 66;
            const bh = baseY - p.y;
            const fill = isSel ? '#0b0a08' : p.m.peak ? '#e5b84b' : 'rgba(18,17,15,0.14)';
            const delay = 140 + p.i * 38;
            return `
              <g class="s04-bar" data-midx="${p.i}">
                <rect x="${(p.x - bw / 2).toFixed(1)}" y="${padT}" width="${bw}" height="${plotH}" fill="transparent" />
                <rect class="s04-col-rect" x="${(p.x - bw / 2).toFixed(1)}" y="${p.y.toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" rx="3" fill="${fill}" style="transform-origin:${p.x.toFixed(1)}px ${baseY}px;--d:${delay}ms" />
                ${
                  isSel
                    ? `<circle class="s04-beacon" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="10" fill="none" stroke="#e5b84b" stroke-width="3" style="transform-origin:${p.x.toFixed(1)}px ${p.y.toFixed(1)}px" />`
                    : ''
                }
                <circle class="s04-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isSel ? 8.5 : 5}" fill="${isSel ? '#e5b84b' : '#0b0a08'}" stroke="#fbf8f1" stroke-width="2.5" style="--d:${delay + 120}ms" />
                <text x="${p.x.toFixed(1)}" y="${baseY + 34}" text-anchor="middle" fill="${isSel ? '#0b0a08' : '#575248'}" font-size="20" font-weight="${isSel ? 900 : 700}">${p.m.m}</text>
              </g>
            `;
          })
          .join('');

        const labels = pts
          .map((p) => {
            const isSel = p.i === activeIdx;
            const valText = `${(p.m.views / 10000).toFixed(1)}만`;
            const delay = 140 + p.i * 38;
            const prevH = p.i > 0 ? pts[p.i - 1].y : p.y;
            const nextH = p.i < pts.length - 1 ? pts[p.i + 1].y : p.y;
            const steepNeighbor = Math.min(prevH, nextH) < p.y - 80;
            const yOff = steepNeighbor ? 34 : 26;
            const lblY = Math.max(30, p.y - yOff);
            return `
              <text class="s04-val-lbl" data-midx="${p.i}" x="${p.x.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" paint-order="stroke" stroke="#fbf8f1" stroke-width="11" stroke-linejoin="round" fill="${isSel || p.m.peak ? '#0b0a08' : '#575248'}" font-size="${isSel || p.m.peak ? 19 : 16}" font-weight="${isSel || p.m.peak ? 900 : 700}" style="--d:${delay + 150}ms;cursor:pointer">${valText}</text>
            `;
          })
          .join('');

        svg.innerHTML = `
          ${grids}
          ${bars}
          <path id="s04WaveLine" class="s04-wave-line ${animateDraw ? 'is-drawing' : 'is-drawn'}" d="${lineD}" fill="none" stroke="#0b0a08" stroke-width="3.5" stroke-linecap="round" style="pointer-events:none" />
          <g class="s04-labels">${labels}</g>
        `;

        if (animateDraw && !K.RM) {
          const lineEl = svg.querySelector('#s04WaveLine');
          if (lineEl && typeof lineEl.getTotalLength === 'function') {
            const len = Math.ceil(lineEl.getTotalLength());
            lineEl.style.strokeDasharray = `${len}`;
            lineEl.style.strokeDashoffset = `${len}`;
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                lineEl.classList.remove('is-drawing');
                lineEl.classList.add('is-drawn');
                lineEl.style.strokeDashoffset = '0';
              });
            });
          }
        }
      }

      function selectMonth(idx) {
        activeIdx = idx;
        const m = D.monthly[idx];
        document.getElementById('s04SelMonth').textContent = `${m.m} · ${fmt(m.views)}회`;
        document.getElementById('s04SelSub').textContent = `공개 ${m.count}편 (본편 ${m.vod} · 라이브 ${m.live} · 쇼츠 ${m.shorts}) · ${m.runtime}`;
        document.getElementById('s04SelEvent').textContent = m.event;
        const bar = document.getElementById('s04FooterBar');
        if (bar && !K.RM) {
          bar.animate(
            [
              { transform: 'translate3d(0, 8px, 0)', opacity: 0.72 },
              { transform: 'translate3d(0, 0, 0)', opacity: 1 },
            ],
            { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
        }
        renderChart({ animateDraw: false });
      }

      svg.addEventListener('click', (e) => {
        const g = e.target.closest('[data-midx]');
        if (!g) return;
        selectMonth(Number(g.dataset.midx));
      });

      // Expose entrance replay hook for app.js when Slide 04 enters!
      svg._replayWave = () => renderChart({ animateDraw: true });
      renderChart({ animateDraw: false });
    }

    // Slide 5 Live Peak Switcher (with animated title/analogy swap + odometer spin)
    const ladder = document.getElementById('s05Ladder');
    if (ladder) {
      ladder.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-lidx]');
        if (!btn) return;
        const idx = Number(btn.dataset.lidx);
        const lv = D.livePeaks[idx];
        [...ladder.children].forEach((c, ci) => c.classList.toggle('is-active', ci === idx));
        document.querySelectorAll('[data-lbg]').forEach((img) => {
          img.classList.toggle('is-active', Number(img.dataset.lbg) === idx);
        });
        const odoWrap = document.getElementById('s05PeakOdoWrap');
        odoWrap.innerHTML = K.createSlotOdometer(lv.peak, { baseDelay: 10, step: 28 });
        K.resetSlotOdometers(odoWrap);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => K.fireSlotOdometers(odoWrap));
        });
        const titleEl = document.getElementById('s05HeroTitle');
        const metaEl = document.getElementById('s05HeroMeta');
        const descEl = document.getElementById('s05HeroDesc');
        const analogyEl = document.getElementById('s05HeroAnalogy');
        titleEl.innerHTML = nl2br(lv.title);
        metaEl.textContent = `${lv.date} · 평균 동접 ${fmt(lv.avg)}명 · 누적 ${lv.views}`;
        descEl.innerHTML = nl2br(lv.detail);
        if (analogyEl) analogyEl.textContent = lv.analogy;

        if (!K.RM) {
          [analogyEl, titleEl, metaEl, descEl].forEach((el, i) => {
            if (!el) return;
            el.animate(
              [
                { transform: 'translate3d(0, 14px, 0)', opacity: 0.2 },
                { transform: 'translate3d(0, 0, 0)', opacity: 1 },
              ],
              { duration: 320, delay: i * 32, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
          });
        }
      });
    }

    // Slide 6 3D tilt on hero frames
    document.querySelectorAll('.tilt-card').forEach((card) => {
      if (K.RM) return;
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(1100px) rotateY(${(px * 6).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg) translate3d(0, -3px, 0)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });

    // Slide 8 Franchise Switcher (with crisp monitor zoom-settle animation)
    const s08List = document.getElementById('s08List');
    if (s08List) {
      s08List.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-fidx]');
        if (!btn) return;
        const idx = Number(btn.dataset.fidx);
        const f = D.franchises[idx];
        [...s08List.children].forEach((c, ci) => c.classList.toggle('is-active', ci === idx));
        const thumb = document.getElementById('s08Thumb');
        thumb.src = f.thumb;
        thumb.alt = f.name;
        document.getElementById('s08Count').textContent = `${f.total}편 등장`;
        document.getElementById('s08Name').textContent = f.name;
        document.getElementById('s08Desc').innerHTML = nl2br(f.sample);
        const splitLine = btn.closest('.s08-grid').querySelector('.s08-monitor__body .s08-row__split');
        if (splitLine) {
          splitLine.textContent = `제목 직접 표기 ${f.inTitle}편 · 설명란·챕터 확인 ${f.inDesc}편`;
        }
        if (!K.RM) {
          thumb.animate(
            [
              { transform: 'scale(1.07)', opacity: 0.65 },
              { transform: 'scale(1)', opacity: 1 },
            ],
            { duration: 360, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
        }
      });
    }

    // Slide 14 Guest Card selection
    const s14Grid = document.getElementById('s14Grid');
    if (s14Grid) {
      s14Grid.addEventListener('click', (e) => {
        const card = e.target.closest('.s14-card');
        if (!card) return;
        [...s14Grid.children].forEach((c) => c.classList.toggle('is-selected', c === card));
      });
    }
  }

  window.RecapRenderer = { buildAllSlides };
})();
