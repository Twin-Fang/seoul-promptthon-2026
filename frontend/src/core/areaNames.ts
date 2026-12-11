/**
 * 지역 이름 표시 단일 지점: 운영 데이터의 영어 지역 이름 > 한국어 (표시할 때만, 비교·거르기 값은 원래 값 유지)
 * 순수 함수 파일
 */

// 영어 이름(소문자, "-dong" 같은 끝 뗀 꼴) > 한국어 이름
const koreanAreaNameByEnglishName: Record<string, string> = {
  myeongdong: "명동",
  anguk: "안국",
  apgujeong: "압구정",
  ikseon: "익선동",
  seongsu: "성수동",
  yeongdeungpo: "영등포",
  hongdae: "홍대",
  itaewon: "이태원",
  gangnam: "강남",
  jongno: "종로",
  insadong: "인사동",
  dongdaemun: "동대문",
  namdaemun: "남대문",
  euljiro: "을지로",
  yeouido: "여의도",
  mangwon: "망원동",
  yeonnam: "연남동",
  jamsil: "잠실",
  bukchon: "북촌",
  seochon: "서촌",
  gwanghwamun: "광화문",
  sinchon: "신촌",
  hannam: "한남동",
};

// "Seongsu-dong", "Mapo-gu" 처럼 붙는 행정 구역 접미사
const ADMINISTRATIVE_SUFFIX_PATTERN = /[\s-]+(?:dong|gu)$/;

/** 지역 이름 > 한국어 이름, 모르는 이름(이미 한국어 포함)은 그대로 */
export function toKoreanAreaName(areaName: string): string {
  const lookupKey = areaName.trim().toLowerCase().replace(ADMINISTRATIVE_SUFFIX_PATTERN, "");
  return koreanAreaNameByEnglishName[lookupKey] ?? areaName;
}
