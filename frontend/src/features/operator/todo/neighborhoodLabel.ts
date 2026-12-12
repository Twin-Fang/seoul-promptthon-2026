/**
 * 동네 표시 이름: 영상에서 뽑힌 로마자 동네("Myeongdong") > 한국어("명동"), 모르는 이름은 그대로
 * 순수 함수 파일 (불러오는 파일 없음)
 */

// 비교용 이름(소문자, 공백·하이픈 없음, -dong/-gu 뺀 것) > 한국어 이름
const koreanNeighborhoodNameByKey: Record<string, string> = {
  ikseon: "익선동",
  seongsu: "성수동",
  myeongdong: "명동",
  anguk: "안국",
  hongdae: "홍대",
  hongik: "홍대",
  itaewon: "이태원",
  haebangchon: "해방촌",
  gyeongnidan: "경리단길",
  gangnam: "강남",
  jongno: "종로",
  insadong: "인사동",
  samcheong: "삼청동",
  bukchon: "북촌",
  seochon: "서촌",
  yeonnam: "연남동",
  mangwon: "망원동",
  hapjeong: "합정",
  sinchon: "신촌",
  ewha: "이대",
  hannam: "한남동",
  euljiro: "을지로",
  dongdaemun: "동대문",
  namdaemun: "남대문",
  yeouido: "여의도",
  yeongdeungpo: "영등포",
  jamsil: "잠실",
  apgujeong: "압구정",
  cheongdam: "청담동",
  sinsa: "신사동",
  garosugil: "가로수길",
  konkuk: "건대",
  kondae: "건대",
  gwanghwamun: "광화문",
  seoullo: "서울로",
  namsan: "남산",
  banpo: "반포",
  songpa: "송파",
  seokchon: "석촌",
  yongsan: "용산",
  daehakro: "대학로",
  daehangno: "대학로",
  gyeongbokgung: "경복궁",
  seoulforest: "서울숲",
  ttukseom: "뚝섬",
  junggu: "중구",
  mapo: "마포",
  seodaemun: "서대문",
  seongbuk: "성북",
  jung: "중구",
  // 서울 자치구 중 위에 없는 것 (영상에서 구 이름이 로마자로 뽑힘, 예: Gangseo)
  gangdong: "강동",
  gangbuk: "강북",
  gangseo: "강서",
  gwanak: "관악",
  gwangjin: "광진",
  guro: "구로",
  geumcheon: "금천",
  nowon: "노원",
  dobong: "도봉",
  dongjak: "동작",
  seocho: "서초",
  seongdong: "성동",
  yangcheon: "양천",
  eunpyeong: "은평",
  jungnang: "중랑",
};

// 비교용 이름: 소문자, 따로 붙은 행정 구역 접미사(" dong", "-gu") 제거, 공백·하이픈 제거
function toNeighborhoodKey(neighborhoodName: string): string {
  return neighborhoodName
    .toLowerCase()
    .replace(/[\s-]+(dong|gu)$/, "")
    .replace(/[\s-]+/g, "");
}

/** 동네 이름 > 한국어 표시 이름 (이미 한글이거나 모르는 이름은 그대로) */
export function toKoreanNeighborhoodName(neighborhoodName: string): string {
  const trimmedName = neighborhoodName.trim();
  return koreanNeighborhoodNameByKey[toNeighborhoodKey(trimmedName)] ?? trimmedName;
}
