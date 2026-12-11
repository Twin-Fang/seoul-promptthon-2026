import type { UiLanguage } from "@/api/seoulitApiTypes";

/** 장소 페이지(/place/{id}) 문구: 불러오는 중, 없는 장소 (그 밖의 문구는 결과 화면 문구를 재사용) */
export interface PlacePageMessages {
  loadingLabel: string;
  missingTitle: string;
  missingDescription: string;
}

export const placePageMessages: Record<UiLanguage, PlacePageMessages> = {
  en: {
    loadingLabel: "Loading place",
    missingTitle: "This place can't be shown",
    missingDescription: "The address may be wrong, or the place may no longer be listed.",
  },
  ko: {
    loadingLabel: "장소를 불러오는 중",
    missingTitle: "이 장소를 볼 수 없어요",
    missingDescription: "주소가 잘못됐거나 더 이상 등록되어 있지 않은 장소일 수 있어요.",
  },
  ja: {
    loadingLabel: "場所を読み込み中",
    missingTitle: "この場所は表示できません",
    missingDescription: "アドレスが正しくないか、すでに掲載されていない場所かもしれません。",
  },
  "zh-CN": {
    loadingLabel: "正在加载地点",
    missingTitle: "无法显示这个地点",
    missingDescription: "地址可能有误，或该地点已不再收录。",
  },
  "zh-TW": {
    loadingLabel: "正在載入地點",
    missingTitle: "無法顯示這個地點",
    missingDescription: "網址可能有誤，或該地點已不再收錄。",
  },
  es: {
    loadingLabel: "Cargando el lugar",
    missingTitle: "No se puede mostrar este lugar",
    missingDescription: "Puede que la dirección sea incorrecta o que el lugar ya no figure en la lista.",
  },
  fr: {
    loadingLabel: "Chargement du lieu",
    missingTitle: "Ce lieu ne peut pas être affiché",
    missingDescription: "L'adresse est peut-être incorrecte, ou le lieu n'est plus répertorié.",
  },
  de: {
    loadingLabel: "Ort wird geladen",
    missingTitle: "Dieser Ort kann nicht angezeigt werden",
    missingDescription: "Die Adresse ist möglicherweise falsch, oder der Ort ist nicht mehr aufgeführt.",
  },
  ru: {
    loadingLabel: "Загрузка места",
    missingTitle: "Не удается показать это место",
    missingDescription: "Возможно, адрес указан неверно или место больше не значится в списке.",
  },
};
