"use client";

import { parseSavedPlaceDetails } from "@/core/savedPlaceDetails";
import { SAVED_PLACE_DETAILS_STORAGE_KEY, SYNCED_SAVED_PLACES_STORAGE_KEY } from "@/core/storageKeys";
import { useStoredNameList, useStoredText } from "@/core/storedNameList";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useHasMounted } from "@/core/useHasMounted";
import { usePrepaintRelease } from "@/core/usePrepaintRelease";
import { useSavedPlaceOriginFill } from "@/core/useSavedPlaceOriginFill";
import { useSavedPlaceSync } from "@/core/useSavedPlaceSync";
import { useSavedPlaces } from "@/core/useSavedPlaces";
import { useUiLanguage } from "@/core/useUiLanguage";
import { EmptyState } from "@/design/components/EmptyState";
import { LinkButton } from "@/design/components/LinkButton";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { floatingPillSurfaceClassName } from "@/design/floatingBarSurface";
import { joinClassNames } from "@/design/joinClassNames";
import { HeaderActions } from "@/features/shared/HeaderActions";
import { TravelerHomeLink } from "@/features/shared/TravelerHomeLink";
import { TravelerFooter } from "@/features/traveler/TravelerFooter";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { likesMessages } from "@/i18n/likesMessages";
import { LikedPlaceCard } from "./LikedPlaceCard";

// 해제한 장소의 서버 반영 (카드는 바로 사라지므로 따로 전송)
function UnsavedPlaceSync({ placeName, category }: { placeName: string; category: Parameters<typeof useSavedPlaceSync>[1] }) {
  useSavedPlaceSync(placeName, category, false);
  return null;
}

/** 좋아요한 장소 화면 (/likes, Figma 236:1212): 머리줄 > 제목 > 카드 격자 | 빈 상태 */
export function LikesPage() {
  const [uiLanguage] = useUiLanguage();
  const messages = likesMessages[uiLanguage];
  const hasMounted = useHasMounted();
  const { savedKeys } = useSavedPlaces();
  const syncedNames = useStoredNameList(SYNCED_SAVED_PLACES_STORAGE_KEY);
  const details = parseSavedPlaceDetails(useStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY));
  // 저장 키 > 카드에 쓸 이름 (식별자 키는 표시 값의 이름, 예전 이름 키는 키 자체)
  const toPlaceName = (savedKey: string) => details[savedKey]?.placeName ?? savedKey;
  const savedPlaceNames = savedKeys.map(toPlaceName);
  useSavedPlaceOriginFill(savedKeys, details, hasMounted);
  useDocumentLanguage(uiLanguage);
  usePrepaintRelease();

  return (
    <div lang={uiLanguage} data-prepaint-hidden className="flex min-h-full flex-1 flex-col">
      <div className="sticky top-3 z-40 mx-auto mt-3 w-full max-w-result px-2 lg:top-8 lg:mt-8 lg:px-10">
        <header className={joinClassNames("flex h-18 items-center justify-between gap-4 px-4 sm:px-8", floatingPillSurfaceClassName)}>
          <TravelerHomeLink>
            <SeoulitLogo className="h-5 text-text lg:h-6" />
          </TravelerHomeLink>
          <HeaderActions />
        </header>
      </div>
      <main className="mx-auto w-full max-w-result flex-1 px-4 pt-10 pb-16 sm:px-8 lg:px-20 lg:pt-18.5">
        <h1 className="font-display text-[2.375rem] leading-none font-bold! tracking-heading text-text">{messages.title}</h1>
        {hasMounted && savedKeys.length === 0 && (
          <div className="mt-10">
            <EmptyState
              iconName="heart"
              title={messages.emptyTitle}
              description={messages.emptyDescription}
              action={<LinkButton href="/" variant="primary">{messages.findPlacesButton}</LinkButton>}
            />
          </div>
        )}
        {hasMounted && savedKeys.length > 0 && (
          <ul className="mt-8 grid grid-cols-[repeat(auto-fill,min(100%,28.75rem))] gap-4">
            {savedKeys.map((savedKey) => (
              <LikedPlaceCard key={savedKey} placeName={toPlaceName(savedKey)} detail={details[savedKey]} uiLanguage={uiLanguage} />
            ))}
          </ul>
        )}
        {syncedNames
          .filter((placeName) => !savedPlaceNames.includes(placeName))
          .map((placeName) => (
            <UnsavedPlaceSync
              key={placeName}
              placeName={placeName}
              category={Object.values(details).find((detail) => detail.placeName === placeName)?.category ?? details[placeName]?.category ?? "ATTRACTION"}
            />
          ))}
      </main>
      <TravelerFooter messages={getTravelerMessages(uiLanguage)} />
    </div>
  );
}
