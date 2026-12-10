import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 내 정보 입력 창 문구 (선택지 키는 features/profile/travelerProfile.ts 와 같음) */
export interface ProfileMessages {
  title: string;
  description: string;
  countryLabel: string;
  countryNone: string;
  ageLabel: string;
  genderLabel: string;
  interestLabel: string;
  conditionLabel: string;
  skipButton: string;
  saveButton: string;
  privacyNotice: string;
  closeLabel: string;
  // 결과 화면의 내 조건 줄
  summaryLabel: string;
  ageNames: Record<string, string>;
  genderNames: Record<string, string>;
  interestNames: Record<string, string>;
  conditionNames: Record<string, string>;
}

const profileMessagesByLanguage: Record<UiLanguage, ProfileMessages> = {
  ko: {
    title: "내 정보 입력",
    description: "입력한 정보에 따라 추천을 맞춤화 해요",
    countryLabel: "국적",
    countryNone: "선택하지 않음",
    ageLabel: "연령대",
    genderLabel: "성별",
    interestLabel: "관심사",
    conditionLabel: "여행 조건",
    skipButton: "건너뛰기",
    saveButton: "저장하기",
    privacyNotice: "이 정보는 이 브라우저에만 저장됩니다. 서울관광재단에는 개인을 알 수 없는 집계로만 전달되고,\n국적별•연령대별 어떤 정보를 많이 찾는지 분석하는 데 사용합니다.",
    closeLabel: "닫기",
    summaryLabel: "내 조건",
    ageNames: { teens: "10대", twenties: "20대", thirties: "30대", forties: "40대", fifties: "50대", sixtiesPlus: "60대 이상" },
    genderNames: { female: "여성", male: "남성", undisclosed: "선택 안 함" },
    interestNames: { food: "맛집", cafe: "카페", history: "역사 • 궁궐", kCulture: "K-컬처", shopping: "쇼핑", nightView: "야경", market: "전통시장", performance: "공연 • 전시" },
    conditionNames: { avoidCrowds: "붐비는 곳 피하기", stepFree: "휠체어 • 유모차", budget: "가성비", indoor: "실내 위주" },
  },
  en: {
    title: "About you",
    description: "We tailor suggestions to what you tell us",
    countryLabel: "Nationality",
    countryNone: "Not selected",
    ageLabel: "Age",
    genderLabel: "Gender",
    interestLabel: "Interests",
    conditionLabel: "Travel needs",
    skipButton: "Skip",
    saveButton: "Save",
    privacyNotice: "This information is stored only in this browser. The Seoul Tourism Organization receives only anonymous totals, used to see which information each nationality and age group looks for.",
    closeLabel: "Close",
    summaryLabel: "Your picks",
    ageNames: { teens: "Teens", twenties: "20s", thirties: "30s", forties: "40s", fifties: "50s", sixtiesPlus: "60+" },
    genderNames: { female: "Female", male: "Male", undisclosed: "Prefer not to say" },
    interestNames: { food: "Food", cafe: "Cafes", history: "History and palaces", kCulture: "K-culture", shopping: "Shopping", nightView: "Night views", market: "Markets", performance: "Shows and exhibits" },
    conditionNames: { avoidCrowds: "Avoid crowds", stepFree: "Wheelchair or stroller", budget: "Budget", indoor: "Mostly indoors" },
  },
};

export function getProfileMessages(uiLanguage: UiLanguage): ProfileMessages {
  return profileMessagesByLanguage[uiLanguage];
}
