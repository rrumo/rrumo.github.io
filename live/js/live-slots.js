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
    rawSheetExport: {
      totalVoters: 302,
      totalQuestions: 108,
      gotyUniqueGames: 41,
      results: {
        clip: [
          { label: '우리를 가장 긁히게 했던 댓글들', votes: 94 },
          { label: '믿었던 친구에게 산 스팀덱이 벽돌이 되었습니다', votes: 65 },
          { label: "게임보다 먼저 기억나는 건 '패키지'였습니다", votes: 50 },
          { label: '지금해도 재밌는 메가드라이브 명작 TOP 7', votes: 41 },
          { label: "28년 만에 돌아온 '창세기전 서풍의 광시곡 리마스터', 뭐가 달라졌나?", votes: 36 },
          { label: '드래곤 퀘스트 7 리이매진드 체험판 후기', votes: 12 },
        ],
        replay: [
          { label: '파이널 판타지 6', votes: 126 },
          { label: '페르소나 5 로얄', votes: 55 },
          { label: '페르소나 4 골든', votes: 41 },
          { label: '파이널 판타지 3', votes: 20 },
          { label: '언더테일', votes: 12 },
        ],
        member: [
          { label: '루모', votes: 110 },
          { label: '위즐로', votes: 76 },
          { label: '이솝', votes: 29 },
          { label: '손야희', votes: 26 },
          { label: '노피디', votes: 23 },
        ],
        wizlo: [
          { label: '파이어 엠블렘 만자천홍', votes: 118 },
          { label: '창세기전 외전: 서풍의 광시곡 리마스터', votes: 46 },
          { label: '교토 재너두 앵화한무', votes: 42 },
          { label: '모험가 엘리엇의 천년 이야기', votes: 32 },
          { label: '명일방주: 엔드필드', votes: 18 },
          { label: '킹덤 러쉬 6: 제네시스', votes: 3 },
        ],
        membersChoice: [
          { label: '하늘의 궤적 2nd', votes: 88 },
          { label: '파이널 판타지 레조넌스', votes: 83 },
          { label: '팬텀 블레이드 제로', votes: 56 },
          { label: '월희 -A piece of blue glass moon-', votes: 19 },
          { label: '캐슬바니아: 벨몬트의 저주', votes: 15 },
        ],
        gotyTop30: [
          { label: 'GTA 6', votes: 49 },
          { label: '젤다의 전설: 시간의 오카리나', votes: 43 },
          { label: '붉은사막', votes: 19 },
          { label: '바이오하자드 레퀴엠', votes: 16 },
          { label: '하늘의 궤적 the 2nd', votes: 15 },
          { label: '파이널 판타지 레조넌스', votes: 12 },
          { label: '파이어 엠블렘 만자천홍', votes: 9 },
          { label: '귀무자: 검의 길', votes: 7 },
          { label: '포켓몬 포코피아', votes: 7 },
          { label: '팬텀 블레이드 제로', votes: 6 },
          { label: '프래그마타', votes: 5 },
          { label: '드래곤 퀘스트 VII 리이매진드', votes: 3 },
          { label: '에이스 컴뱃 8', votes: 3 },
          { label: '창세기전 외전: 서풍의 광시곡 리마스터', votes: 2 },
          { label: '콜 오브 듀티: 모던 워페어 4', votes: 2 },
          { label: '퀸즈도메인', votes: 2 },
          { label: '007퍼스트라이트', votes: 1 },
          { label: '33원정대', votes: 1 },
          { label: 'The 7th Guest Remake', votes: 1 },
          { label: 'Well Dweller', votes: 1 },
          { label: 'mlb더쇼26', votes: 1 },
          { label: '닌자가이덴 블랙', votes: 1 },
          { label: '데스스트랜딩2', votes: 1 },
          { label: '덴샤어택', votes: 1 },
          { label: '드래곤즈도그마2 다크어리즌', votes: 1 },
          { label: '드래곤퀘스트몬스터즈4', votes: 1 },
          { label: '레이튼 교수와 증기의 신세계', votes: 1 },
          { label: '리듬 천국', votes: 1 },
          { label: '명조', votes: 1 },
          { label: '미나 더 할로워', votes: 1 },
          { label: '스플래툰 레이더스', votes: 1 },
          { label: '실버팰리스', votes: 1 },
          { label: '어쌔신크리드 블랙플래그', votes: 1 },
          { label: '용과같이 극1 극2', votes: 1 },
          { label: '제노블3 스위치2 에디션', votes: 1 },
          { label: '젤다', votes: 1 },
          { label: '진삼2 리마스터', votes: 1 },
          { label: '친구모아 아일랜드', votes: 1 },
          { label: '프로야구 스피리츠 2026', votes: 1 },
          { label: '하늘의 궤적', votes: 1 },
          { label: '하늘의궤적', votes: 1 },
        ],
      },
      questions: [],
    },

    /**
     * 럭키드로우 응모 링크 · QR · 당첨 확정 규칙 (balguldan.me/luckydraw/ 직결)
     */
    giveaway: {
      formShortUrl: 'balguldan.me/luckydraw',
      qrImageSrc: 'assets/qr-luckydraw.png',
      survivalRule: '호명 직후 60초 이내 유튜브 실시간 채팅 인증 필수 (미응답 시 즉시 재추첨)',
      rounds: {
        1: { time: '21:20', slots: 5, label: 'ROUND 1' },
        2: { time: '22:05', slots: 5, label: 'ROUND 2' },
        3: { time: '22:18', slots: 4, label: 'ROUND 3' },
        4: { time: '22:25', slots: 1, label: 'FINAL', isGrandFinale: true },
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
    gotyNominees: [
      { code: '01', title: 'GTA 6', image: '../assets/games/gta-6.webp' },
      { code: '02', title: '젤다의 전설: 시간의 오카리나', image: '../assets/games/zelda-oot.webp' },
      { code: '03', title: '붉은사막', image: '../assets/games/crimson-desert.webp' },
      { code: '04', title: '바이오하자드 레퀴엠', image: '../assets/games/re-requiem.webp' },
      { code: '05', title: '하늘의 궤적 2nd', image: '../assets/games/trails-sky-2nd.webp' },
      { code: '06', title: '파이널 판타지 레조넌스', image: '../assets/games/ff-resonance.webp' },
    ],

    /**
     * 6개 부문 사전 제작 시상 영상 슬롯
     * - videoSrc가 비어 있으면: 부문 타이틀 화면 표시 (OBS 미디어 소스 전환용)
     * - videoSrc에 MP4 경로를 넣으면: 슬라이드 내 풀스크린 <video> 재생기 활성화
     */
    awardVideos: {
      'clip-of-the-year': { videoSrc: 'assets/awards/01-v8.mp4', posterSrc: 'assets/awards/01-v8.webp' },
      'replay-of-the-year': { videoSrc: 'assets/awards/02-v8.mp4', posterSrc: 'assets/awards/02-v8.webp' },
      'member-of-the-year': { videoSrc: 'assets/awards/03-v8.mp4?v=2', posterSrc: 'assets/awards/03-v8.webp' },
      'wizlo-like': { videoSrc: 'assets/awards/04-v8.mp4', posterSrc: 'assets/awards/04-v8.webp' },
      'members-choice': { videoSrc: 'assets/awards/05-v8.mp4', posterSrc: 'assets/awards/05-v8.webp' },
      'goty-open': { videoSrc: 'assets/awards/06-v8.mp4', posterSrc: 'assets/awards/06-v8.webp' },
    },

    /**
     * S50 엔딩 크레딧 영상 슬롯 (DOS 1080p60)
     */
    endingVideo: {
      videoSrc: 'assets/ending/ending-credits-2026-dos.mp4',
      posterSrc: '',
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

  /* ===== GOTY 자유 표기 중복 자동 정규화기 (sync_live_sheet.py 동일 규칙) ===== */
  const GOTY_CANONICAL_RULES = [
    ['GTA 6', /gta6|grandtheftautovi|grandtheftauto6/],
    ['젤다의 전설: 시간의 오카리나', /시간의오카리나|시간의오까네|젤다시오/],
    ['붉은사막', /붉은사막|븕은사막/],
    ['바이오하자드 레퀴엠', /바이오하자드\d*레퀴엠|바하\d*레퀴엠|residentevilrequiem/],
    ['하늘의 궤적 2nd', /하늘의궤적(?:the)?2|하궤2|1rd2rd/],
    ['파이널 판타지 레조넌스', /파이널판타지레조[넌런]스|파판레조[넌런]스/],
    ['파이어 엠블렘 만자천홍', /파이어엠블렘만자천홍|만자천홍/],
    ['귀무자: 검의 길', /귀무자/],
    ['팬텀 블레이드 제로', /[팬펜]텀블레이드(?:제로|0)|팬블제/],
    ['포켓몬 포코피아', /포코피아/],
    ['드래곤 퀘스트 VII 리이매진드', /드래곤퀘스트(?:7|vii)|드퀘7/],
    ['에이스 컴뱃 8', /에이스컴뱃8/],
    ['콜 오브 듀티: 모던 워페어 4', /콜[오옵]브?듀티모던워페어4/],
    ['창세기전 외전: 서풍의 광시곡 리마스터', /서풍의광시곡/],
  ];

  const GOTY_COVER_MAP = {
    'GTA 6': '../assets/games/gta-6.webp',
    '젤다의 전설: 시간의 오카리나': '../assets/games/zelda-oot.webp',
    '붉은사막': '../assets/games/crimson-desert.webp',
    '바이오하자드 레퀴엠': '../assets/games/re-requiem.webp',
    '하늘의 궤적 2nd': '../assets/games/trails-sky-2nd.webp',
    '파이널 판타지 레조넌스': '../assets/games/ff-resonance.webp',
  };

  function canonicalizeGotyTitle(raw) {
    const s = String(raw || '').trim();
    if (!s || s === '7.0' || s === '7' || /^\d+(\.\d+)?$/.test(s)) return '';
    const key = s.replace(/[^0-9a-zA-Z가-힣]/g, '').toLowerCase();
    if (!key) return '';
    for (let i = 0; i < GOTY_CANONICAL_RULES.length; i++) {
      if (GOTY_CANONICAL_RULES[i][1].test(key)) return GOTY_CANONICAL_RULES[i][0];
    }
    return s;
  }

  /* ===== Google Apps Script exportResults_ JSON 자동 변환기 ===== */
  function mergeRawSheetExport(slots, gotyData, eventCfg) {
    const raw = slots.rawSheetExport;
    if (!raw || typeof raw !== 'object') return slots;

    if (typeof raw.totalVoters === 'number') slots.voteOverview.totalVoters = raw.totalVoters;
    if (typeof raw.totalQuestions === 'number') slots.voteOverview.totalQuestions = raw.totalQuestions;
    if (typeof raw.gotyUniqueGames === 'number') slots.voteOverview.gotyUniqueGames = raw.gotyUniqueGames;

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
        let rows = Array.isArray(raw.results[sheetKey]) ? raw.results[sheetKey] : [];
        if (!rows.length) return;

        if (catId === 'goty-open') {
          const mergedMap = {};
          rows.forEach((r) => {
            const canon = canonicalizeGotyTitle(r.label);
            if (!canon) return;
            mergedMap[canon] = (mergedMap[canon] || 0) + (Number(r.votes) || 0);
          });
          rows = Object.keys(mergedMap).map((label) => ({ label, votes: mergedMap[label] }));
          if (typeof raw.gotyUniqueGames !== 'number') {
            slots.voteOverview.gotyUniqueGames = rows.length;
          }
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
          if (catId === 'goty-open' && GOTY_COVER_MAP[lbl]) {
            return { title: lbl, image: GOTY_COVER_MAP[lbl] };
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
