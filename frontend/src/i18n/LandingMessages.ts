/**
 * 여행자 첫 화면 구역 문구 형태 (en, ko 가 같은 키를 채움)
 */
export interface LandingMessages {
  // 첫 화면 머리
  heroTitle: string;
  heroPoweredBy: string;
  // 리드 문단: 굵은 첫 문장 + 나머지
  heroLeadStrong: string;
  heroLeadRest: string;
  youWillSeeTitle: string;
  youWillSeeItems: string[];

  // 3단계
  howItWorksSteps: string[];

  // 영상 글이 거치는 과정 (민트 카드)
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
