import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SavedPlaceDetail } from "@/core/savedPlaceDetails";
import { toPlaceShortsKeyByName } from "@/core/placeShortsKey";
import { useLikedPlaceInfo } from "@/core/useLikedPlaceInfo";
import { usePlaceShortsCount } from "@/core/usePlaceShortsCount";
import { toLikedPlaceLinkPath } from "@/core/toLikedPlaceLinkPath";
import { toMapSearchUrl } from "@/core/toMapSearchUrl";
import { joinClassNames } from "@/design/joinClassNames";
import { CARD_ACTIONS_LAYER_CLASS_NAME, CARD_LINK_FOCUS_CLASS_NAME, CardTitleLink } from "@/features/shared/CardTitleLink";
import { cardPlainButtonClassName, PlaceCardPhoto } from "@/features/shared/PlaceCardPhoto";
import { SaveButton } from "@/features/shared/SaveButton";
import { likesMessages } from "@/i18n/likesMessages";
import { getResultMessages } from "@/i18n/ResultMessages";

interface LikedPlaceCardProps {
  placeName: string;
  // 표시 값 없이 저장한 예전 항목은 undefined
  detail: SavedPlaceDetail | undefined;
  uiLanguage: UiLanguage;
}

/** 좋아요 카드 460 (Figma 236:1346): 사진 > 이름 > 출처 > 지도에서 보기 (사진·이름은 알맞은 페이지를 새 탭으로 여는 링크) */
export function LikedPlaceCard({ placeName, detail, uiLanguage }: LikedPlaceCardProps) {
  const resultMessages = getResultMessages(uiLanguage);
  const category = detail?.category ?? "ATTRACTION";
  // 저장 때와 화면 언어가 다르면 큰 분류 이름
  const chipText = detail
    ? detail.labelLanguage === uiLanguage && detail.label
      ? detail.label
      : likesMessages[uiLanguage].categoryNames[detail.category]
    : null;
  const { photoUrls, source, nearbyDetail, isLoading } = useLikedPlaceInfo(detail, placeName, uiLanguage);
  // 주변 장소는 화면 언어로 받은 이름 (조회 전·실패면 저장된 이름)
  const displayName = nearbyDetail?.place?.title ?? placeName;
  // 결과에서 찾은 장소는 그 장소의 키, 못 찾았으면 저장된 이름으로 (조회 중에는 키가 바뀌므로 기다림)
  const shortsKey = isLoading ? null : (source?.placeShortsKey ?? toPlaceShortsKeyByName(placeName));
  const relatedShortCount = usePlaceShortsCount(shortsKey);
  // 영상 장소는 결과 화면의 그 장소, 주변 장소는 장소 페이지 (알 수 없으면 링크 아님)
  const linkPath = toLikedPlaceLinkPath(detail, source?.placeMentionId ?? null);
  const sourceName = detail?.source ? resultMessages.sourceNameBySource[detail.source] : undefined;
  return (
    <li className={joinClassNames("flex animate-rise flex-col overflow-hidden rounded-field bg-surface-muted", CARD_LINK_FOCUS_CLASS_NAME)}>
      <PlaceCardPhoto
        imageUrl={photoUrls[0]}
        alternativeImageUrls={photoUrls.slice(1)}
        iconName={category === "RESTAURANT" ? "cutlery" : category === "EVENT" ? "ticket" : "landmark"}
        fallbackClassName="bg-tag-teal"
        chipText={chipText}
        className="aspect-[23/15] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-1/4 after:bg-linear-to-t after:from-surface-muted after:to-transparent"
      >
        <SaveButton
          placeName={placeName}
          placeId={detail?.placeId}
          category={category}
          label={resultMessages.savePlaceLabel}
          className="absolute right-6 bottom-6 border-0"
        />
      </PlaceCardPhoto>
      <div className="flex flex-1 flex-col items-start gap-4 p-5 sm:p-6">
        <CardTitleLink href={linkPath} className="font-display text-subhead leading-tight font-semibold tracking-heading break-words text-text">
          {displayName}
        </CardTitleLink>
        {relatedShortCount !== null && relatedShortCount > 0 && (
          <p className="text-base text-text-subtle">{likesMessages[uiLanguage].formatRelatedShortsCount(relatedShortCount)}</p>
        )}
        {sourceName && (
          <span className="flex h-6 items-center rounded-full bg-text/5 px-3 text-xs text-text-subtle">{sourceName}</span>
        )}
        <a
          href={toMapSearchUrl(placeName, uiLanguage)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${cardPlainButtonClassName} mt-auto ${CARD_ACTIONS_LAYER_CLASS_NAME}`}
        >
          {resultMessages.viewOnMapLabel}
        </a>
      </div>
    </li>
  );
}
