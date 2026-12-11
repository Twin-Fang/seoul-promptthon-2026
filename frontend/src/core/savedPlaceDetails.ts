import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";

/** 저장한 장소의 카드 표시 값 (이름별) */
export interface SavedPlaceDetail {
  category: SavedPlaceCategory;
  // 분류 칩 문구와 그 언어 (다른 언어 화면에서는 큰 분류 이름으로 대체)
  label: string | null;
  labelLanguage: UiLanguage | null;
  imageUrl: string | null;
  // 데이터 출처 식별자 (tourApi 등)
  source: string | null;
}

export type SavedPlaceDetails = Record<string, SavedPlaceDetail>;

const CATEGORIES: readonly SavedPlaceCategory[] = ["ATTRACTION", "RESTAURANT", "EVENT"];

const toText = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

/** 저장 글 > 이름별 표시 값 (깨졌거나 모르는 모양은 버림) */
export function parseSavedPlaceDetails(storedText: string): SavedPlaceDetails {
  let stored: unknown;
  try {
    stored = JSON.parse(storedText);
  } catch {
    return {};
  }
  if (stored === null || typeof stored !== "object" || Array.isArray(stored)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(stored)
      .filter(([, value]) => value !== null && typeof value === "object")
      .map(([placeName, value]) => [
        placeName,
        {
          category: CATEGORIES.find((category) => category === value.category) ?? "ATTRACTION",
          label: toText(value.label),
          labelLanguage: value.labelLanguage === "ko" || value.labelLanguage === "en" ? value.labelLanguage : null,
          imageUrl: toText(value.imageUrl),
          source: toText(value.source),
        },
      ]),
  );
}

/** 새 값 덮어쓰기, 비어 있는 값은 기존 값 유지 */
export function mergeSavedPlaceDetail(previous: SavedPlaceDetail | undefined, next: SavedPlaceDetail): SavedPlaceDetail {
  return {
    category: next.category,
    label: next.label ?? previous?.label ?? null,
    labelLanguage: next.label ? next.labelLanguage : (previous?.labelLanguage ?? null),
    imageUrl: next.imageUrl ?? previous?.imageUrl ?? null,
    source: next.source ?? previous?.source ?? null,
  };
}
