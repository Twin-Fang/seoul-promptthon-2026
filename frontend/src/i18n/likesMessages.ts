import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";

export interface LikesMessages {
  title: string;
  emptyTitle: string;
  emptyDescription: string;
  findPlacesButton: string;
  categoryNames: Record<SavedPlaceCategory, string>;
}

/** 좋아요 화면 문구 */
export const likesMessages: Record<UiLanguage, LikesMessages> = {
  en: {
    title: "Likes",
    emptyTitle: "No liked places yet",
    emptyDescription: "Tap the heart on a place to keep it here.",
    findPlacesButton: "Find places",
    categoryNames: { ATTRACTION: "Attraction", RESTAURANT: "Restaurant", EVENT: "Event" },
  },
  ko: {
    title: "좋아요",
    emptyTitle: "좋아요한 곳이 없어요",
    emptyDescription: "장소의 하트를 누르면 여기에 모여요.",
    findPlacesButton: "장소 찾기",
    categoryNames: { ATTRACTION: "관광지", RESTAURANT: "맛집", EVENT: "행사" },
  },
};
