import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { PlaceStampTone } from "@/design/components/PlaceStamp";

export interface HeroExampleStamp {
  placeName: string;
  // 도장 위 줄: 자치구 (화면 언어별 표기)
  districtNameByLanguage: Record<UiLanguage, string>;
  tone: Extract<PlaceStampTone, "verified" | "missing">;
  rotationDegrees: number;
}

// 첫 화면 도장 예시 3개: 공식 확인 2곳, 데이터에 없는 1곳 (결과 화면의 도장 두 종류를 미리 보여 줌)
export const heroExampleStamps: HeroExampleStamp[] = [
  {
    placeName: "감꽃당",
    districtNameByLanguage: { en: "Jongno-gu", ko: "종로구" },
    tone: "verified",
    rotationDegrees: -8,
  },
  {
    placeName: "경복궁",
    districtNameByLanguage: { en: "Jongno-gu", ko: "종로구" },
    tone: "verified",
    rotationDegrees: 5,
  },
  {
    placeName: "성수동 카페거리",
    districtNameByLanguage: { en: "Seongdong-gu", ko: "성동구" },
    tone: "missing",
    rotationDegrees: -4,
  },
];
