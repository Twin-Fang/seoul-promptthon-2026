import type { ReactNode } from "react";
import type { OfficialPlace } from "@/api/seoulitApiTypes";
import type { IconName } from "@/design/components/Icon";
import { FactTerm } from "@/features/shared/FactTerm";
import { OpeningHoursText } from "./OpeningHoursText";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { AiBadge } from "@/design/components/AiBadge";
import { ExternalLink } from "@/design/components/ExternalLink";
import { hasKoreanOfficialText } from "@/core/hasKoreanOfficialText";
import { aiTranslationLabelByLanguage } from "@/i18n/aiTranslationMessages";
import { koreanOriginalNoteByLanguage } from "@/i18n/koreanOriginalNoteMessages";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toAccessibilityText } from "./toAccessibilityText";
import { pickSubwayInfoText, toOfficialSubwayStations, type OfficialSubwayStation } from "./toOfficialSubwayStations";

interface OfficialPlaceFactsProps {
  official: OfficialPlace;
  // 재단 공식 정보의 지하철 안내 (출구 포함)
  foundationSubwayInfo?: string | null;
  messages: TravelerMessages;
}

/** 역 한 줄: 노선 번호 색 원(여러 노선이면 나란히) + 역 이름·거리 */
function SubwayStationRow({ station }: { station: OfficialSubwayStation }) {
  return (
    <span className="flex items-start gap-1">
      {station.lineNumbers.map((lineNumber) => (
        <span
          key={lineNumber}
          // 노선 색은 토큰 변수 (1~9호선)
          style={{ backgroundColor: `var(--seoulit-subway-line-${lineNumber})` }}
          className="flex size-5 shrink-0 items-center justify-center rounded-full text-base leading-none font-semibold text-on-photo"
        >
          {lineNumber}
        </span>
      ))}
      {station.stationText}
    </span>
  );
}

const toStations = (official: OfficialPlace, foundationSubwayInfo: string | null | undefined, uiLanguage: string) =>
  toOfficialSubwayStations(pickSubwayInfoText(official.subwayInfo, foundationSubwayInfo, uiLanguage === "ko"));

/** 공식 정보 표 (Figma 137:6588): 주소, 운영 정보, 가까운 역, 공식 외국어 (값이 있는 줄만) */
export function OfficialPlaceFacts({
  official,
  foundationSubwayInfo,
  messages,
}: OfficialPlaceFactsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const nearestStation = toStations(official, foundationSubwayInfo, messages.uiLanguage)[0];
  const factRows: { iconName: IconName; label: string; content: ReactNode }[] = [
    { iconName: "home", label: messages.addressLabel, content: official.address },
    { iconName: "clock", label: resultMessages.operatingInfoLabel, content: official.operatingHours && <OpeningHoursText openingHoursText={official.operatingHours} /> },
    {
      iconName: "train",
      label: resultMessages.nearestStationLabel,
      content: nearestStation && <SubwayStationRow station={nearestStation} />,
    },
    {
      iconName: "globe",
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
  ];
  const rows = factRows.filter((row) => row.content);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg leading-none font-semibold tracking-compact text-text-panel-title">{resultMessages.officialPanelTitle}</h3>
        {official.isTranslated && <AiBadge label={aiTranslationLabelByLanguage[messages.uiLanguage]} />}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-5 text-lg leading-none font-medium">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <FactTerm iconName={row.iconName} label={row.label} />
            <dd className="min-w-0 break-words whitespace-pre-line text-text">{row.content}</dd>
          </div>
        ))}
      </dl>
      {hasKoreanOfficialText(official, messages.uiLanguage) && (
        <p className="text-sm leading-none text-text-muted">{koreanOriginalNoteByLanguage[messages.uiLanguage]}</p>
      )}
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
  const otherStations = toStations(official, foundationSubwayInfo, messages.uiLanguage).slice(1);
  // 편의시설 문구는 한국어 원문뿐이라 한국어 화면에서만
  const accessibilityText = messages.uiLanguage === "ko" ? toAccessibilityText(extras?.accessibility, labels) : "";
  const extraRows = [
    {
      // 가장 가까운 역은 위 표에 있으므로 나머지 역만 (같은 역 중복 없음)
      label: resultMessages.nearestStationLabel,
      factText: otherStations.length > 0 && (
        <span className="flex flex-col gap-1">
          {otherStations.map((station) => (
            <SubwayStationRow key={station.stationText} station={station} />
          ))}
        </span>
      ),
    },
    { label: factMessages.descriptionLabel, factText: official.summary },
    { label: labels.closedDays, factText: extras?.closedDays },
    { label: labels.phone, factText: extras?.phone },
    { label: labels.price, factText: extras?.priceText ?? (extras?.isFree ? labels.free : null) },
    { label: labels.period, factText: [extras?.startsOn, extras?.endsOn].filter(Boolean).join(" ~ ") },
    { label: labels.venue, factText: extras?.venue },
    { label: labels.audience, factText: extras?.audience },
    { label: labels.reservation, factText: extras?.reservationStatus },
    { label: labels.accessibility, factText: accessibilityText },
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
