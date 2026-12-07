// 2026 게임발굴단 GOTY 투표 데이터 (최신 6개 확정 부문 + Q & A)

window.GOTY_DATA = {
  homeUrl: "../",
  // Google Apps Script 웹 앱 배포 URL (`https://script.google.com/macros/s/.../exec`)
  // 비워두면 로컬 미리보기 모드로 동작합니다.
  apiUrl: "https://script.google.com/macros/s/AKfycbymLxTeNlPGUiIFZ4NfDrh61JndWB1isS9JoU1I97KjEIrI3ltj3SPuVkQ9Zrp9HUtg/exec",

  // 질문 탭 대상 (전체 + 멤버 5인, 홈페이지 CAST 순서 통일)
  qaTargets: [
    {
      id: "all",
      name: "발굴단 전체",
      avatar: "assets/balguldan-logo.webp",
      isLogo: true
    },
    { id: "sonyahee", name: "손야희", avatar: "assets/members/sonyahee.png" },
    { id: "rrumo", name: "루모", avatar: "assets/members/rrumo.png" },
    { id: "nohpd", name: "노피디", avatar: "assets/members/nohpd.png" },
    { id: "weezlo", name: "위즐로", avatar: "assets/members/weezlo.png" },
    { id: "aesop", name: "이솝", avatar: "assets/members/aesop.png" }
  ],

  // 발굴단 멤버 5인 (홈페이지 CAST 순서 통일)
  members: [
    { id: "sonyahee", name: "손야희", avatar: "assets/members/sonyahee.png" },
    { id: "rrumo", name: "루모", avatar: "assets/members/rrumo.png" },
    { id: "nohpd", name: "노피디", avatar: "assets/members/nohpd.png" },
    { id: "weezlo", name: "위즐로", avatar: "assets/members/weezlo.png" },
    { id: "aesop", name: "이솝", avatar: "assets/members/aesop.png" }
  ],

  // 확정 6개 부문 (객관식 5부문 + 주관식 GOTY 1부문)
  categories: [
    {
      id: "clip-of-the-year",
      indexLabel: "01",
      en: "CLIP OF THE YEAR",
      type: "clip",
      title: "올해의 클립",
      description: "올해 게임발굴단 채널 최고의 명장면은?",
      nominees: [
        { id: "c1", code: "CLIP 01", title: "후보 클립 #1", studio: "12.16 후보 공개 예정" },
        { id: "c2", code: "CLIP 02", title: "후보 클립 #2", studio: "12.16 후보 공개 예정" },
        { id: "c3", code: "CLIP 03", title: "후보 클립 #3", studio: "12.16 후보 공개 예정" },
        { id: "c4", code: "CLIP 04", title: "후보 클립 #4", studio: "12.16 후보 공개 예정" },
        { id: "c5", code: "CLIP 05", title: "후보 클립 #5", studio: "12.16 후보 공개 예정" },
        { id: "c6", code: "CLIP 06", title: "후보 클립 #6", studio: "12.16 후보 공개 예정" }
      ]
    },
    {
      id: "wizlo-like",
      indexLabel: "02",
      en: "WIZLO-LIKE OF THE YEAR",
      type: "choice",
      curatorId: "weezlo",
      title: "올해의 위즐로라이크",
      description: "위즐로가 직접 엄선한 작품들 중 최고는?",
      nominees: [
        { id: "w1", title: "하데스 II", studio: "슈퍼자이언트 게임즈", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145350/header.jpg" },
        { id: "w2", title: "블루 프린스", studio: "도구밤", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1569580/header.jpg" },
        { id: "w3", title: "할로우 나이트: 실크송", studio: "팀 체리", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1030300/header.jpg" },
        { id: "w4", title: "슬레이 더 스파이어 2", studio: "메가 크릿", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2868840/header.jpg" },
        { id: "w5", title: "발라트로", studio: "로컬썽크", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2379780/header.jpg" },
        { id: "w6", title: "둠: 더 다크 에이지스", studio: "이드 소프트웨어", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3017860/header.jpg" }
      ]
    },
    {
      id: "rediscovery",
      indexLabel: "03",
      en: "REDISCOVERY OF THE YEAR",
      type: "choice",
      title: "올해의 재발견",
      description: "게임발굴단에서 다시 조명한 비신작 중 최고는?",
      nominees: [
        { id: "r1", title: "아머드 코어 VI", studio: "프롬소프트웨어", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1888160/header.jpg" },
        { id: "r2", title: "사일런트 힐 2", studio: "블루버 팀", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2124490/header.jpg" },
        { id: "r3", title: "메타포: 리판타지오", studio: "스튜디오 제로 / 아틀러스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2679460/header.jpg" },
        { id: "r4", title: "페르소나 3 리로드", studio: "아틀러스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2161700/header.jpg" },
        { id: "r5", title: "산나비", studio: "원더포션", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1562700/header.jpg" },
        { id: "r6", title: "드래곤 퀘스트 III HD-2D", studio: "스퀘어 에닉스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2701660/header.jpg" }
      ]
    },
    {
      id: "members-choice",
      indexLabel: "04",
      en: "MEMBER'S CHOICE",
      type: "choice",
      fiveGrid: true,
      title: "멤버스 초이스",
      description: "멤버들이 가장 인상 깊게 플레이한 게임 중 최고는?",
      nominees: [
        { id: "m1", pickerId: "sonyahee", title: "스플릿 픽션", studio: "헤이즈라이트 스튜디오", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2001120/header.jpg" },
        { id: "m2", pickerId: "rrumo", title: "로맨싱 사가 2 리벤지 오브 더 세븐", studio: "스퀘어 에닉스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2455640/header.jpg" },
        { id: "m3", pickerId: "nohpd", title: "클레르 옵스퀴르: 33 원정대", studio: "샌드폴 인터랙티브", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1903340/header.jpg" },
        { id: "m4", pickerId: "weezlo", title: "엘든 링: 밤의 통치자", studio: "프롬소프트웨어", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2622380/header.jpg" },
        { id: "m5", pickerId: "aesop", title: "킹덤 컴: 딜리버런스 II", studio: "워호스 스튜디오", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1771300/header.jpg" }
      ]
    },
    {
      id: "member-of-the-year",
      indexLabel: "05",
      en: "MEMBER OF THE YEAR",
      type: "member",
      title: "올해의 멤버",
      description: "한 해 동안 가장 빛나는 활약을 보여준 최고의 멤버는?",
      nomineeIds: ["sonyahee", "rrumo", "nohpd", "weezlo", "aesop"]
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
