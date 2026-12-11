import type { AnalyzedPlace } from "@/api/seoulitApiTypes";
import { ExampleTag } from "@/design/components/ExampleTag";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { getResultExamples } from "./resultExamples";

interface EvidenceChecklistProps {
  place: AnalyzedPlace;
  isFoundInVideo: boolean;
  messages: TravelerMessages;
}

interface CheckItem {
  title: string;
  description: string;
  isConfirmed: boolean;
  isExample?: boolean;
}

/** 교차 확인 항목: 응답의 근거 + (공식 일치 장소) 아직 연동 전인 출처의 예시 */
function toCheckItems(
  place: AnalyzedPlace,
  isFoundInVideo: boolean,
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
      description: result.formatRealtimeCheck(place.realtime.areaName),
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
  if (place.evidence) {
    const sourceText = isFoundInVideo
      ? messages.videoTimeline.videoEvidenceSourceText
      : place.evidenceSource && messages.evidenceSourceText[place.evidenceSource];
    const confidenceText =
      place.confidence &&
      `${messages.confidenceLabel} ${messages.confidenceLevelText[place.confidence] ?? place.confidence}`;
    items.push({
      title: [messages.evidenceLabel, sourceText, confidenceText].filter(Boolean).join(" · "),
      description: `“${place.evidence}”`,
      isConfirmed: false,
    });
  }
  if (official !== null) {
    for (const example of getResultExamples(messages.uiLanguage).checkItems) {
      items.push({ ...example, isConfirmed: false, isExample: true });
    }
  }
  return items;
}

/** 공공데이터 교차 확인 목록 */
export function EvidenceChecklist({ place, isFoundInVideo, messages }: EvidenceChecklistProps) {
  return (
    <section className="flex flex-col gap-4 rounded-field bg-surface-muted p-6">
      <h3 className="text-lg font-semibold text-text-muted">
        {getResultMessages(messages.uiLanguage).checkListTitle}
      </h3>
      <ul className="flex flex-col gap-3">
        {toCheckItems(place, isFoundInVideo, messages).map((item) => (
          <li key={item.title} className="flex items-center gap-4">
            <span
              className={joinClassNames(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-on-photo",
                item.isConfirmed ? "bg-tag-teal" : "bg-border-strong",
              )}
            >
              <Icon name={item.isConfirmed ? "check" : "info"} className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2 text-base font-semibold break-words text-text">
                {item.title}
                {item.isExample && <ExampleTag label={getResultMessages(messages.uiLanguage).exampleLabel} />}
              </span>
              <span className="block text-sm break-words text-text-muted">{item.description}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
