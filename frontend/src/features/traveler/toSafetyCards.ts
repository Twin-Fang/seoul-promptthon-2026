import type { NearbyInfo } from "@/api/seoulitApiTypes";
import type { PlaceFactMessages } from "@/i18n/PlaceFactMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

// 상태 3단계: 정상 청록 체크, 주의 주황 느낌표, 위험·의료 분홍 느낌표 (시안 220:363, 220:396, 220:406)
export type SafetyTone = "ok" | "caution" | "danger";

export interface SafetyCard {
  tone: SafetyTone;
  // 종류 라벨 (관광안내소, 공중화장실)
  kindLabel: string;
  // 시설 이름
  title: string;
  // 걸어서 걸리는 시간
  detailText: string;
  // 주소, 전화, 운영시간, 시설 속성 (있는 값만)
  infoLines: string[];
  sourceText: string;
}

// 편의와 안전 구역에 두는 시설 (나머지는 가는 방법 구역)
type SafetyFacilityType = "toilet" | "touristInformation";

function toInfoLines(facility: NearbyInfo["facilities"][number], labels: PlaceFactMessages): string[] {
  const attributes = facility.attributes;
  const attributeText = [
    attributes?.accessible && labels.accessibleLabel,
    attributes?.indoor === true && labels.indoorLabel,
    attributes?.indoor === false && labels.outdoorLabel,
    attributes?.isFree === true && labels.freeLabel,
    attributes?.isFree === false && labels.paidLabel,
    attributes?.placement && `${labels.placementLabel} ${attributes.placement}`,
    attributes?.level && `${labels.levelLabel} ${attributes.level}`,
  ]
    .filter(Boolean)
    .join(" · ");
  return [facility.address, facility.phone, facility.openingHours, attributeText].filter(
    (line): line is string => Boolean(line),
  );
}

/** 주변 시설 응답 > 편의와 안전 카드 (데이터 서버가 준 시설만, 없으면 빈 목록 > 구역 숨김) */
export function toSafetyCards(
  facilities: NearbyInfo["facilities"],
  messages: TravelerMessages,
  sourceTextByType: Record<SafetyFacilityType, string>,
  // 거리 표기와 시설 속성 라벨 (테스트가 직접 읽는 파일이라 호출부에서 받음)
  details: { formatDistance: (meters: number) => string; labels: PlaceFactMessages },
): SafetyCard[] {
  return facilities.flatMap((facility) =>
    facility.type === "toilet" || facility.type === "touristInformation"
      ? [
          {
            // 주변 시설 응답에는 점검 상태가 없어 모두 정상
            tone: "ok" as const,
            kindLabel: messages.nearbyFacilityTypeText[facility.type],
            title: facility.name,
            detailText: [messages.formatWalkMinutes(facility.walkMinutes), details.formatDistance(facility.distanceMeters)].join(" · "),
            infoLines: toInfoLines(facility, details.labels),
            sourceText: sourceTextByType[facility.type],
          },
        ]
      : [],
  );
}
