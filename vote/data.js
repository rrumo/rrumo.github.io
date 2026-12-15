// 2026 게임발굴단 GOTY 투표 데이터
// 일정·API URL·멤버·부문 메타는 ../shared/event-config.js (SSOT)에서 자동 상속.
(function (W) {
  "use strict";

  const EV = W.BALGULDAN_EVENT;
  const resolve = (p) => (EV ? EV.resolveAsset(p, "../") : "../" + p);

  const members = EV
    ? EV.members.map((m) => ({ id: m.id, name: m.name, avatar: resolve(m.avatar) }))
    : [
        { id: "nohpd", name: "노피디", avatar: "../assets/members/nohpd.png" },
        { id: "rrumo", name: "루모", avatar: "../assets/members/rrumo.png" },
        { id: "sonyahee", name: "손야희", avatar: "../assets/members/sonyahee.png" },
        { id: "weezlo", name: "위즐로", avatar: "../assets/members/weezlo.png" },
        { id: "aesop", name: "이솝", avatar: "../assets/members/aesop.png" }
      ];

  const qaTargets = [
    {
      id: "all",
      name: "발굴단 전체",
      avatar: "../assets/balguldan-logo.webp",
      isLogo: true
    },
    ...members
  ];

  const NOMINEES_BY_CATEGORY = {
    "clip-of-the-year": [
      {
        id: "c1",
        code: "01",
        videoId: "t02Vm6sO6bs",
        youtube_id: "t02Vm6sO6bs",
        url: "https://www.youtube.com/watch?v=t02Vm6sO6bs",
        image: "https://i.ytimg.com/vi/t02Vm6sO6bs/maxresdefault.jpg",
        title: "28년 만에 돌아온 '창세기전 서풍의 광시곡 리마스터', 뭐가 달라졌나?",
        studio: "조회수 13.7만 · 손야희·위즐로·노피디"
      },
      {
        id: "c2",
        code: "02",
        videoId: "GrPmr_N8C5E",
        youtube_id: "GrPmr_N8C5E",
        url: "https://www.youtube.com/watch?v=GrPmr_N8C5E",
        image: "https://i.ytimg.com/vi/GrPmr_N8C5E/maxresdefault.jpg",
        title: "게임보다 먼저 기억나는 건 '패키지'였습니다",
        studio: "조회수 2.9만 · 노피디·이솝"
      },
      {
        id: "c3",
        code: "03",
        videoId: "G_jnkopxwmU",
        youtube_id: "G_jnkopxwmU",
        url: "https://www.youtube.com/watch?v=G_jnkopxwmU",
        image: "https://i.ytimg.com/vi/G_jnkopxwmU/maxresdefault.jpg",
        title: "드래곤 퀘스트 7 리이매진드 체험판 후기",
        studio: "조회수 2.7만 · 루모·이솝·노피디"
      },
      {
        id: "c4",
        code: "04",
        videoId: "qaGwYIcXT8w",
        youtube_id: "qaGwYIcXT8w",
        url: "https://www.youtube.com/watch?v=qaGwYIcXT8w",
        image: "https://i.ytimg.com/vi/qaGwYIcXT8w/maxresdefault.jpg",
        title: "믿었던 친구에게 산 스팀덱이 벽돌이 되었습니다",
        studio: "조회수 5.7천 · 노피디·클라크·루모"
      },
      {
        id: "c5",
        code: "05",
        videoId: "94_b1UFnUPg",
        youtube_id: "94_b1UFnUPg",
        url: "https://www.youtube.com/watch?v=94_b1UFnUPg",
        image: "https://i.ytimg.com/vi/94_b1UFnUPg/maxresdefault.jpg",
        title: "우리를 가장 긁히게 했던 댓글들",
        studio: "조회수 2.5만 · 노피디·위즐로·이솝"
      },
      {
        id: "c6",
        code: "06",
        videoId: "d7hxijCGj6Y",
        youtube_id: "d7hxijCGj6Y",
        url: "https://www.youtube.com/watch?v=d7hxijCGj6Y",
        image: "https://i.ytimg.com/vi/d7hxijCGj6Y/maxresdefault.jpg",
        title: "지금해도 재밌는 메가드라이브 명작 TOP 7",
        studio: "조회수 4.0만 · 손야희·노피디·이솝"
      }
    ],
    "replay-of-the-year": [
      {
        id: "r5",
        code: "01",
        videoId: "lx-C6RIZf2w",
        youtube_id: "lx-C6RIZf2w",
        url: "https://www.youtube.com/watch?v=lx-C6RIZf2w",
        image: "https://i.ytimg.com/vi/lx-C6RIZf2w/maxresdefault.jpg",
        title: "언더테일",
        studio: "조회수 5.7천 · 루모·노피디"
      },
      {
        id: "r2",
        code: "02",
        videoId: "1RYm_xJg2Y4",
        youtube_id: "1RYm_xJg2Y4",
        url: "https://www.youtube.com/watch?v=1RYm_xJg2Y4",
        image: "https://i.ytimg.com/vi/1RYm_xJg2Y4/maxresdefault.jpg",
        title: "파이널 판타지 3",
        studio: "조회수 2.0만 · 루모·노피디"
      },
      {
        id: "r4",
        code: "03",
        videoId: "N97ISqq9glc",
        youtube_id: "N97ISqq9glc",
        url: "https://www.youtube.com/watch?v=N97ISqq9glc",
        image: "https://i.ytimg.com/vi/N97ISqq9glc/maxresdefault.jpg",
        title: "파이널 판타지 6",
        studio: "조회수 5.7만 · 위즐로·노피디·루모"
      },
      {
        id: "r1",
        code: "04",
        videoId: "ihf5AdO3h_A",
        youtube_id: "ihf5AdO3h_A",
        url: "https://www.youtube.com/watch?v=ihf5AdO3h_A",
        image: "https://i.ytimg.com/vi/ihf5AdO3h_A/maxresdefault.jpg",
        title: "페르소나 4 골든",
        studio: "조회수 2.2만 · 위즐로·루모"
      },
      {
        id: "r3",
        code: "05",
        videoId: "JkwT-IJGRns",
        youtube_id: "JkwT-IJGRns",
        url: "https://www.youtube.com/watch?v=JkwT-IJGRns",
        image: "https://i.ytimg.com/vi/JkwT-IJGRns/maxresdefault.jpg",
        title: "페르소나 5 로얄",
        studio: "조회수 2.3만 · 위즐로·루모"
      }
    ],
    "wizlo-like": [
      {
        id: "w3",
        title: "교토 재너두 앵화한무",
        studio: "니혼 팔콤",
        steam_appid: "4449410",
        image: "../assets/games/kyoto-xanadu.webp"
      },
      {
        id: "w5",
        title: "명일방주: 엔드필드",
        studio: "하이퍼그리프",
        steam_appid: "4732690",
        image: "../assets/games/arknights-endfield.webp"
      },
      {
        id: "w2",
        title: "모험가 엘리엇의 천년 이야기",
        studio: "스퀘어 에닉스",
        steam_appid: "3483510",
        image: "../assets/games/adventurer-elliot.webp"
      },
      {
        id: "w4",
        title: "창세기전 외전: 서풍의 광시곡 리마스터",
        studio: "나인서클즈",
        steam_appid: "5099430",
        image: "../assets/games/rhapsody-of-zephyr.webp"
      },
      {
        id: "w6",
        title: "킹덤 러쉬 6: 제네시스",
        studio: "아이언하이드 게임 스튜디오",
        steam_appid: "4259190",
        image: "../assets/games/kingdom-rush-6.webp"
      },
      {
        id: "w1",
        title: "파이어 엠블렘 만자천홍",
        studio: "인텔리전트 시스템즈 · 닌텐도",
        image: "../assets/games/fire-emblem-fortunes-weave.webp"
      }
    ],
    "members-choice": [
      {
        id: "m3",
        pickerId: "nohpd",
        tbd: false,
        title: "월희 -A piece of blue glass moon-",
        studio: "TYPE-MOON",
        image: "../assets/games/tsukihime.webp"
      },
      {
        id: "m5",
        pickerId: "aesop",
        tbd: false,
        title: "캐슬바니아: 벨몬트의 저주",
        studio: "코나미 · 이블 엠파이어",
        steam_appid: "4231820",
        image: "../assets/games/castlevania-belmonts-curse.webp"
      },
      {
        id: "m1",
        pickerId: "sonyahee",
        tbd: false,
        title: "파이널 판타지 레조넌스",
        studio: "스퀘어 에닉스",
        steam_appid: "3259780",
        image: "../assets/games/ff-resonance.webp"
      },
      {
        id: "m2",
        pickerId: "rrumo",
        tbd: false,
        title: "팬텀 블레이드 제로",
        studio: "S-GAME",
        steam_appid: "4115450",
        image: "../assets/games/phantom-blade-zero.webp"
      },
      {
        id: "m4",
        pickerId: "weezlo",
        tbd: false,
        title: "하늘의 궤적 2nd",
        studio: "니혼 팔콤",
        steam_appid: "4225980",
        image: "../assets/games/trails-sky-2nd.webp"
      }
    ]
  };

  const baseCategories = EV ? EV.categories : [];
  const categories = baseCategories.map((cat) => {
    const merged = Object.assign({}, cat);
    if (NOMINEES_BY_CATEGORY[cat.id]) {
      merged.nominees = NOMINEES_BY_CATEGORY[cat.id];
    }
    return merged;
  });

  W.GOTY_DATA = {
    homeUrl: "../",
    apiUrl: EV ? EV.apiUrl : "",
    qaTargets,
    members,
    categories
  };
})(window);
