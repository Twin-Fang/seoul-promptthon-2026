"use client";

import { useContext, useEffect } from "react";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";
import { SavedPlaceOriginContext } from "@/core/savedPlaceOrigin";
import type { SavedPlaceDetail } from "@/core/savedPlaceDetails";
import { useSavedPlaceSync } from "@/core/useSavedPlaceSync";
import { toSavedPlaceKey } from "@/core/savedPlaceKeys";
import { migrateLegacySavedPlaceStorage, rememberSavedPlaceDetail, useSavedPlaces } from "@/core/useSavedPlaces";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";

interface SaveButtonProps {
  placeName: string;
  // 응답의 고정 식별자 (없으면 이름이 저장 키)
  placeId?: string | null;
  category: SavedPlaceCategory;
  label: string;
  // 좋아요 화면 카드에 쓸 표시 값
  // 분석 결과 번호는 결과 화면(SavedPlaceOriginContext)에서 얻음
  details?: Omit<SavedPlaceDetail, "category" | "placeId" | "placeName" | "shareId">;
  className?: string;
}

/** 원형 저장 하트 56: 누르면 브라우저 저장 + 서버 반영 */
export function SaveButton({ placeName, placeId = null, category, label, details, className }: SaveButtonProps) {
  const { isSavedPlace, toggleSavedPlace } = useSavedPlaces();
  const savedKey = toSavedPlaceKey(placeId, placeName);
  const isSaved = isSavedPlace(savedKey);
  useSavedPlaceSync(placeName, category, isSaved);

  // 저장된 장소의 표시 값 보관 (값 없이 저장한 예전 항목도 카드가 다시 보이면 채움)
  const { label: chipLabel = null, labelLanguage = null, imageUrl = null, source = null, placeMentionId = null, placeOriginKind = null } = details ?? {};
  // 영상에서 나온 장소만 분석 결과와 연결 (주변 장소의 사진은 영상 장면이 아님)
  const { shareId: originShareId } = useContext(SavedPlaceOriginContext);
  const shareId = placeOriginKind === "VIDEO" ? originShareId : null;
  useEffect(() => {
    // 예전 이름 키로 저장된 항목은 식별자 키로 이전
    migrateLegacySavedPlaceStorage(placeName, savedKey);
  }, [placeName, savedKey]);
  useEffect(() => {
    if (isSaved) {
      rememberSavedPlaceDetail(savedKey, { placeId, placeName, category, label: chipLabel, labelLanguage, imageUrl, source, shareId, placeMentionId, placeOriginKind });
    }
  }, [isSaved, savedKey, placeId, placeName, category, chipLabel, labelLanguage, imageUrl, source, shareId, placeMentionId, placeOriginKind]);

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={`${label}: ${placeName}`}
      onClick={() => toggleSavedPlace(savedKey)}
      className={joinClassNames(
        "z-10 flex size-14 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-brand transition-transform duration-(--seoulit-duration-base) hover:scale-110",
        className,
      )}
    >
      <Icon name="heart" isFilled={isSaved} className="size-6" />
    </button>
  );
}
