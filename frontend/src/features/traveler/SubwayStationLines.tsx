import type { NearbyDetail } from "@/api/seoulitApiTypes";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

// 노선명에서 1~9호선 번호 추출 (예: "9호선", "Line 2")
const SUBWAY_LINE_NUMBER_PATTERN = /[1-9]/;

/** 가까운 지하철역 줄 목록: 노선 번호 색 원 + "역 이름, 걸어서 N분" */
export function SubwayStationLines({
  stations,
  messages,
}: {
  stations: NearbyDetail["subway"];
  messages: TravelerMessages;
}) {
  return (
    <span className="flex flex-col gap-1">
      {stations.map((station) => {
        const lineNumber = station.lines.join(" ").match(SUBWAY_LINE_NUMBER_PATTERN)?.[0];
        return (
          <span key={`${station.name}-${station.lines.join()}`} className="flex items-center gap-1">
            {lineNumber && (
              <span
                // 노선 색은 토큰 변수 (1~9호선)
                style={{ backgroundColor: `var(--seoulit-subway-line-${lineNumber})` }}
                className="flex size-5 shrink-0 items-center justify-center rounded-full text-xs leading-none font-semibold text-on-photo"
              >
                {lineNumber}
              </span>
            )}
            {station.name}, {messages.formatWalkMinutes(station.walkMinutes)}
          </span>
        );
      })}
    </span>
  );
}
