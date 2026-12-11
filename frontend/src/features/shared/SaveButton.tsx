"use client";

import { useEffect } from "react";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";
import type { SavedPlaceDetail } from "@/core/savedPlaceDetails";
import { useSavedPlaceSync } from "@/core/useSavedPlaceSync";
import { rememberSavedPlaceDetail, useSavedPlaces } from "@/core/useSavedPlaces";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";

interface SaveButtonProps {
  placeName: string;
  category: SavedPlaceCategory;
  label: string;
  // 좋아요 화면 카드에 쓸 표시 값
  details?: Omit<SavedPlaceDetail, "category">;
  className?: string;
}

/** 원형 저장 하트 56: 누르면 브라우저 저장 + 서버 반영 */
export function SaveButton({ placeName, category, label, details, className }: SaveButtonProps) {
  const { isSavedPlace, toggleSavedPlace } = useSavedPlaces();
  const isSaved = isSavedPlace(placeName);
  useSavedPlaceSync(placeName, category, isSaved);

  // 저장된 장소의 표시 값 보관 (값 없이 저장한 예전 항목도 카드가 다시 보이면 채움)
  const { label: chipLabel = null, labelLanguage = null, imageUrl = null, source = null } = details ?? {};
  useEffect(() => {
    if (isSaved) {
      rememberSavedPlaceDetail(placeName, { category, label: chipLabel, labelLanguage, imageUrl, source });
    }
  }, [isSaved, placeName, category, chipLabel, labelLanguage, imageUrl, source]);

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={`${label}: ${placeName}`}
      onClick={() => toggleSavedPlace(placeName)}
      className={joinClassNames(
        "z-10 flex size-14 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-brand transition-transform duration-(--seoulit-duration-base) hover:scale-110",
        className,
      )}
    >
      <Icon name="heart" isFilled={isSaved} className="size-6" />
    </button>
  );
}
