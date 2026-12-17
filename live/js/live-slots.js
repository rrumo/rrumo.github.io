/**
 * 2026 게임발굴단 GOTY 통합 본방송 덱 — 후속 작업자/모델 인수인계용 단일 슬롯 파일 (SSOT)
 *
 * [다른 AI 모델 / 작업자 인수인계 가이드]
 * 렌더러(live-render.js)나 스타일(live-show.css)을 수정할 필요 없이 이 파일의 값만 채우면
 * 오프닝 추첨 링크·QR, 투표 참여 브리핑, 사전 시상 영상 6편, 수상 결과 & 득표율 인포그래픽 6장,
 * GOTY 주관식 결선 TOP 6, ASK THE CAST Q&A 보드가 자동으로 활성화됩니다.
 *
 * [가장 빠른 12/21 투표 마감 반영법]
 * Google Apps Script 웹앱(`?action=results&token=...`)이 반환한 JSON 전체를
 * 아래 `rawSheetExport`에 그대로 붙여넣으면 6개 부문 득표수·득표율(%)·1위 수상작·Q&A 목록이 자동 매핑됩니다.
 */
(function (W) {
  'use strict';

  const LIVE_SLOTS = {
    /**
     * [원클릭 자동 연동 슬롯]
     * scripts/goty-sheets-apps-script.gs 의 `?action=results&token=...` 응답 JSON을
     * 그대로 붙여넣으면 voteOverview · gotyNominees · awardResults · qaSession.questions 를 자동 생성함.
     * 예: { totalVoters: 842, totalQuestions: 126, results: { clip: [{label, votes}], ... }, questions: [...] }
     */
    rawSheetExport: null,

    /**
     * [0-4] 당일 실시간 럭키드로우 응모 링크 · QR · 고정 댓글 (D-1 구글폼 생성 후 입력)
     */
    giveaway: {
      formShortUrl: '', // 예: 'https://forms.gle/AbCdEf123' (비워두면 슬롯 대기 상태 표시)
      qrImageSrc: '',   // 예: 'assets/qr-luckydraw.png' (비워두면 QR 프레임 슬롯 표시)
      pinnedComment:
        '[발굴단 GOTY 2026 실시간 럭키드로우 응모] https://forms.gle/______ — 총 10명 추첨(3·3·4)! 유튜브 실시간 채팅 닉네임만 입력하면 응모 완료 (호명 후 60초 내 채팅 인증 필수)',
      survivalRule: '호명 직후 60초 이내 유튜브 실시간 채팅 인증 필수 (미응답 시 즉시 재추첨)',
      sponsors: ['CFK 게임 한정판', 'SEGA 패키지 · 코드 · 굿즈', 'CDPR 엣지러너 2 음료 & 굿즈', '발굴단 친필 사인 머그컵'],
      rounds: {
        1: {
          time: '21:20',
          timing: '시상식 전반 3부문 종료 직후',
          slots: 3,
          tierLabel: 'ROUND 1 · 워밍업 추첨 (3명)',
          items: [
            '발굴단 멤버 친필 사인 머그컵',
            'CDPR 사이버펑크: 엣지러너 2 음료수 & 공식 굿즈',
            '세가 디지털 게임 코드 & 공식 굿즈',
          ],
        },
        2: {
          time: '22:05',
          timing: '시상식 후반 3부문 & GOTY 발표 직후',
          slots: 3,
          tierLabel: 'ROUND 2 · 미들 티어 추첨 (3명)',
          items: [
            '세가 패키지 + 디지털 게임 코드 & 공식 굿즈',
            'CFK 게임 한정판 실물 패키지',
          ],
        },
        3: {
          time: '22:18',
          timing: 'ASK THE CAST Q&A 직후 피날레 (구글폼 마감)',
          slots: 4,
          tierLabel: 'ROUND 3 · FINALE 피날레 추첨 (4명 · 1등 포함)',
          items: [
            '1~3번째 슬롯: CFK 한정판 · 세가 스페셜 패키지 세트 (3명)',
            '4번째 마지막 슬롯: 피날레 1등 스페셜 대형 경품 / 멤버 애장품 (1명)',
          ],
        },
      },
    },

    /**
     * [0-5] 오프닝 사전 투표 참여 현황 브리핑 (무스포일러 집계 요약 — 12/21 마감 후 입력)
     * 주의: 후보별 실명 득표율은 본 시상식 스포일러 방지를 위해 각 부문 결과 슬라이드(awardResults)에서 공개함.
     */
    voteOverview: {
      totalVoters: null,       // 예: 1240 (숫자 입력 시 슬롯 오도미터 작동)
      totalQuestions: null,    // 예: 186
      votePeriod: '2026. 12. 14 – 12. 21 (8일간 · 100% 시청자 투표)',
      closestMarginNote: '',   // 예: '최소 표차 부문 1·2위 격차 단 11표 (1.2%p)'
      gotyUniqueGames: null,   // 예: 74 (주관식 GOTY에 언급된 서로 다른 게임 수)
      // 부문별 유효 참여 표수 또는 응답률 메모 (선택 입력)
      categoryTurnout: {
        'clip-of-the-year': { votes: null, note: '객관식 6후보 · 채널 명영상 결산' },
        'replay-of-the-year': { votes: null, note: '객관식 5후보 · 다시 만난 명작' },
        'member-of-the-year': { votes: null, note: '객관식 5후보 · 고정 멤버 활약상' },
        'wizlo-like': { votes: null, note: '객관식 6후보 · 위즐로 엄선 큐레이션' },
        'members-choice': { votes: null, note: '객관식 5후보 · 멤버 5인 각 1선' },
        'goty-open': { votes: null, note: '주관식 100% · 시청자 직접 입력' },
      },
    },

    /**
     * [0-6 부문 06] 주관식 GOTY 결선 TOP 6 후보 슬롯 (12/21 주관식 집계 후 입력)
     * 항목 형식: { code: '01', title: '게임명', studio: '개발사/유통사', image: '../assets/games/xxx.webp' }
     */
    gotyNominees: [],

    /**
     * [0-7] 6개 부문 사전 제작 시상 영상 슬롯
     * - videoSrc가 비어 있으면: OBS 미디어 소스 풀스크린 전환용 방송 큐(Cue) 스테이지로 표시됨
     * - videoSrc에 로컬/호스팅 MP4 경로를 넣으면: 슬라이드 내 1080p <video> 재생기가 즉시 활성화됨
     */
    awardVideos: {
      'clip-of-the-year': {
        videoSrc: '',
        posterSrc: '',
        runtime: '약 2분 10초',
        presenter: '루모 기본 호명 (깜짝 시상자 섭외 시 보이스 교체)',
        cueNote: 'OBS 풀스크린 미디어 소스 송출 후 결과 인포그래픽 슬라이드로 복귀',
      },
      'replay-of-the-year': {
        videoSrc: '',
        posterSrc: '',
        runtime: '약 2분 10초',
        presenter: '루모 기본 호명 (깜짝 시상자 섭외 시 보이스 교체)',
        cueNote: '오케스트라 메들리 BGM 포함 사전 완결본 풀스크린 송출',
      },
      'member-of-the-year': {
        videoSrc: '',
        posterSrc: '',
        runtime: '약 2분 10초',
        presenter: '루모 기본 호명 (깜짝 시상자 섭외 시 보이스 교체)',
        cueNote: '멤버 5인 연간 활약 하이라이트 몽타주 송출',
      },
      'wizlo-like': {
        videoSrc: '',
        posterSrc: '',
        runtime: '약 2분 10초',
        presenter: '위즐로 직접 낭독 · 호명 확정',
        cueNote: '위즐로 선녹음 보이스 & 후보 6작품 하이라이트 송출',
      },
      'members-choice': {
        videoSrc: '',
        posterSrc: '',
        runtime: '약 2분 10초',
        presenter: '루모 기본 호명 (깜짝 시상자 섭외 시 보이스 교체)',
        cueNote: '멤버별 추천작 5선 하이라이트 & 수상작 호명 영상 송출',
      },
      'goty-open': {
        videoSrc: '',
        posterSrc: '',
        runtime: '약 2분 30초',
        presenter: '12/21 마감 집계 후 루모 단독 호명',
        cueNote: '주관식 TOP 6 결선 몽타주 & 2026 최종 GOTY 발표 영상 송출',
      },
    },

    /**
     * [0-8] 6개 부문 수상 결과 & 득표율 인포그래픽 슬롯 (12/21 마감 후 입력)
     * rankings 배열 형식: [{ label: '후보명', votes: 312, pct: 34.5, sub: '보조설명', image: '선택' }, ...]
     * (pct를 생략해도 votes 합계 또는 totalVotes 기준으로 렌더러가 자동 % 계산!)
     */
    awardResults: {
      'clip-of-the-year': { confirmed: false, totalVotes: null, winnerLabel: '', winnerSub: '', winnerImage: '', highlightNote: '', rankings: [] },
      'replay-of-the-year': { confirmed: false, totalVotes: null, winnerLabel: '', winnerSub: '', winnerImage: '', highlightNote: '', rankings: [] },
      'member-of-the-year': { confirmed: false, totalVotes: null, winnerLabel: '', winnerSub: '', winnerImage: '', highlightNote: '', rankings: [] },
      'wizlo-like': { confirmed: false, totalVotes: null, winnerLabel: '', winnerSub: '', winnerImage: '', highlightNote: '', rankings: [] },
      'members-choice': { confirmed: false, totalVotes: null, winnerLabel: '', winnerSub: '', winnerImage: '', highlightNote: '', rankings: [] },
      'goty-open': {
        confirmed: false,
        totalVotes: null,
        winnerLabel: '',
        winnerSub: '',
        winnerImage: '',
        highlightNote: '',
        voterQuotes: [], // 주관식 GOTY 시청자 추천 한줄 코멘트 배열 (예: ['올해 JRPG 전투 시스템의 정점 — 닉네임'])
        rankings: [],
      },
    },

    /**
     * [0-10] ASK THE CAST (Q&A) 슬롯
     * - embedUrl: 별도 제작한 Q&A 표시 웹페이지 URL이 있으면 입력 (예: '../qa/?clean=1'). 입력 시 슬라이드 내 스테이지에 바로 연결됨.
     * - questions: 자체 내장 Q&A 스포트라이트 보드용 질문 배열
     *   형식: { target: '발굴단 전체' | '노피디' | '루모' | '손야희' | '위즐로' | '이솝', nickname: '닉네임', content: '질문 본문' }
     */
    qaSession: {
      embedUrl: '',
      questions: [],
    },
  };

  /* ===== Google Apps Script exportResults_ JSON 자동 변환기 ===== */
  function mergeRawSheetExport(slots, gotyData) {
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

    if (raw.results && typeof raw.results === 'object') {
      Object.keys(keyMap).forEach((sheetKey) => {
        const catId = keyMap[sheetKey];
        const rows = Array.isArray(raw.results[sheetKey]) ? raw.results[sheetKey] : [];
        if (!rows.length) return;

        const sumVotes = rows.reduce((acc, r) => acc + (Number(r.votes) || 0), 0);
        slots.voteOverview.categoryTurnout[catId] = Object.assign(
          {},
          slots.voteOverview.categoryTurnout[catId],
          { votes: sumVotes }
        );

        const catMeta = catsById[catId];
        const nominees = (catMeta && catMeta.nominees) || [];
        const findNominee = (lbl) =>
          nominees.find((n) => n.title === lbl || lbl.includes(n.title) || n.title.includes(lbl));

        const rankings = rows.slice(0, catId === 'goty-open' ? 8 : 6).map((r) => {
          const matched = findNominee(String(r.label || ''));
          const votes = Number(r.votes) || 0;
          const pct = sumVotes > 0 ? Number(((votes / sumVotes) * 100).toFixed(1)) : 0;
          return {
            label: String(r.label || ''),
            votes,
            pct,
            sub: matched ? matched.studio || '' : '',
            image: matched ? matched.image || '' : '',
          };
        });

        const top = rankings[0];
        const second = rankings[1];
        slots.awardResults[catId] = Object.assign({}, slots.awardResults[catId], {
          confirmed: true,
          totalVotes: sumVotes,
          winnerLabel: top ? top.label : '',
          winnerSub: top ? top.sub : '',
          winnerImage: top ? top.image : '',
          highlightNote:
            top && second
              ? `1·2위 표차 ${(top.votes - second.votes).toLocaleString('ko-KR')}표 (${(top.pct - second.pct).toFixed(1)}%p 격차)`
              : '',
          rankings,
        });

        if (catId === 'goty-open' && !slots.gotyNominees.length) {
          slots.gotyNominees = rankings.slice(0, 6).map((r, idx) => ({
            code: String(idx + 1).padStart(2, '0'),
            title: r.label,
            studio: `주관식 결선 TOP ${idx + 1}`,
            image: r.image || '',
          }));
        }
      });
    }

    if (Array.isArray(raw.questions) && raw.questions.length && !slots.qaSession.questions.length) {
      slots.qaSession.questions = raw.questions.filter((q) => q && q.content);
    }

    return slots;
  }

  /* ===== 리허설 레이아웃 검수용 DEMO 샘플 생성기 (?demo=1 또는 D 키 전용, 기본 OFF) ===== */
  function buildDemoSlots(baseSlots, gotyData, eventCfg) {
    const clone = JSON.parse(JSON.stringify(baseSlots));
    clone.giveaway.formShortUrl = 'https://forms.gle/DEMO2026GOTY';
    clone.voteOverview.totalVoters = 1284;
    clone.voteOverview.totalQuestions = 194;
    clone.voteOverview.gotyUniqueGames = 68;
    clone.voteOverview.closestMarginNote = '[DEMO] 올해의 리플레이 1·2위 격차 18표 (1.4%p 접전)';

    const cats = (gotyData && gotyData.categories) || [];
    const members = (eventCfg && eventCfg.members) || [];
    const demoWeights = [342, 278, 224, 176, 148, 116];

    cats.forEach((cat) => {
      let items = [];
      if (cat.type === 'member') {
        items = members.map((m) => ({
          title: m.name,
          studio: '고정 출연진',
          image: '../' + m.avatar,
        }));
      } else if (Array.isArray(cat.nominees) && cat.nominees.length) {
        items = cat.nominees;
      } else {
        items = [
          { code: '01', title: '파이어 엠블렘 만자천홍', studio: '닌텐도', image: '../assets/games/fire-emblem-fortunes-weave.webp' },
          { code: '02', title: '팬텀 블레이드 제로', studio: 'S-GAME', image: '../assets/games/phantom-blade-zero.webp' },
          { code: '03', title: '하늘의 궤적 2nd', studio: '니혼 팔콤', image: '../assets/games/trails-sky-2nd.webp' },
          { code: '04', title: '창세기전 서풍의 광시곡 리마스터', studio: '나인서클즈', image: '../assets/games/rhapsody-of-zephyr.webp' },
          { code: '05', title: '슬레이 더 스파이어 2', studio: '메가 크릿', image: '../assets/games/slay-the-spire-2.webp' },
          { code: '06', title: '007 퍼스트 라이트', studio: 'IO 인터랙티브', image: '../assets/games/007-first-light.webp' },
        ];
        clone.gotyNominees = items;
      }

      const sliceWeights = demoWeights.slice(0, items.length);
      const total = sliceWeights.reduce((a, b) => a + b, 0);
      clone.voteOverview.categoryTurnout[cat.id] = {
        votes: total,
        note: (clone.voteOverview.categoryTurnout[cat.id] || {}).note || '',
      };

      const rankings = items.map((it, idx) => {
        const v = sliceWeights[idx] || 80;
        return {
          label: it.title,
          votes: v,
          pct: Number(((v / total) * 100).toFixed(1)),
          sub: it.studio || '',
          image: it.image || '',
        };
      });

      clone.awardResults[cat.id] = {
        confirmed: true,
        isDemo: true,
        totalVotes: total,
        winnerLabel: rankings[0].label,
        winnerSub: rankings[0].sub,
        winnerImage: rankings[0].image,
        highlightNote: `[DEMO] 1·2위 표차 ${rankings[0].votes - rankings[1].votes}표 (${(rankings[0].pct - rankings[1].pct).toFixed(1)}%p)`,
        voterQuotes:
          cat.id === 'goty-open'
            ? [
                '[DEMO] 전략성과 서사 완성도를 모두 잡은 올해 최고의 타이틀 — 발굴단원_A',
                '[DEMO] 밤새 패드를 놓지 못하게 만든 압도적 몰입감 — 콘솔러버_B',
              ]
            : [],
        rankings,
      };
    });

    clone.qaSession.questions = [
      { target: '발굴단 전체', nickname: 'DEMO_시청자1', content: '2026년 방송 중 카메라 뒤에서 가장 크게 웃었던 비하인드 에피소드가 궁금합니다!' },
      { target: '루모', nickname: 'DEMO_시청자2', content: '바이오하자드 레퀴엠 11시간 55분 켠왕 끝났을 때 첫 마디가 뭐였나요?' },
      { target: '노피디', nickname: 'DEMO_시청자3', content: '올해 편집하면서 가장 공들였던 에피소드 한 편만 꼽는다면?' },
      { target: '손야희', nickname: 'DEMO_시청자4', content: '6월 합류 이후 발굴단 적응기 중 가장 기억에 남는 순간은 언제였나요?' },
      { target: '위즐로', nickname: 'DEMO_시청자5', content: '2027년 위즐로라이크 1호 후보로 벌써 눈여겨보고 있는 신작이 있나요?' },
      { target: '이솝', nickname: 'DEMO_시청자6', content: '지스타 4개 부스 교대 생중계 당시 현장에서 가장 아찔했던 순간은?' },
    ];

    return clone;
  }

  W.GOTY_LIVE_SLOTS = LIVE_SLOTS;
  W.resolveGotyLiveSlots = function (useDemo) {
    const merged = mergeRawSheetExport(JSON.parse(JSON.stringify(W.GOTY_LIVE_SLOTS)), W.GOTY_DATA);
    return useDemo ? buildDemoSlots(merged, W.GOTY_DATA, W.BALGULDAN_EVENT) : merged;
  };
})(window);
