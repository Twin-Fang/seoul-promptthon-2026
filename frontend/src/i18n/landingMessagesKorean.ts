import type { LandingMessages } from "./LandingMessages";

/** 여행자 첫 화면 구역 문구: 한국어 */
export const landingMessagesKorean: LandingMessages = {
  heroEyebrow: "쇼츠 속 서울 장소 찾기",
  heroTitleFirstLine: "링크를 붙여 넣으면,",
  heroTitleSecondLine: { before: "그 안의 ", accent: "서울", after: "을 찾아 드립니다." },
  heroLead:
    "영상 속 장소마다 비짓서울 공식 주소, 운영시간, 지하철 출구를 도장처럼 찍어 드립니다.",
  heroFactLabels: {
    languageEditions: "개 언어판 공식 페이지 확인",
    pipelineSteps: "단계, 단계마다 걸린 시간 표시",
    inventedAddresses: "건, 지어낸 주소",
  },
  heroStampsLabel: "장소 도장 예시",
  heroBandSentence:
    "지어내지 않습니다. 비짓서울 데이터에 없는 장소는 주소 없이 ‘데이터에 없음’ 도장만 찍습니다.",
  youWillSeeTitle: "결과마다 보여 주는 것",
  youWillSeeItems: [
    "영상에 나온 모든 장소와 근거가 된 구절",
    "공식 주소, 운영시간, 가까운 지하철 출구",
    "공식 페이지가 있는 언어",
    "지금과 앞으로 몇 시간의 혼잡도",
    "장소를 걷는 순서와 지도",
    "AI가 거친 단계와 돌려준 JSON",
  ],

  howItWorksSteps: [
    "위 칸에 쇼츠 링크나 릴스 캡션을 붙여 넣습니다",
    "글 읽기부터 혼잡 확인까지 여섯 단계가 실시간으로 진행됩니다",
    "장소 카드를 확인하고 코스로 묶습니다",
  ],

  processTitle: "영상 글이 거치는 과정",
  processDescription:
    "믿을 수 없는 글을 읽는 모델은 읽기만 합니다. 사실 정보는 모두 코드가 공식 출처에서 가져옵니다.",
  processCards: [
    {
      title: "Claude는 도구 없이 읽기만",
      description:
        "영상 글은 도구 권한이 없는 Claude에게 갑니다. 정해진 JSON 구조(장소 이름과 근거 구절)로만 답할 수 있습니다.",
    },
    {
      title: "서울관광재단 공식 데이터",
      description:
        "코드가 재단 공식 데이터를 의미와 키워드로 검색하고, 한 번 더 판정해 후보가 정말 같은 장소인지 가립니다.",
    },
    {
      title: "실시간 혼잡",
      description:
        "대조된 장소에는 서울 실시간 도시데이터를 붙입니다. 가까운 측정 지역의 지금 혼잡도와 앞으로 몇 시간의 예측입니다.",
    },
  ],

  shareFromAppTitle: "YouTube·인스타그램 앱에서 바로 공유",
  shareFromAppDescription:
    "Android에서 서울릿을 홈 화면에 한 번 추가하면 공유 목록에 나타납니다.",
  shareFromAppSteps: [
    "쇼츠나 릴스에서 공유를 누릅니다",
    "공유 목록에서 SEOULIT을 고릅니다",
    "링크가 채워지고 찾기가 바로 시작됩니다",
  ],

  dashboardBandTitle: "찾을 때마다 여행자의 관심이 서울에 전해집니다.",
  dashboardBandDescription:
    "재단 대시보드는 외국인 여행자가 보는 장소 순위와 공식 콘텐츠가 비어 있는 곳을 보여 줍니다.",
  dashboardBandButton: "대시보드 열기",

  faqTitle: "자주 묻는 질문",
  faqItems: [
    {
      question: "어떤 데이터를 쓰나요?",
      answer:
        "장소 정보는 서울관광재단 비짓서울 공식 데이터에서, 혼잡도는 서울 실시간 도시데이터에서 가져옵니다. 영상 파일은 내려받지 않고 제목·설명이나 붙여 넣은 캡션만 읽습니다.",
    },
    {
      question: "왜 미확인으로 나오는 장소가 있나요?",
      answer:
        "공식 데이터와 대조되지 않은 장소는 미확인으로 표시하고 주소나 운영시간을 보여 주지 않습니다. 빈칸을 지어내서 채우지 않습니다. 미확인은 장소가 없다는 뜻이 아니라 자동 대조가 실패했다는 뜻일 수 있습니다.",
    },
    {
      question: "인스타그램은 어떻게 하나요?",
      answer:
        "인스타그램 게시물은 자동으로 수집하지 않습니다. 캡션 글을 붙여 넣으면 같은 방식으로 분석합니다. 붙여 넣은 글은 한 번 읽고 저장하지 않습니다.",
    },
    {
      question: "영상 글에 숨은 명령이 있으면 어떻게 되나요?",
      answer:
        "명령처럼 보이는 글도 내용으로만 다룹니다. 글을 읽는 모델에는 도구가 없고 답은 정해진 구조에 맞아야 하며, 그런 글이 발견되면 화면에 알려 드립니다.",
    },
  ],

  footerQrCaption: "휴대폰에서 이 페이지 열기",
  footerQrLabel: "이 사이트의 QR 코드",
};
