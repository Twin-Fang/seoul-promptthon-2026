import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";

export const savedPlaceCategoryNames: Record<SavedPlaceCategory, string> = {
  ATTRACTION: "가볼 만한 곳",
  RESTAURANT: "맛집·카페",
  EVENT: "행사·문화",
};
