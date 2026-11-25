import type { PlaceStampTone } from "@/design/components/PlaceStamp";

export interface HeroExampleStamp {
  placeName: string;
  // 도장 위 줄: 자치구 (로마자 표기)
  districtName: string;
  tone: Extract<PlaceStampTone, "verified" | "missing">;
  rotationDegrees: number;
}

// 첫 화면 도장 예시 3개: 공식 확인 2곳, 데이터에 없는 1곳 (결과 화면의 도장 두 종류를 미리 보여 줌)
export const heroExampleStamps: HeroExampleStamp[] = [
  {
    placeName: "감꽃당",
    districtName: "Jongno-gu",
    tone: "verified",
    rotationDegrees: -8,
  },
  {
    placeName: "경복궁",
    districtName: "Jongno-gu",
    tone: "verified",
    rotationDegrees: 5,
  },
  {
    placeName: "성수동 카페거리",
    districtName: "Seongdong-gu",
    tone: "missing",
    rotationDegrees: -4,
  },
];
