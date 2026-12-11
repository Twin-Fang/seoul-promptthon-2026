export interface OfficialSubwayStation {
  // 노선 번호 (예: "1", "3"), 없으면 빈 배열
  lineNumbers: string[];
  // 노선 표기를 뺀 역 이름·거리 (예: "アングク 301m")
  stationText: string;
}

// "(1호선, 3호선)" 괄호 노선 표기, "지하철 2호선" 앞 표기
const BRACKET_LINE_PATTERN = /\s*\([^)]*[1-9]호선[^)]*\)/;
const PREFIX_LINE_PATTERN = /^지하철\s*[1-9]호선\s*/;
const LINE_NUMBER_PATTERN = /([1-9])호선/g;

/** 공식 지하철 안내 여러 줄 > 역 목록 (노선은 번호로, 같은 역 이름은 한 번만) */
export function toOfficialSubwayStations(subwayText: string | null | undefined): OfficialSubwayStation[] {
  const stations: OfficialSubwayStation[] = [];
  const seenStationTexts = new Set<string>();
  for (const line of (subwayText ?? "").split("\n").map((text) => text.trim()).filter(Boolean)) {
    const lineNumbers = [...line.matchAll(LINE_NUMBER_PATTERN)].map((match) => match[1]);
    const stationText = line.replace(PREFIX_LINE_PATTERN, "").replace(BRACKET_LINE_PATTERN, "").trim();
    if (stationText && !seenStationTexts.has(stationText)) {
      seenStationTexts.add(stationText);
      stations.push({ lineNumbers: [...new Set(lineNumbers)], stationText });
    }
  }
  return stations;
}

/** 화면에 보일 지하철 안내 원문: 공식 정보가 있으면 그것만, 없으면 재단 안내 (한국어 화면에서만, 번역이 없어서) */
export function pickSubwayInfoText(
  officialSubwayInfo: string | null | undefined,
  foundationSubwayInfo: string | null | undefined,
  isKoreanScreen: boolean,
): string {
  if (officialSubwayInfo?.trim()) {
    return officialSubwayInfo;
  }
  return isKoreanScreen ? (foundationSubwayInfo ?? "") : "";
}
