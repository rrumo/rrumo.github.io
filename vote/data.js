// 발굴단 GOTY 2026 투표 데모 데이터 (24개 피드백 반영본)

window.GOTY_DATA = {
  homeUrl: "https://stbalguldangoty.z11.web.core.windows.net/",

  // 질문 탭 대상 (전체 + 멤버 5인)
  qaTargets: [
    {
      id: "all",
      name: "발굴단 전체",
      avatar: "assets/balguldan-logo.webp",
      isLogo: true
    },
    { id: "nohpd", name: "노피디", avatar: "assets/members/nohpd.png" },
    { id: "aesop", name: "이솝", avatar: "assets/members/aesop.png" },
    { id: "sonyahee", name: "손야희", avatar: "assets/members/sonyahee.png" },
    { id: "weezlo", name: "위즐로", avatar: "assets/members/weezlo.png" },
    { id: "rrumo", name: "루모", avatar: "assets/members/rrumo.png" }
  ],

  // 올해의 멤버 노미네이트 5인
  members: [
    { id: "nohpd", name: "노피디", avatar: "assets/members/nohpd.png", accent: "#d9a93c" },
    { id: "aesop", name: "이솝", avatar: "assets/members/aesop.png", accent: "#5fa8d3" },
    { id: "sonyahee", name: "손야희", avatar: "assets/members/sonyahee.png", accent: "#e07a9a" },
    { id: "weezlo", name: "위즐로", avatar: "assets/members/weezlo.png", accent: "#6ec492" },
    { id: "rrumo", name: "루모", avatar: "assets/members/rrumo.png", accent: "#b58df5" }
  ],

  // 부문 6개 + 올해의 멤버 = 총 7개 부문
  categories: [
    {
      id: "cat-1",
      indexLabel: "01",
      type: "choice",
      curatorId: "weezlo",
      title: "올해의 도파민 폭발 부문",
      description: "손에서 패드를 놓을 수 없었던, 플레이하는 내내 도파민이 터졌던 올해의 게임은?",
      nominees: [
        { id: "w1", title: "하데스 II", studio: "슈퍼자이언트 게임즈", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1145350/header.jpg" },
        { id: "w2", title: "몬스터 헌터 와일즈", studio: "캡콤", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2246340/header.jpg" },
        { id: "w3", title: "둠: 더 다크 에이지스", studio: "이드 소프트웨어", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3017860/header.jpg" },
        { id: "w4", title: "엘든 링: 밤의 통치자", studio: "프롬소프트웨어", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2622380/header.jpg" },
        { id: "w5", title: "닌자 가이덴 2 블랙", studio: "팀 닌자", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3287520/header.jpg" },
        { id: "w6", title: "아머드 코어 VI", studio: "프롬소프트웨어", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1888160/header.jpg" }
      ]
    },
    {
      id: "cat-2",
      indexLabel: "02",
      type: "choice",
      curatorId: "nohpd",
      title: "올해의 연출·시네마틱 부문",
      description: "컷신 한 장면, 카메라 구도 하나까지 눈을 뗄 수 없었던 올해 최고의 연출작은?",
      nominees: [
        { id: "n1", title: "클레르 옵스퀴르: 33 원정대", studio: "샌드폴 인터랙티브", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1903340/header.jpg" },
        { id: "n2", title: "메탈 기어 솔리드 Δ", studio: "코나미", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2417610/header.jpg" },
        { id: "n3", title: "마피아: 올드 컨트리", studio: "행어 13", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1941540/header.jpg" },
        { id: "n4", title: "파이널 판타지 VII 리버스", studio: "스퀘어 에닉스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2909400/header.jpg" },
        { id: "n5", title: "사일런트 힐 2", studio: "블루버 팀", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2124490/header.jpg" },
        { id: "n6", title: "검은 신화: 오공", studio: "게임 사이언스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2358720/header.jpg" }
      ]
    },
    {
      id: "cat-3",
      indexLabel: "03",
      type: "choice",
      curatorId: "aesop",
      title: "올해의 여운·스토리 부문",
      description: "엔딩 크레딧이 다 올라간 뒤에도 한참 동안 머릿속을 떠나지 않았던 작품은?",
      nominees: [
        { id: "a1", title: "킹덤 컴: 딜리버런스 II", studio: "워호스 스튜디오", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1771300/header.jpg" },
        { id: "a2", title: "스플릿 픽션", studio: "헤이즈라이트 스튜디오", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2001120/header.jpg" },
        { id: "a3", title: "사우스 오브 미드나잇", studio: "컴펄션 게임즈", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1934570/header.jpg" },
        { id: "a4", title: "로스트 레코드: 블룸 & 레이지", studio: "돈노드", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1902960/header.jpg" },
        { id: "a5", title: "용과 같이 8 외전", studio: "용과 같이 스튜디오", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3061810/header.jpg" },
        { id: "a6", title: "디스패치", studio: "애드혹 스튜디오", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2592160/header.jpg" }
      ]
    },
    {
      id: "cat-4",
      indexLabel: "04",
      type: "choice",
      curatorId: "rrumo",
      title: "올해의 시스템·JRPG 부문",
      description: "육성·전투·어빌리티 조합에 빠져 시간 가는 줄 몰랐던 올해의 설계 명작은?",
      nominees: [
        { id: "r1", title: "메타포: 리판타지오", studio: "스튜디오 제로 / 아틀러스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2679460/header.jpg" },
        { id: "r2", title: "페르소나 3 리로드", studio: "아틀러스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2161700/header.jpg" },
        { id: "r3", title: "아틀리에 유미아", studio: "거스트 / 코에이 테크모", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3123410/header.jpg" },
        { id: "r4", title: "진·여신전생 5 벤전스", studio: "아틀러스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1875830/header.jpg" },
        { id: "r5", title: "로맨싱 사가 2 리벤지 오브 더 세븐", studio: "스퀘어 에닉스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2455640/header.jpg" },
        { id: "r6", title: "드래곤 퀘스트 III HD-2D", studio: "스퀘어 에닉스", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2701660/header.jpg" }
      ]
    },
    {
      id: "cat-5",
      indexLabel: "05",
      type: "choice",
      curatorId: "sonyahee",
      title: "올해의 숨은 발굴작 부문",
      description: "남들 다 하는 대작 말고, 올해 진짜 발굴단답게 건져 올린 보석 같은 작품은?",
      nominees: [
        { id: "s1", title: "블루 프린스", studio: "도구밤", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1569580/header.jpg" },
        { id: "s2", title: "할로우 나이트: 실크송", studio: "팀 체리", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1030300/header.jpg" },
        { id: "s3", title: "슬레이 더 스파이어 2", studio: "메가 크릿", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2868840/header.jpg" },
        { id: "s4", title: "리틀 나이트메어 III", studio: "슈퍼매시브 게임즈", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1392860/header.jpg" },
        { id: "s5", title: "발라트로", studio: "로컬썽크", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2379780/header.jpg" },
        { id: "s6", title: "산나비", studio: "원더포션", image: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1562700/header.jpg" }
      ]
    },
    {
      id: "goty-open",
      indexLabel: "06",
      type: "open",
      title: "게임 오브 더 이어",
      highlightTitle: true,
      description: "2026년 여러분의 마음을 가장 크게 흔든 '올해의 게임'을 직접 적어주세요."
    },
    {
      id: "member-of-the-year",
      indexLabel: "07",
      type: "member",
      title: "올해의 멤버",
      description: "2026년 한 해 동안 가장 빛난 활약을 보여준 게임발굴단 멤버에게 투표해 주세요.",
      nomineeIds: ["nohpd", "aesop", "sonyahee", "weezlo", "rrumo"]
    }
  ]
};
