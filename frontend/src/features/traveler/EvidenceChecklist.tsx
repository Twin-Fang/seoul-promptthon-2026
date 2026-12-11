import { toLocalizedPlaceName } from "./toLocalizedPlaceName";
import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface EvidenceChecklistProps {
  place: AnalyzedPlace;
  messages: TravelerMessages;
}

interface CheckItem {
  title: string;
  description: string;
  isConfirmed: boolean;
}

/** 교차 확인 항목: 응답에 담긴 출처만 (장면 근거는 타임라인 점 안내) */
function toCheckItems(
  place: AnalyzedPlace,
  messages: TravelerMessages,
): CheckItem[] {
  const result = getResultMessages(messages.uiLanguage);
  const items: CheckItem[] = [];
  const official = place.matchStatus === "MATCHED" ? place.official : null;

  const verifiedSources = place.verifiedSources ?? [];
  // 출처 목록이 있는데 비짓서울이 없으면 비짓서울 확인이라고 하지 않음
  const isVisitSeoulConfirmed = verifiedSources.length === 0 || verifiedSources.includes("visitSeoul");

  if (official !== null) {
    if (isVisitSeoulConfirmed) {
      items.push({ title: "Visit Seoul", description: result.visitSeoulCheck, isConfirmed: true });
    }
    if (official.availableLanguages.length > 0) {
      items.push({
        title: result.languageCheckTitle,
        description: result.formatLanguageCheck(
          official.availableLanguages.map(messages.toLanguageName).join(", "),
        ),
        isConfirmed: true,
      });
    }
  } else {
    items.push({ title: "Visit Seoul", description: result.visitSeoulMissing, isConfirmed: false });
  }
  // 위치 확인 항목과 겹치는 출처는 제외
  verifiedSources.forEach((source) => {
    const isAlreadyListed =
      source === "visitSeoul" ||
      (official === null && source === "businessLicense" && place.locatedPlace?.source === "publicData") ||
      (official === null && source === "mapSearch" && place.locatedPlace?.source === "mapData");
    if (!isAlreadyListed) {
      items.push({ ...result.verifiedSourceChecks[source], isConfirmed: true });
    }
  });
  if (place.realtime && place.realtime.dataSource !== "DEMO") {
    items.push({
      title: result.realtimeCheckTitle,
      description: result.formatRealtimeCheck(
        // 구역 이름은 한국어뿐이라 다른 화면 언어는 장소 이름으로
        messages.uiLanguage === "ko" ? place.realtime.areaName : toLocalizedPlaceName(place, messages.uiLanguage),
      ),
      isConfirmed: true,
    });
  }
  if (official === null && place.locatedPlace) {
    const isPublicData = place.locatedPlace.source === "publicData";
    items.push({
      title: isPublicData ? result.publicDataCheckTitle : result.mapDataCheckTitle,
      description: isPublicData ? result.publicDataCheck : result.mapDataCheck,
      isConfirmed: isPublicData,
    });
  }
  return items;
}

/** 공공데이터 교차 확인 목록 */
export function EvidenceChecklist({ place, messages }: EvidenceChecklistProps) {
  return (
    <section className="flex flex-col gap-6 rounded-field bg-surface-muted p-6">
      <h3 className="text-lg leading-none font-semibold tracking-compact text-text-panel-title">
        {getResultMessages(messages.uiLanguage).checkListTitle}
      </h3>
      <ul className="flex flex-col gap-5">
        {toCheckItems(place, messages).map((item) => (
          <li key={item.title} className="flex items-center gap-3">
            <span
              className={joinClassNames(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-on-photo",
                item.isConfirmed ? "bg-tag-teal" : "bg-border-strong",
              )}
            >
              <Icon name={item.isConfirmed ? "check" : "info"} className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-lg leading-none font-medium break-words text-text">{item.title}</span>
              <span className="mt-1 block text-base leading-4 font-medium tracking-compact break-words text-text-subtitle">{item.description}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
