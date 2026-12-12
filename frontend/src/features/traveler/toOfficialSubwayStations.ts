import { toLineNumber } from "./toTransitCards.ts";

export interface OfficialSubwayStation {
  // 노선 번호 (예: "1", "3"), 없으면 빈 배열
  lineNumbers: string[];
  // 노선 표기를 뺀 역 이름·거리 (예: "アングク 301m")
  stationText: string;
}

// "(1호선, 3호선)" 괄호 노선 표기 (화면 언어 표기 "(1号線, 京義・中央線)" 포함), "지하철 2호선" 앞 표기
const BRACKET_PATTERN = /\s*\(([^()]*)\)/g;
const PREFIX_LINE_PATTERN = /^지하철\s*[1-9]호선\s*/;
const LINE_NAME_DELIMITER_PATTERN = /[,·/]/;

/** 괄호 안 글 > 노선 표기 목록 (번호 노선이 하나도 없으면 노선 괄호가 아니라 빈 목록) */
const toBracketLines = (bracketText: string) => {
  const lines = bracketText.split(LINE_NAME_DELIMITER_PATTERN).map((line) => line.trim()).filter(Boolean);
  return lines.some((line) => toLineNumber(line) !== null) ? lines : [];
};

/** 공식 지하철 안내 여러 줄 > 역 목록 (노선은 번호로, 같은 역 이름은 한 번만) */
export function toOfficialSubwayStations(subwayText: string | null | undefined): OfficialSubwayStation[] {
  const stations: OfficialSubwayStation[] = [];
  const seenStationTexts = new Set<string>();
  for (const line of (subwayText ?? "").split("\n").map((text) => text.trim()).filter(Boolean)) {
    const bracketLines = [...line.matchAll(BRACKET_PATTERN)].flatMap((match) => toBracketLines(match[1]));
    const prefixLineNumber = line.match(PREFIX_LINE_PATTERN)?.[0].match(/[1-9]/)?.[0];
    const lineNumbers = [...(prefixLineNumber ? [prefixLineNumber] : []), ...bracketLines.map(toLineNumber).filter((lineNumber) => lineNumber !== null)];
    const stationText = line
      .replace(PREFIX_LINE_PATTERN, "")
      .replace(BRACKET_PATTERN, (bracketText, innerText: string) => (toBracketLines(innerText).length > 0 ? "" : bracketText))
      .trim();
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
