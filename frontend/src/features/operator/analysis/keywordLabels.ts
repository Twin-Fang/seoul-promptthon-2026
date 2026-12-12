/**
 * 주제·음식 한국어 표시 이름: 모델이 영어로 적은 값 > 한국어 이름
 * 순수 함수 파일 (정해진 목록이 아니라 자주 나오는 값만 두고, 목록에 없으면 원문 그대로)
 */

// 주제: 추출 지침의 예시 값과 자주 나오는 값 (소문자 영어 구)
const themeNameByKeyword: Readonly<Record<string, string>> = {
  "cafe hopping": "카페 투어",
  palace: "궁궐",
  "street food": "길거리 음식",
  "night view": "야경",
  "traditional market": "전통시장",
  hanok: "한옥",
  shopping: "쇼핑",
  "k-pop": "K-팝",
  seongsu: "성수동",
  "hanok village": "한옥마을",
  "han river": "한강",
  coffee: "커피",
};

// 음식: 추출 지침의 예시 값과 자주 나오는 값 (소문자 영어)
const foodNameByKeyword: Readonly<Record<string, string>> = {
  "egg tart": "에그타르트",
  bindaetteok: "빈대떡",
  tteokbokki: "떡볶이",
  hotteok: "호떡",
  gimbap: "김밥",
  "mayak gimbap": "마약김밥",
  "salt bread": "소금빵",
  kimchi: "김치",
  bibimbap: "비빔밥",
  "fried chicken": "치킨",
  ramyeon: "라면",
  coffee: "커피",
};

export type KeywordKind = "theme" | "food";

/** 주제·음식 이름 > 한국어 이름 (대소문자·앞뒤 공백 무시, 목록에 없으면 원문) */
export function toKoreanKeywordName(keyword: string, kind: KeywordKind): string {
  const nameByKeyword = kind === "theme" ? themeNameByKeyword : foodNameByKeyword;
  return Object.hasOwn(nameByKeyword, keyword.trim().toLowerCase())
    ? nameByKeyword[keyword.trim().toLowerCase()]
    : keyword;
}
