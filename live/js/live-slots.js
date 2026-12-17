/**
 * 2026 게임발굴단 GOTY 통합 본방송 덱 — 후속 작업자/모델 인수인계용 단일 슬롯 파일 (SSOT)
 *
 * [인수인계 가이드]
 * 렌더러(live-render.js)나 스타일(live-show.css) 수정 없이 이 파일의 값만 채우면
 * 오프닝 추첨 링크·QR, 사전 투표 참여율, 사전 시상 영상 6편, 부문별 썸네일 득표율 순위 6장,
 * GOTY 결선 TOP 6가 자동으로 활성화됩니다.
 *
 * [12/21 투표 마감 직후 원클릭 반영법]
 * Google Apps Script 웹앱(`?action=results&token=...`)이 반환한 JSON 전체를
 * 아래 `rawSheetExport`에 그대로 붙여넣으면 6개 부문 득표수·득표율(%)·순위별 썸네일이 자동 매핑됩니다.
 */
(function (W) {
  'use strict';

  const LIVE_SLOTS = {
    /**
     * [원클릭 자동 연동 슬롯]
     * scripts/goty-sheets-apps-script.gs 의 `?action=results&token=...` 응답 JSON을
     * 그대로 붙여넣으면 voteOverview · gotyNominees · awardResults · qaSession.questions 를 자동 생성함.
     */
    rawSheetExport: null,

    /**
     * 럭키드로우 응모 링크 · QR · 당첨 확정 규칙 (D-1 구글폼 생성 후 입력)
     */
    giveaway: {
      formShortUrl: '', // 예: 'https://forms.gle/AbCdEf123'
      qrImageSrc: '',   // 예: 'assets/qr-luckydraw.png'
      survivalRule: '호명 직후 60초 이내 유튜브 실시간 채팅 인증 필수 (미응답 시 즉시 재추첨)',
      rounds: {
        1: { time: '21:20', slots: 3, label: 'ROUND 1' },
        2: { time: '22:05', slots: 3, label: 'ROUND 2' },
        3: { time: '22:18', slots: 4, label: 'ROUND 3' },
      },
    },

    /**
     * 사전 투표 참여율 (첫 번째 시상 시작 직전 슬라이드 — 12/21 마감 후 입력)
     */
    voteOverview: {
      totalVoters: null,     // 예: 1240
      totalQuestions: null,  // 예: 186
      votePeriod: '2026. 12. 14 – 12. 21',
      gotyUniqueGames: null, // 예: 74
      categoryTurnout: {
        'clip-of-the-year': { votes: null },
        'replay-of-the-year': { votes: null },
        'member-of-the-year': { votes: null },
        'wizlo-like': { votes: null },
        'members-choice': { votes: null },
        'goty-open': { votes: null },
      },
    },

    /**
     * GOTY 결선 TOP 6 후보 슬롯 (12/21 주관식 집계 후 입력)
     * 항목 형식: { code: '01', title: '게임명', image: '../assets/games/xxx.webp' }
     */
    gotyNominees: [],

    /**
     * 6개 부문 사전 제작 시상 영상 슬롯
     * - videoSrc가 비어 있으면: 부문 타이틀 화면 표시 (OBS 미디어 소스 전환용)
     * - videoSrc에 MP4 경로를 넣으면: 슬라이드 내 풀스크린 <video> 재생기 활성화
     */
    awardVideos: {
      'clip-of-the-year': { videoSrc: '', posterSrc: '' },
      'replay-of-the-year': { videoSrc: '', posterSrc: '' },
      'member-of-the-year': { videoSrc: '', posterSrc: '' },
      'wizlo-like': { videoSrc: '', posterSrc: '' },
      'members-choice': { videoSrc: '', posterSrc: '' },
      'goty-open': { videoSrc: '', posterSrc: '' },
    },

    /**
     * 6개 부문 순위별 득표율 슬롯 (12/21 마감 후 입력)
     * rankings 배열 형식: [{ label: '후보명', votes: 312, pct: 34.5, image: '선택' }, ...]
     */
    awardResults: {
      'clip-of-the-year': { confirmed: false, totalVotes: null, rankings: [] },
      'replay-of-the-year': { confirmed: false, totalVotes: null, rankings: [] },
      'member-of-the-year': { confirmed: false, totalVotes: null, rankings: [] },
      'wizlo-like': { confirmed: false, totalVotes: null, rankings: [] },
      'members-choice': { confirmed: false, totalVotes: null, rankings: [] },
      'goty-open': { confirmed: false, totalVotes: null, rankings: [] },
    },

    /**
     * ASK THE CAST (Q&A) 슬롯
     * 대상: '발굴단 전체' | '노피디' | '루모' | '손야희' | '위즐로' (당일 참석 출연진 기준)
     */
    qaSession: {
      embedUrl: '',
      questions: [],
    },
  };

  /* ===== Google Apps Script exportResults_ JSON 자동 변환기 ===== */
  function mergeRawSheetExport(slots, gotyData, eventCfg) {
    const raw = slots.rawSheetExport;
    if (!raw || typeof raw !== 'object') return slots;

    if (typeof raw.totalVoters === 'number') slots.voteOverview.totalVoters = raw.totalVoters;
    if (typeof raw.totalQuestions === 'number') slots.voteOverview.totalQuestions = raw.totalQuestions;

    const keyMap = {
      clip: 'clip-of-the-year',
      replay: 'replay-of-the-year',
      member: 'member-of-the-year',
      wizlo: 'wizlo-like',
      membersChoice: 'members-choice',
      gotyTop30: 'goty-open',
    };

    const catsById = {};
    ((gotyData && gotyData.categories) || []).forEach((c) => {
      catsById[c.id] = c;
    });
    const members = (eventCfg && eventCfg.members) || [];

    if (raw.results && typeof raw.results === 'object') {
      Object.keys(keyMap).forEach((sheetKey) => {
        const catId = keyMap[sheetKey];
        const rows = Array.isArray(raw.results[sheetKey]) ? raw.results[sheetKey] : [];
        if (!rows.length) return;

        if (catId === 'goty-open') {
          slots.voteOverview.gotyUniqueGames = rows.length;
        }

        const sumVotes = rows.reduce((acc, r) => acc + (Number(r.votes) || 0), 0);
        slots.voteOverview.categoryTurnout[catId] = { votes: sumVotes };

        const catMeta = catsById[catId];
        const nominees = (catMeta && catMeta.nominees) || [];
        const findNominee = (lbl) => {
          if (catId === 'member-of-the-year') {
            const m = members.find((it) => it.name === lbl || lbl.includes(it.name));
            return m ? { title: m.name, image: '../' + m.avatar } : null;
          }
          return nominees.find((n) => n.title === lbl || lbl.includes(n.title) || n.title.includes(lbl));
        };

        const sortedRows = [...rows].sort((a, b) => (Number(b.votes) || 0) - (Number(a.votes) || 0));
        const limit = catId === 'replay-of-the-year' || catId === 'members-choice' || catId === 'member-of-the-year' ? 5 : 6;

        const rankings = sortedRows.slice(0, limit).map((r) => {
          const matched = findNominee(String(r.label || ''));
          const votes = Number(r.votes) || 0;
          const pct = sumVotes > 0 ? Number(((votes / sumVotes) * 100).toFixed(1)) : 0;
          return {
            label: String(r.label || ''),
            votes,
            pct,
            videoId: matched && matched.videoId ? matched.videoId : '',
            image: matched ? matched.image || '' : '',
          };
        });

        slots.awardResults[catId] = {
          confirmed: true,
          totalVotes: sumVotes,
          rankings,
        };

        if (catId === 'goty-open' && !slots.gotyNominees.length) {
          slots.gotyNominees = rankings.slice(0, 6).map((r, idx) => ({
            code: String(idx + 1).padStart(2, '0'),
            title: r.label,
            image: r.image || '',
          }));
        }
      });
    }

    if (Array.isArray(raw.questions) && raw.questions.length && !slots.qaSession.questions.length) {
      slots.qaSession.questions = raw.questions.filter((q) => q && q.content && q.target !== '이솝');
    }

    return slots;
  }

  /* ===== 리허설 레이아웃 검수용 DEMO 샘플 생성기 (?demo=1 또는 D 키 전용, 기본 OFF) ===== */
  function buildDemoSlots(baseSlots, gotyData, eventCfg) {
    const clone = JSON.parse(JSON.stringify(baseSlots));
    clone.giveaway.formShortUrl = 'https://forms.gle/GOTY2026LIVE';
    clone.voteOverview.totalVoters = 1284;
    clone.voteOverview.totalQuestions = 194;
    clone.voteOverview.gotyUniqueGames = 68;

    const cats = (gotyData && gotyData.categories) || [];
    const members = (eventCfg && eventCfg.members) || [];
    const demoWeights = [342, 278, 224, 176, 148, 116];

    cats.forEach((cat) => {
      let items = [];
      if (cat.type === 'member') {
        items = members.map((m) => ({
          title: m.name,
          image: '../' + m.avatar,
        }));
      } else if (Array.isArray(cat.nominees) && cat.nominees.length) {
        items = cat.nominees;
      } else {
        items = [
          { code: '01', title: '파이어 엠블렘 만자천홍', image: '../assets/games/fire-emblem-fortunes-weave.webp' },
          { code: '02', title: '팬텀 블레이드 제로', image: '../assets/games/phantom-blade-zero.webp' },
          { code: '03', title: '하늘의 궤적 2nd', image: '../assets/games/trails-sky-2nd.webp' },
          { code: '04', title: '창세기전 서풍의 광시곡 리마스터', image: '../assets/games/rhapsody-of-zephyr.webp' },
          { code: '05', title: '슬레이 더 스파이어 2', image: '../assets/games/slay-the-spire-2.webp' },
          { code: '06', title: '007 퍼스트 라이트', image: '../assets/games/007-first-light.webp' },
        ];
        clone.gotyNominees = items;
      }

      const sliceWeights = demoWeights.slice(0, items.length);
      const total = sliceWeights.reduce((a, b) => a + b, 0);
      clone.voteOverview.categoryTurnout[cat.id] = { votes: total };

      const rankings = items.map((it, idx) => {
        const v = sliceWeights[idx] || 80;
        return {
          label: it.title,
          votes: v,
          pct: Number(((v / total) * 100).toFixed(1)),
          videoId: it.videoId || '',
          image: it.image || '',
        };
      });

      clone.awardResults[cat.id] = {
        confirmed: true,
        isDemo: true,
        totalVotes: total,
        rankings,
      };
    });

    clone.qaSession.questions = [
      { target: '발굴단 전체', nickname: '시청자1', content: '2026년 방송 중 카메라 뒤에서 가장 크게 웃었던 비하인드 에피소드가 궁금합니다!' },
      { target: '루모', nickname: '시청자2', content: '바이오하자드 레퀴엠 11시간 55분 켠왕 끝났을 때 첫 마디가 뭐였나요?' },
      { target: '노피디', nickname: '시청자3', content: '올해 편집하면서 가장 공들였던 에피소드 한 편만 꼽는다면?' },
      { target: '손야희', nickname: '시청자4', content: '6월 합류 이후 발굴단 적응기 중 가장 기억에 남는 순간은 언제였나요?' },
      { target: '위즐로', nickname: '시청자5', content: '2027년 위즐로라이크 1호 후보로 벌써 눈여겨보고 있는 신작이 있나요?' },
    ];

    return clone;
  }

  W.GOTY_LIVE_SLOTS = LIVE_SLOTS;
  W.resolveGotyLiveSlots = function (useDemo) {
    const merged = mergeRawSheetExport(JSON.parse(JSON.stringify(W.GOTY_LIVE_SLOTS)), W.GOTY_DATA, W.BALGULDAN_EVENT);
    return useDemo ? buildDemoSlots(merged, W.GOTY_DATA, W.BALGULDAN_EVENT) : merged;
  };
})(window);
