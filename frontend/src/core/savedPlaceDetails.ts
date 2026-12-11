import type { UiLanguage } from "@/api/seoulitApiTypes";
import { isUiLanguage } from "./uiLanguages.ts";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";

/** 저장한 장소의 카드 표시 값 (저장 키별, 키는 savedPlaceKeys 참고) */
export interface SavedPlaceDetail {
  // 서버·응답의 고정 식별자 (없으면 이름이 키)
  placeId: string | null;
  // 카드에 보일 원래 이름 (키가 식별자일 때 필요, 예전 항목은 없음)
  placeName: string | null;
  category: SavedPlaceCategory;
  // 분류 칩 문구와 그 언어 (다른 언어 화면에서는 큰 분류 이름으로 대체)
  label: string | null;
  labelLanguage: UiLanguage | null;
  imageUrl: string | null;
  // 데이터 출처 식별자 (tourApi 등)
  source: string | null;
  // 하트를 누른 분석 결과 (예전 항목은 null, 예전 항목 채우기로 나중에 채움)
  shareId: string | null;
  // 영상에서 나온 장소의 결과 내 번호 (주변 장소·예전 항목은 null)
  placeMentionId: number | null;
  // 영상에서 나온 장소(VIDEO) / 주변 장소(NEARBY), 예전 항목은 null
  placeOriginKind: SavedPlaceOriginKind | null;
}

export type SavedPlaceOriginKind = "VIDEO" | "NEARBY";

export type SavedPlaceDetails = Record<string, SavedPlaceDetail>;

const CATEGORIES: readonly SavedPlaceCategory[] = ["ATTRACTION", "RESTAURANT", "EVENT"];

const ORIGIN_KINDS: readonly SavedPlaceOriginKind[] = ["VIDEO", "NEARBY"];

const toText = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);

/** 사진 주소 > https 주소 (https 화면에서 http 사진은 차단됨, 그 외 형식은 null) */
export function toSecureImageUrl(imageUrl: unknown): string | null {
  const text = toText(imageUrl);
  if (text === null) {
    return null;
  }
  if (text.startsWith("http://")) {
    return `https://${text.slice("http://".length)}`;
  }
  return text.startsWith("https://") ? text : null;
}

/** 저장 글 > 저장 키별 표시 값 (깨졌거나 모르는 모양은 버림) */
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
      .map(([savedKey, value]) => [
        savedKey,
        {
          placeId: toText(value.placeId),
          placeName: toText(value.placeName),
          category: CATEGORIES.find((category) => category === value.category) ?? "ATTRACTION",
          label: toText(value.label),
          labelLanguage: isUiLanguage(value.labelLanguage) ? value.labelLanguage : null,
          imageUrl: toSecureImageUrl(value.imageUrl),
          source: toText(value.source),
          shareId: toText(value.shareId),
          placeMentionId: Number.isInteger(value.placeMentionId) ? value.placeMentionId : null,
          placeOriginKind: ORIGIN_KINDS.find((kind) => kind === value.placeOriginKind) ?? null,
        },
      ]),
  );
}

/** 새 값 덮어쓰기, 비어 있는 값은 기존 값 유지 */
export function mergeSavedPlaceDetail(previous: SavedPlaceDetail | undefined, next: SavedPlaceDetail): SavedPlaceDetail {
  return {
    placeId: next.placeId ?? previous?.placeId ?? null,
    placeName: next.placeName ?? previous?.placeName ?? null,
    category: next.category,
    label: next.label ?? previous?.label ?? null,
    labelLanguage: next.label ? next.labelLanguage : (previous?.labelLanguage ?? null),
    imageUrl: toSecureImageUrl(next.imageUrl) ?? previous?.imageUrl ?? null,
    source: next.source ?? previous?.source ?? null,
    shareId: next.shareId ?? previous?.shareId ?? null,
    placeMentionId: next.placeMentionId ?? previous?.placeMentionId ?? null,
    placeOriginKind: next.placeOriginKind ?? previous?.placeOriginKind ?? null,
  };
}
