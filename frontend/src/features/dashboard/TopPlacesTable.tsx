import type { TopPlace } from "@/api/seoulitApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatPercent } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import { MeterBar } from "@/design/components/MeterBar";
import { ShareBar } from "@/design/components/ShareBar";
import { StatusSeal } from "@/design/components/StatusSeal";
import { toLanguageBackgroundClassName } from "./dashboardLabels";

interface TopPlacesTableProps {
  topPlaces: TopPlace[];
  onPlaceSelected: (place: TopPlace) => void;
}

/** 관심 장소 순위표: 서버가 정한 순위 그대로, 공식 데이터 칸은 상태 인장(일치·찾지 못함), 행을 누르면 근거 영상 서랍 */
export function TopPlacesTable({
  topPlaces,
  onPlaceSelected,
}: TopPlacesTableProps) {
  // 막대 길이 기준값 (표시용 눈금, 점수 자체는 서버 값)
  const highestInterestScore = Math.max(
    ...topPlaces.map((place) => place.interestScore),
    1,
  );

  const columns: Array<DataTableColumn<TopPlace>> = [
    {
      columnKey: "rank",
      header: "순위",
      renderCell: (place) => (
        <span className="font-mono text-xs font-semibold text-text-muted tabular-nums">
          {String(place.rank).padStart(2, "0")}
        </span>
      ),
    },
    {
      columnKey: "place",
      header: "장소",
      renderCell: (place) => (
        <div className="min-w-40">
          <p className="font-display text-base font-semibold break-words text-text">
            {place.displayName}
          </p>
          <p className="text-xs text-text-muted">
            {place.category && `${toCategoryName(place.category, "ko")} · `}
            영상 {place.videoCount}건
            {place.submittedCount > 0 &&
              ` · 여행자 제출 ${place.submittedCount}건`}
          </p>
        </div>
      ),
    },
    {
      columnKey: "interestScore",
      header: "관심점수",
      renderCell: (place) => (
        <div className="flex min-w-28 flex-col gap-1.5">
          <span className="font-mono font-semibold tabular-nums">
            {place.interestScore.toFixed(1)}
          </span>
          <MeterBar
            fillRatio={place.interestScore / highestInterestScore}
            label={`관심점수 ${place.interestScore.toFixed(1)}`}
          />
        </div>
      ),
    },
    {
      columnKey: "languageShare",
      header: "언어 분포",
      isHiddenOnSmallScreen: true,
      renderCell: (place) => {
        const shareEntries = Object.entries(place.languageShare);
        return (
          <div className="flex min-w-36 flex-col gap-1.5">
            <p className="flex flex-wrap gap-x-2 text-xs text-text-muted">
              {shareEntries.map(([languageCode, shareRatio]) => (
                <span key={languageCode} className="inline-flex items-center gap-1">
                  <span
                    aria-hidden
                    className={`size-2 rounded-full ${toLanguageBackgroundClassName(languageCode)}`}
                  />
                  {toKoreanLanguageName(languageCode)}{" "}
                  {formatPercent(shareRatio)}
                </span>
              ))}
            </p>
            <ShareBar
              segments={shareEntries.map(([languageCode, shareRatio]) => ({
                segmentKey: languageCode,
                ratio: shareRatio,
                colorClassName: toLanguageBackgroundClassName(languageCode),
                label: `${toKoreanLanguageName(languageCode)} ${formatPercent(shareRatio)}`,
              }))}
            />
          </div>
        );
      },
    },
    {
      columnKey: "visitSeoul",
      header: "공식 데이터",
      renderCell: (place) =>
        place.isInVisitSeoul ? (
          <StatusSeal tone="verified" label="일치" />
        ) : (
          <StatusSeal
            tone="missing"
            label="찾지 못함"
            title="없음이 아니라 자동 공식 정보 대조 실패일 수 있습니다"
          />
        ),
    },
    {
      columnKey: "missingLanguages",
      header: "언어 공백",
      isHiddenOnSmallScreen: true,
      renderCell: (place) =>
        place.missingLanguages.length === 0 ? (
          <span className="text-text-muted">-</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {place.missingLanguages.map((languageCode) => (
              <Badge
                key={languageCode}
                tone="outline"
                title={languageCode}
              >
                {toKoreanLanguageName(languageCode)}
              </Badge>
            ))}
          </div>
        ),
    },
    {
      columnKey: "evidence",
      header: "근거",
      renderCell: (place) => {
        const markedVideoCount = place.evidenceVideos.filter(
          (evidenceVideo) => evidenceVideo.isMarkedMismatch,
        ).length;
        return (
          <span className="text-xs font-semibold whitespace-nowrap text-text underline decoration-border-strong underline-offset-4">
            영상 {place.videoCount}건
            {markedVideoCount > 0 && ` · 제외 ${markedVideoCount}건`}
          </span>
        );
      },
    },
  ];

  return (
    <DataTable paginationName="dashboard-top-places"
      caption="외국인 관심 장소 상위 20곳"
      columns={columns}
      rows={topPlaces}
      getRowKey={(place) => place.placeKey}
      onRowSelected={onPlaceSelected}
    />
  );
}
