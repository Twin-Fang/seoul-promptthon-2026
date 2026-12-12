import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";
import { toIntlLocale } from "../core/uiLanguages.ts";

export interface LikesMessages {
  title: string;
  emptyTitle: string;
  emptyDescription: string;
  findPlacesButton: string;
  categoryNames: Record<SavedPlaceCategory, string>;
  // 카드의 관련 쇼츠 수 (1 이상일 때만 표시)
  formatRelatedShortsCount: (shortCount: number) => string;
}

/** 좋아요 화면 문구 */
export const likesMessages: Record<UiLanguage, LikesMessages> = {
  en: {
    title: "Likes",
    emptyTitle: "No liked places yet",
    emptyDescription: "Tap the heart on a place to keep it here.",
    findPlacesButton: "Find places",
    categoryNames: { ATTRACTION: "Attraction", RESTAURANT: "Restaurant", EVENT: "Event" },
    formatRelatedShortsCount: (shortCount) => `${shortCount.toLocaleString(toIntlLocale("en"))} related Shorts`,
  },
  ko: {
    title: "좋아요",
    emptyTitle: "좋아요한 장소가 없어요",
    emptyDescription: "장소의 하트를 누르면 여기에 모여요.",
    findPlacesButton: "장소 찾기",
    categoryNames: { ATTRACTION: "관광지", RESTAURANT: "맛집", EVENT: "행사" },
    formatRelatedShortsCount: (shortCount) => `관련 쇼츠 ${shortCount.toLocaleString(toIntlLocale("ko"))}개`,
  },
  ja: {
    title: "お気に入り",
    emptyTitle: "お気に入りの場所はまだありません",
    emptyDescription: "場所のハートをタップすると、ここに集まります。",
    findPlacesButton: "場所を探す",
    categoryNames: { ATTRACTION: "観光地", RESTAURANT: "グルメ", EVENT: "イベント" },
    formatRelatedShortsCount: (shortCount) => `関連ショート ${shortCount.toLocaleString(toIntlLocale("ja"))}件`,
  },
  "zh-CN": {
    title: "喜欢",
    emptyTitle: "还没有喜欢的地点",
    emptyDescription: "点按地点上的爱心，就会收藏到这里。",
    findPlacesButton: "查找地点",
    categoryNames: { ATTRACTION: "景点", RESTAURANT: "美食", EVENT: "活动" },
    formatRelatedShortsCount: (shortCount) => `相关 Shorts ${shortCount.toLocaleString(toIntlLocale("zh-CN"))} 个`,
  },
  "zh-TW": {
    title: "喜歡",
    emptyTitle: "還沒有喜歡的地點",
    emptyDescription: "點一下地點上的愛心，就會收藏到這裡。",
    findPlacesButton: "尋找地點",
    categoryNames: { ATTRACTION: "景點", RESTAURANT: "美食", EVENT: "活動" },
    formatRelatedShortsCount: (shortCount) => `相關 Shorts ${shortCount.toLocaleString(toIntlLocale("zh-TW"))} 則`,
  },
  es: {
    title: "Favoritos",
    emptyTitle: "Aún no tienes lugares favoritos",
    emptyDescription: "Toca el corazón de un lugar para guardarlo aquí.",
    findPlacesButton: "Buscar lugares",
    categoryNames: { ATTRACTION: "Atracción", RESTAURANT: "Restaurante", EVENT: "Evento" },
    formatRelatedShortsCount: (shortCount) => `${shortCount.toLocaleString(toIntlLocale("es"))} Shorts relacionados`,
  },
  fr: {
    title: "Coups de cœur",
    emptyTitle: "Aucun lieu aimé pour l'instant",
    emptyDescription: "Touchez le cœur d'un lieu pour le retrouver ici.",
    findPlacesButton: "Trouver des lieux",
    categoryNames: { ATTRACTION: "Attraction", RESTAURANT: "Restaurant", EVENT: "Événement" },
    formatRelatedShortsCount: (shortCount) => `${shortCount.toLocaleString(toIntlLocale("fr"))} Shorts associés`,
  },
  de: {
    title: "Gefällt mir",
    emptyTitle: "Noch keine gemerkten Orte",
    emptyDescription: "Tippe bei einem Ort auf das Herz, um ihn hier zu speichern.",
    findPlacesButton: "Orte finden",
    categoryNames: { ATTRACTION: "Attraktion", RESTAURANT: "Restaurant", EVENT: "Veranstaltung" },
    formatRelatedShortsCount: (shortCount) => `${shortCount.toLocaleString(toIntlLocale("de"))} passende Shorts`,
  },
  ru: {
    title: "Избранное",
    emptyTitle: "Пока нет избранных мест",
    emptyDescription: "Нажмите на сердечко у места, и оно появится здесь.",
    findPlacesButton: "Найти места",
    categoryNames: { ATTRACTION: "Достопримечательность", RESTAURANT: "Ресторан", EVENT: "Событие" },
    formatRelatedShortsCount: (shortCount) => `Связанные Shorts: ${shortCount.toLocaleString(toIntlLocale("ru"))}`,
  },
};
