// 2026 게임발굴단 GOTY 투표 데이터 (확정 01~06 방송 진행 순서 통일 + 전 부문 후보 가나다 순 정렬 + Q & A)

window.GOTY_DATA = {
  homeUrl: "../",
  // Google Apps Script 웹 앱 배포 URL (`https://script.google.com/macros/s/.../exec`)
  // 비워두면 로컬 미리보기 모드로 동작합니다.
  apiUrl: "https://script.google.com/macros/s/AKfycbymLxTeNlPGUiIFZ4NfDrh61JndWB1isS9JoU1I97KjEIrI3ltj3SPuVkQ9Zrp9HUtg/exec",

  // 질문 탭 대상 (전체 + 멤버 5인 가나다 순)
  qaTargets: [
    {
      id: "all",
      name: "발굴단 전체",
      avatar: "../assets/balguldan-logo.webp",
      isLogo: true
    },
    { id: "nohpd", name: "노피디", avatar: "../assets/members/nohpd.png" },
    { id: "rrumo", name: "루모", avatar: "../assets/members/rrumo.png" },
    { id: "sonyahee", name: "손야희", avatar: "../assets/members/sonyahee.png" },
    { id: "weezlo", name: "위즐로", avatar: "../assets/members/weezlo.png" },
    { id: "aesop", name: "이솝", avatar: "../assets/members/aesop.png" }
  ],

  // 발굴단 멤버 5인 (가나다 순)
  members: [
    { id: "nohpd", name: "노피디", avatar: "../assets/members/nohpd.png" },
    { id: "rrumo", name: "루모", avatar: "../assets/members/rrumo.png" },
    { id: "sonyahee", name: "손야희", avatar: "../assets/members/sonyahee.png" },
    { id: "weezlo", name: "위즐로", avatar: "../assets/members/weezlo.png" },
    { id: "aesop", name: "이솝", avatar: "../assets/members/aesop.png" }
  ],

  // 확정 6개 부문 (방송 진행 순서 01~06 통일: 전반 01~03 / 후반 04~06, 전 부문 후보 가나다 순)
  categories: [
    {
      id: "clip-of-the-year",
      indexLabel: "01",
      en: "VIDEO OF THE YEAR",
      type: "clip",
      title: "올해의 영상",
      description: "올해 게임발굴단 채널 최고의 명영상은?",
      nominees: [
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
      ]
    },
    {
      id: "replay-of-the-year",
      indexLabel: "02",
      en: "REPLAY OF THE YEAR",
      type: "clip",
      fiveGrid: true,
      title: "올해의 리플레이",
      description: "신작은 아니지만, 영상으로 다시 만나 가장 반가웠던 게임은?",
      nominees: [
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
      ]
    },
    {
      id: "member-of-the-year",
      indexLabel: "03",
      en: "MEMBER OF THE YEAR",
      type: "member",
      title: "올해의 멤버",
      description: "올해 가장 빛나는 활약을 보여준 멤버는?",
      nomineeIds: ["nohpd", "rrumo", "sonyahee", "weezlo", "aesop"]
    },
    {
      id: "wizlo-like",
      indexLabel: "04",
      en: "WIZLO-LIKE OF THE YEAR",
      type: "choice",
      curatorId: "weezlo",
      title: "올해의 위즐로라이크",
      description: "위즐로가 엄선한 올해의 작품 중 시청자의 최고작은?",
      nominees: [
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
      ]
    },
    {
      id: "members-choice",
      indexLabel: "05",
      en: "MEMBER'S CHOICE",
      type: "choice",
      fiveGrid: true,
      title: "멤버스 초이스",
      description: "멤버들이 가장 인상 깊게 플레이한 게임 중 시청자의 최고작은?",
      nominees: [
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
    },
    {
      id: "goty-open",
      indexLabel: "06",
      en: "GAME OF THE YEAR",
      type: "open",
      title: "GAME OF THE YEAR",
      isGoty: true,
      description: "시청자가 직접 적는 단 하나의 최고작은?"
    }
  ]
};
