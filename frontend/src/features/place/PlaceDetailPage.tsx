"use client";

import { useCallback, useEffect } from "react";
import { fetchNearbyDetail } from "@/api/seoulitApiClient";
import type { NearbyDetail } from "@/api/seoulitApiTypes";
import { HOME_PATH } from "@/core/routes";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { usePrepaintRelease } from "@/core/usePrepaintRelease";
import { useRemoteResource } from "@/core/useRemoteResource";
import { useUiLanguage } from "@/core/useUiLanguage";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { LinkButton } from "@/design/components/LinkButton";
import { Skeleton, SkeletonBlock } from "@/design/components/Skeleton";
import { FloatingPageHeader } from "@/features/shared/FloatingPageHeader";
import { toTravelerErrorText } from "@/features/traveler/toTravelerErrorText";
import { TravelerFooter } from "@/features/traveler/TravelerFooter";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { placePageMessages } from "@/i18n/placePageMessages";
import { PlaceDetailContent } from "./PlaceDetailContent";

// 서버가 "없는 장소·잘못된 주소"로 답하는 오류 코드
const MISSING_PLACE_ERROR_CODES = ["NOT_FOUND", "INVALID_INPUT"];

/** 주변 장소 페이지 (/place/{placeId}): 머리줄 > 본문 | 조회 중 자리 표시 | 없는 장소 | 조회 실패 | 바닥글 */
export function PlaceDetailPage({ placeId }: { placeId: string }) {
  const [uiLanguage] = useUiLanguage();
  const messages = getTravelerMessages(uiLanguage);
  const pageMessages = placePageMessages[uiLanguage];
  const fetchDetail = useCallback(() => fetchNearbyDetail(placeId, uiLanguage), [placeId, uiLanguage]);
  const { data: detail, error, reload } = useRemoteResource<NearbyDetail>(fetchDetail);
  useDocumentLanguage(uiLanguage);
  usePrepaintRelease();
  // 탭 제목: 화면 언어로 받은 장소 이름
  const placeTitle = detail?.place?.title;
  useEffect(() => {
    if (placeTitle) {
      document.title = `${placeTitle} | SEOULIT`;
    }
  }, [placeTitle]);

  const hasMissingPlace = detail !== null ? detail.place === null : error !== null && MISSING_PLACE_ERROR_CODES.includes(error.code);
  const hasFailed = detail === null && error !== null && !hasMissingPlace;

  return (
    <div lang={uiLanguage} data-prepaint-hidden className="flex min-h-full flex-1 flex-col">
      <FloatingPageHeader />
      <main className="mx-auto w-full max-w-result flex-1 px-4 pt-10 pb-16 sm:px-8 lg:px-20 lg:pt-18.5">
        {detail?.place && <PlaceDetailContent key={placeId} placeId={placeId} detail={{ ...detail, place: detail.place }} messages={messages} />}
        {detail === null && error === null && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,32.375rem)_1fr] lg:gap-x-4">
            <SkeletonBlock label={pageMessages.loadingLabel} lineCount={5} />
            <Skeleton className="aspect-[23/15] w-full rounded-field" />
          </div>
        )}
        {hasMissingPlace && (
          <EmptyState
            title={pageMessages.missingTitle}
            description={pageMessages.missingDescription}
            action={
              <LinkButton href={HOME_PATH} variant="primary">
                {messages.travelerScreenLinkLabel}
              </LinkButton>
            }
          />
        )}
        {hasFailed && (
          <ErrorState
            title={messages.errorTitle}
            message={toTravelerErrorText(error, messages)}
            retryLabel={messages.retryLabel}
            onRetryRequested={reload}
          />
        )}
      </main>
      <TravelerFooter messages={messages} />
    </div>
  );
}
