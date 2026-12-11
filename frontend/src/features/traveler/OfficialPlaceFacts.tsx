import type { OfficialPlace } from "@/api/seoulitApiTypes";
import { OpeningHoursText } from "./OpeningHoursText";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { ExternalLink } from "@/design/components/ExternalLink";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toAccessibilityText } from "./toAccessibilityText";

interface OfficialPlaceFactsProps {
  official: OfficialPlace;
  // 재단 공식 정보의 지하철 안내 (출구 포함)
  foundationSubwayInfo?: string | null;
  messages: TravelerMessages;
}

// 역 안내 한 줄의 노선 번호 (예: "지하철 2호선 삼성역", "종로5가 (1호선)")
const SUBWAY_LINE_PATTERN = /([1-9])호선/;

/** 역 안내 여러 줄 > 첫 줄의 노선 번호와 이름 (번호 배지로 그리므로 글에서 노선 표기 제거) */
function toNearestStation(subwayText: string) {
  const firstLine = subwayText.split("\n").map((line) => line.trim()).find(Boolean) ?? "";
  const lineNumber = firstLine.match(SUBWAY_LINE_PATTERN)?.[1];
  const stationText = firstLine.replace(/^지하철\s*[1-9]호선\s*/, "").replace(/\s*\([1-9]호선[^)]*\)/, "");
  return { lineNumber, stationText };
}

const joinSubwayInfo = (official: OfficialPlace, foundationSubwayInfo?: string | null) =>
  [foundationSubwayInfo, official.subwayInfo].filter(Boolean).join("\n");

/** 공식 정보 표 (시안 137:6588): 주소, 운영 정보, 가까운 역, 공식 외국어 (값이 있는 줄만) */
export function OfficialPlaceFacts({
  official,
  foundationSubwayInfo,
  messages,
}: OfficialPlaceFactsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const { lineNumber, stationText } = toNearestStation(joinSubwayInfo(official, foundationSubwayInfo));
  const rows = [
    { label: messages.addressLabel, content: official.address },
    { label: resultMessages.operatingInfoLabel, content: official.operatingHours && <OpeningHoursText openingHoursText={official.operatingHours} /> },
    {
      label: resultMessages.nearestStationLabel,
      content: stationText && (
        <span className="flex items-start gap-1">
          {lineNumber && (
            <span
              style={{ backgroundColor: `var(--seoulit-subway-line-${lineNumber})` }}
              className="flex size-5 shrink-0 items-center justify-center rounded-full text-base leading-none font-semibold text-on-photo"
            >
              {lineNumber}
            </span>
          )}
          {stationText}
        </span>
      ),
    },
    {
      label: resultMessages.officialLanguagesLabel,
      content: official.availableLanguages.length > 0 && (
        <span className="flex flex-wrap gap-1">
          {official.availableLanguages.map((languageCode) => (
            <span
              key={languageCode}
              title={messages.toLanguageName(languageCode)}
              className="flex h-6.5 items-center rounded-full border border-border bg-surface px-3 text-xs leading-none font-medium tracking-compact text-text"
            >
              {languageCode.toUpperCase()}
            </span>
          ))}
        </span>
      ),
    },
  ].filter((row) => row.content);

  return (
    <div className="flex flex-col gap-6">
      <h3 className="text-lg leading-none font-semibold tracking-compact text-text-panel-title">{resultMessages.officialPanelTitle}</h3>
      <dl className="grid grid-cols-[minmax(4.875rem,auto)_1fr] gap-x-6 gap-y-5 text-lg leading-none font-medium">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="tracking-heading text-text-subtitle">{row.label}</dt>
            <dd className="min-w-0 break-words whitespace-pre-line text-text">{row.content}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** 시안 표 밖의 공식 값: 사진, 상세 소개, 전체 역 안내, 휴무·연락처 등, 홈페이지 */
export function OfficialPlaceExtraFacts({
  official,
  foundationSubwayInfo,
  messages,
}: OfficialPlaceFactsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const factMessages = getPlaceFactMessages(messages.uiLanguage);
  const labels = resultMessages.detailLabels;
  const { extras } = official;
  const extraRows = [
    { label: resultMessages.nearestStationLabel, factText: joinSubwayInfo(official, foundationSubwayInfo) },
    { label: factMessages.descriptionLabel, factText: official.summary },
    { label: labels.closedDays, factText: extras?.closedDays },
    { label: labels.phone, factText: extras?.phone },
    { label: labels.price, factText: extras?.priceText ?? (extras?.isFree ? labels.free : null) },
    { label: labels.period, factText: [extras?.startsOn, extras?.endsOn].filter(Boolean).join(" ~ ") },
    { label: labels.venue, factText: extras?.venue },
    { label: labels.audience, factText: extras?.audience },
    { label: labels.reservation, factText: extras?.reservationStatus },
    { label: labels.accessibility, factText: toAccessibilityText(extras?.accessibility, labels) },
    {
      label: factMessages.localNamesLabel,
      factText: extras?.titles.map((title) => `${title.language.toUpperCase()} ${title.title}`).join("\n"),
    },
  ].filter((row) => row.factText);
  const homepageUrl = toSafeExternalUrl(extras?.homepage ?? null);

  return (
    <div className="flex flex-col gap-4">
      {extras?.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
        <img src={extras.imageUrl} alt="" referrerPolicy="no-referrer" className="max-h-64 w-full rounded-field object-cover" />
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 text-base">
        {extraRows.map((factRow) => (
          <div key={factRow.label} className="contents">
            <dt className="text-text-muted">{factRow.label}</dt>
            <dd className="min-w-0 font-medium break-words whitespace-pre-line text-text">{factRow.factText}</dd>
          </div>
        ))}
        {homepageUrl && (
          <div className="contents">
            <dt className="text-text-muted">{messages.homepageLabel}</dt>
            <dd className="min-w-0 break-all">
              <ExternalLink externalUrl={homepageUrl}>{homepageUrl}</ExternalLink>
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
