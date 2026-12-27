// 2026 게임발굴단 GOTY — Single Source of Truth (SSOT)
// 홈페이지(/), 투표(/vote/), 룰렛(/roulette/)이 공통 참조하는 이벤트 설정 및 상태 머신.
(function (W) {
  "use strict";

  const SCHEDULE = {
    voteOpenAt: "2026-12-14T00:00:00+09:00",
    voteCloseAt: "2026-12-21T23:59:59+09:00",
    luckyDrawCloseAt: "2026-12-30T23:59:59+09:00",
    liveStartAt: "2026-12-30T20:00:00+09:00",
    liveEndAt: "2026-12-30T22:30:00+09:00",
    liveDateUtc: [2026, 11, 30], // JS month 0-indexed (11 = Dec)
    displayVotePeriod: "12.14 – 12.21",
    displayLiveShort: "12.30 (수) 20:00",
    displayLiveFull: "12월 30일 (수) 20:00",
    displayLiveDate: "2026. 12. 30 20:00",
    displayLiveRange: "2026. 12. 30 · 20:00 – 22:30"
  };

  const MEMBERS = [
    { id: "nohpd", name: "노피디", avatar: "assets/members/nohpd.png", inLanding: true, recapSlug: "nopd" },
    { id: "rrumo", name: "루모", avatar: "assets/members/rrumo.png", inLanding: true, recapSlug: "rumo" },
    { id: "sonyahee", name: "손야희", avatar: "assets/members/sonyahee.png", inLanding: true, recapSlug: "sonyahee" },
    { id: "weezlo", name: "위즐로", avatar: "assets/members/weezlo.png", inLanding: true, recapSlug: "weazlo" },
    { id: "aesop", name: "이솝", avatar: "assets/members/aesop.png", inLanding: false, recapSlug: "aesop" }
  ];

  const CATEGORIES = [
    {
      id: "clip-of-the-year",
      indexLabel: "01",
      en: "VIDEO OF THE YEAR",
      type: "clip",
      title: "올해의 영상",
      description: "올해 게임발굴단 채널 최고의 명영상은?",
      art: "radial-gradient(circle at 22% 82%, rgba(229,184,75,.38), transparent 58%), #131210"
    },
    {
      id: "replay-of-the-year",
      indexLabel: "02",
      en: "REPLAY OF THE YEAR",
      type: "clip",
      fiveGrid: true,
      title: "올해의 리플레이",
      description: "신작은 아니지만, 영상으로 다시 만나 가장 반가웠던 게임은?",
      art: "radial-gradient(circle at 28% 24%, rgba(255,255,255,.14), transparent 52%), radial-gradient(circle at 80% 90%, rgba(229,184,75,.32), transparent 58%), #111114"
    },
    {
      id: "member-of-the-year",
      indexLabel: "03",
      en: "MEMBER OF THE YEAR",
      type: "member",
      title: "올해의 멤버",
      description: "올해 가장 빛나는 활약을 보여준 멤버는?",
      nomineeIds: ["nohpd", "rrumo", "sonyahee", "weezlo", "aesop"],
      art: "radial-gradient(circle at 50% 18%, rgba(246,220,141,.32), transparent 58%), #131211"
    },
    {
      id: "wizlo-like",
      indexLabel: "04",
      en: "WIZLO-LIKE OF THE YEAR",
      type: "choice",
      curatorId: "weezlo",
      title: "올해의 위즐로라이크",
      description: "위즐로가 엄선한 올해의 작품 중 시청자의 최고작은?",
      art: "radial-gradient(circle at 78% 18%, rgba(246,220,141,.34), transparent 56%), #14120f"
    },
    {
      id: "members-choice",
      indexLabel: "05",
      en: "MEMBER'S CHOICE",
      type: "choice",
      fiveGrid: true,
      title: "멤버스 초이스",
      description: "멤버들이 가장 인상 깊게 플레이한 게임 중 시청자의 최고작은?",
      art: "radial-gradient(circle at 50% 100%, rgba(229,184,75,.38), transparent 60%), linear-gradient(180deg, #171510 0%, #0d0d0f 100%)"
    },
    {
      id: "goty-open",
      indexLabel: "06",
      en: "GAME OF THE YEAR",
      type: "open",
      title: "GAME OF THE YEAR",
      homeTitle: "GOTY (올해의 게임)",
      isGoty: true,
      description: "시청자가 직접 적는 단 하나의 최고작은?",
      art: "radial-gradient(circle at 50% 50%, rgba(246,220,141,.48), rgba(229,184,75,.14) 48%, transparent 78%), #120f09"
    }
  ];

  const ROULETTE = {
    rounds: {
      1: {
        id: 1,
        badge: "ROUND 1",
        shortTitle: "ROUND 1",
        slots: 5,
        defaultPrize: "기적의 분식집 스팀키",
        slotPrizes: [
          "기적의 분식집 스팀키",
          "기적의 분식집 스팀키",
          "기적의 분식집 스팀키",
          "썸썸편의점 스팀키",
          "썸썸편의점 스팀키"
        ],
        hasGrandSlot: false
      },
      2: {
        id: 2,
        badge: "ROUND 2",
        shortTitle: "ROUND 2",
        slots: 5,
        defaultPrize: "메타포 리판타지오 초회 특전판 (닌텐도 스위치 2)",
        slotPrizes: [
          "메타포 리판타지오 초회 특전판 (닌텐도 스위치 2)",
          "귀멸의 칼날 히노카미 혈풍담 2 닌텐도 스위치 2 에디션",
          "용과 같이 극 3 초회 특전판 (닌텐도 스위치 2)",
          "스튜피드 네버 다이즈 (PS5)",
          "풋볼 매니저 27 콘솔 (PS5)"
        ],
        hasGrandSlot: false
      },
      3: {
        id: 3,
        badge: "ROUND 3",
        shortTitle: "ROUND 3",
        slots: 4,
        defaultPrize: "CDPR 사이버펑크 엣지러너 2 음료 패키지",
        slotPrizes: [
          "CDPR 사이버펑크 엣지러너 2 음료 패키지",
          "게임발굴단 머그컵",
          "게임발굴단 머그컵",
          "게임발굴단 머그컵"
        ],
        hasGrandSlot: false
      },
      4: {
        id: 4,
        badge: "FINAL",
        shortTitle: "ROUND 4 · FINAL",
        slots: 1,
        defaultPrize: "GTA6 듀얼센스",
        slotPrizes: ["GTA6 듀얼센스"],
        hasGrandSlot: true
      }
    },
    grandPrize: "GTA6 듀얼센스",
    prizePresets: [
      "GTA6 듀얼센스",
      "메타포 리판타지오 초회 특전판 (닌텐도 스위치 2)",
      "귀멸의 칼날 히노카미 혈풍담 2 닌텐도 스위치 2 에디션",
      "용과 같이 극 3 초회 특전판 (닌텐도 스위치 2)",
      "스튜피드 네버 다이즈 (PS5)",
      "풋볼 매니저 27 콘솔 (PS5)",
      "CDPR 사이버펑크 엣지러너 2 음료 패키지",
      "게임발굴단 머그컵",
      "기적의 분식집 스팀키",
      "썸썸편의점 스팀키"
    ],
    prizeCatalog: [
      { name: "GTA6 듀얼센스", qty: 1, round: 4, grand: true },
      { name: "메타포 리판타지오 초회 특전판 (닌텐도 스위치 2)", qty: 1, round: 2 },
      { name: "귀멸의 칼날 히노카미 혈풍담 2 닌텐도 스위치 2 에디션", qty: 1, round: 2 },
      { name: "용과 같이 극 3 초회 특전판 (닌텐도 스위치 2)", qty: 1, round: 2 },
      { name: "스튜피드 네버 다이즈 (PS5)", qty: 1, round: 2 },
      { name: "풋볼 매니저 27 콘솔 (PS5)", qty: 1, round: 2 },
      { name: "CDPR 사이버펑크 엣지러너 2 음료 패키지", qty: 1, round: 3 },
      { name: "게임발굴단 머그컵", qty: 3, round: 3 },
      { name: "기적의 분식집 스팀키", qty: 3, round: 1 },
      { name: "썸썸편의점 스팀키", qty: 2, round: 1 }
    ]
  };

  const VALID_PHASES = new Set(["pre-vote", "voting", "closed", "live", "ended"]);
  // 2026-12-22 투표 수동 마감 확정: 방문자 로컬 시계 오차와 무관하게 투표 단계 진입 차단
  const VOTE_MANUALLY_CLOSED = true;

  function isLocalQaHost() {
    try {
      const h = W.location.hostname;
      return W.location.protocol === "file:" || h === "localhost" || h === "127.0.0.1" || h === "";
    } catch {
      return false;
    }
  }

  function getEventPhase(nowMs) {
    if (isLocalQaHost()) {
      try {
        const override = new URLSearchParams(W.location.search).get("phase");
        if (override && VALID_PHASES.has(override)) return override;
      } catch {}
    }
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    const openAt = Date.parse(SCHEDULE.voteOpenAt);
    const closeAt = Date.parse(SCHEDULE.voteCloseAt);
    const liveStart = Date.parse(SCHEDULE.liveStartAt);
    const liveEnd = Date.parse(SCHEDULE.liveEndAt);

    if (VOTE_MANUALLY_CLOSED && now < liveStart) return "closed";
    if (now < openAt) return "pre-vote";
    if (now <= closeAt) return "voting";
    if (now < liveStart) return "closed";
    if (now <= liveEnd) return "live";
    return "ended";
  }

  function isVotingOpen(nowMs) {
    return getEventPhase(nowMs) === "voting";
  }

  function getKstDday(nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    const k = new Date(now + 9 * 3600e3);
    const [y, m, day] = SCHEDULE.liveDateUtc;
    return Math.round((Date.UTC(y, m, day) - Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate())) / 864e5);
  }

  function resolveAsset(relPath, prefix) {
    const p = prefix || "";
    if (!relPath || /^https?:\/\//i.test(relPath)) return relPath;
    return p + relPath.replace(/^\.?\//, "");
  }

  W.BALGULDAN_EVENT = {
    siteUrl: "https://balguldan.me",
    luckyDrawUrl: "https://balguldan.me/luckydraw/",
    youtubeChannelUrl: "https://www.youtube.com/@%EA%B2%8C%EC%9E%84%EB%B0%9C%EA%B5%B4%EB%8B%A8_official",
    apiUrl: "https://script.google.com/macros/s/AKfycbymLxTeNlPGUiIFZ4NfDrh61JndWB1isS9JoU1I97KjEIrI3ltj3SPuVkQ9Zrp9HUtg/exec",
    schedule: SCHEDULE,
    members: MEMBERS,
    categories: CATEGORIES,
    roulette: ROULETTE,
    getEventPhase,
    isVotingOpen,
    getKstDday,
    resolveAsset
  };
})(window);
