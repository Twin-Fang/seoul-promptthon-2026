/**
 * 여행자 첫 화면 구역 문구 형태 (en, ko 가 같은 키를 채움)
 */
export interface LandingMessages {
  // 첫 화면 머리: 작은 대문자 줄, 두 줄 제목(둘째 줄은 앞 + 주홍 낱말 + 뒤), 리드 한 문장
  heroEyebrow: string;
  heroTitleFirstLine: string;
  heroTitleSecondLine: { before: string; accent: string; after: string };
  heroLead: string;
  // 제목 옆 사실 3개의 이름 (숫자는 코드의 상수에서)
  heroFactLabels: {
    languageEditions: string;
    pipelineSteps: string;
    inventedAddresses: string;
  };
  heroStampsLabel: string;
  // 머리 아래 주홍 띠 한 문장
  heroBandSentence: string;
  youWillSeeTitle: string;
  youWillSeeItems: string[];

  // 3단계
  howItWorksSteps: string[];

  // 영상 글이 거치는 과정 (3칸)
  processTitle: string;
  processDescription: string;
  processCards: Array<{ title: string; description: string }>;

  // 앱에서 바로 공유
  shareFromAppTitle: string;
  shareFromAppDescription: string;
  shareFromAppSteps: string[];

  // 대시보드 띠
  dashboardBandTitle: string;
  dashboardBandDescription: string;
  dashboardBandButton: string;

  // 자주 묻는 질문
  faqTitle: string;
  faqItems: Array<{ question: string; answer: string }>;

  // 바닥글
  footerQrCaption: string;
  footerQrLabel: string;
}
