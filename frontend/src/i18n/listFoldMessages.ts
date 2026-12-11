import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 목록 펼치기·접기 버튼 이름 (보조 기술용) */
export const listFoldMessages: Record<UiLanguage, { expandLabel: string; collapseLabel: string }> = {
  en: { expandLabel: "Show more", collapseLabel: "Show less" },
  ko: { expandLabel: "더 보기", collapseLabel: "접기" },
  ja: { expandLabel: "もっと見る", collapseLabel: "閉じる" },
  "zh-CN": { expandLabel: "查看更多", collapseLabel: "收起" },
  "zh-TW": { expandLabel: "查看更多", collapseLabel: "收合" },
  es: { expandLabel: "Ver más", collapseLabel: "Ver menos" },
  fr: { expandLabel: "Voir plus", collapseLabel: "Voir moins" },
  de: { expandLabel: "Mehr anzeigen", collapseLabel: "Weniger anzeigen" },
  ru: { expandLabel: "Показать ещё", collapseLabel: "Свернуть" },
};
