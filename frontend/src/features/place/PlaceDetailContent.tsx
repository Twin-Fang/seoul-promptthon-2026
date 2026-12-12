"use client";

import type { NearbyDetail } from "@/api/seoulitApiTypes";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";
import { toMapSearchUrl } from "@/core/toMapSearchUrl";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { AiBadge } from "@/design/components/AiBadge";
import { LinkButton } from "@/design/components/LinkButton";
import { joinClassNames } from "@/design/joinClassNames";
import { SaveButton } from "@/features/shared/SaveButton";
import { OpenStatusView } from "@/features/traveler/OpenStatusLine";
import { SourceTag } from "@/features/traveler/SourceTag";
import { toDisplayCategoryName } from "@/features/traveler/toResultCards";
import { aiTranslationLabelByLanguage } from "@/i18n/aiTranslationMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { PlaceAside, usePlaceAside } from "./PlaceAside";
import { PlaceFactList } from "./PlaceFactList";

// 큰 분류 > 하트 저장 분류 (그 밖은 가볼 만한 곳)
const SAVED_CATEGORY_BY_CODE: Readonly<Record<string, SavedPlaceCategory>> = { restaurant: "RESTAURANT", event: "EVENT", program: "EVENT" };

// 버튼 높이 64, 모서리 20, 글자 20, 두 개가 폭을 나눠 가짐, 글자가 길면 한 줄씩 (Figma 254:5795)
const ACTION_BUTTON_CLASS_NAME = "h-16! min-w-fit flex-1 rounded-field! text-input! tracking-heading";

interface PlaceDetailContentProps {
  placeId: string;
  // 장소 기본 값이 있는 상세 응답
  detail: NearbyDetail & { place: NonNullable<NearbyDetail["place"]> };
  messages: TravelerMessages;
}

/** 주변 장소 페이지 본문: 왼쪽(이름·분류·영업 상태·하트, 소개, 정보 상자, 버튼) + 오른쪽(사진, 지도), 폰은 한 열 */
export function PlaceDetailContent({ placeId, detail, messages }: PlaceDetailContentProps) {
  const { place } = detail;
  const resultMessages = getResultMessages(messages.uiLanguage);
  const aside = usePlaceAside(place);
  const categoryName = toDisplayCategoryName(place.categoryName);
  const savedCategory: SavedPlaceCategory = SAVED_CATEGORY_BY_CODE[place.categoryCode ?? ""] ?? "ATTRACTION";
  const summary = detail.summary;

  return (
    <article
      className={joinClassNames(
        "grid items-start gap-6",
        aside.hasAside ? "lg:grid-cols-[minmax(0,32.375rem)_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-4" : "max-w-lg",
      )}
    >
      <header className="relative flex min-w-0 flex-col gap-4 pr-16 lg:col-start-1 lg:row-start-1">
        <h1 className="font-display text-feature font-bold! tracking-heading break-words text-text lg:text-section">{place.title}</h1>
        <SaveButton
          placeName={place.title}
          placeId={placeId}
          category={savedCategory}
          label={resultMessages.savePlaceLabel}
          details={{
            label: categoryName ?? null,
            labelLanguage: messages.uiLanguage,
            imageUrl: place.imageUrl,
            source: place.source,
            placeMentionId: null,
            placeOriginKind: "NEARBY",
          }}
          className="absolute top-0 right-0"
        />
        {(categoryName || place.source || detail.isTranslated) && (
          <div className="flex flex-wrap items-center gap-2">
            {categoryName && (
              <span className="flex h-6 items-center rounded-full bg-surface-strong px-3 text-xs font-medium text-text">{categoryName}</span>
            )}
            <SourceTag source={place.source} messages={messages} appearance="plainOutlined" />
            {detail.isTranslated && <AiBadge label={aiTranslationLabelByLanguage[messages.uiLanguage]} />}
          </div>
        )}
        {place.openStatus && <OpenStatusView openStatus={place.openStatus} messages={messages} />}
      </header>

      {aside.hasAside && (
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PlaceAside place={place} aside={aside} messages={messages} />
        </div>
      )}

      <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-2">
        {summary && <p className="text-base break-words whitespace-pre-line text-text">{summary}</p>}
        <PlaceFactList place={place} detail={detail} messages={messages} />
        <div className="flex flex-wrap gap-2">
          <PlaceActionLinks place={place} messages={messages} />
        </div>
      </div>
    </article>
  );
}

/** 버튼: 웹사이트 열기(홈페이지가 있을 때), 지도에서 보기 */
function PlaceActionLinks({ place, messages }: { place: PlaceDetailContentProps["detail"]["place"]; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const homepageUrl = toSafeExternalUrl(place.homepage);
  return (
    <>
      {homepageUrl !== null && (
        <LinkButton href={homepageUrl} isExternal variant="primary" className={`${ACTION_BUTTON_CLASS_NAME} bg-brand!`}>
          {resultMessages.detailLabels.homepage}
        </LinkButton>
      )}
      <LinkButton
        href={toMapSearchUrl(place.title, messages.uiLanguage)}
        isExternal
        variant="outline"
        className={`${ACTION_BUTTON_CLASS_NAME} border-transparent! bg-surface-muted! hover:bg-surface-strong!`}
      >
        {resultMessages.viewOnMapLabel}
      </LinkButton>
    </>
  );
}
