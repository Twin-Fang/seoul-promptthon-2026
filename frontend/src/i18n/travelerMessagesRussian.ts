import { judgeStepMessagesRussian } from "./judgeStepMessagesRussian";
import { toCategoryName } from "@/core/categoryLabels";
import { toLanguageName } from "@/core/languageLabels";
import { landingMessagesRussian } from "./landingMessagesRussian";
import { stepDetailMessagesRussian } from "./stepDetailMessagesRussian";
import type { TravelerMessages } from "./TravelerMessages";
import { videoTimelineMessagesRussian } from "./videoTimelineMessagesRussian";
import { waitingMessagesRussian } from "./waitingMessagesRussian";

// 러시아어 복수형: 1(one) / 2~4(few) / 그 외(many), 11~14 는 many
function pickRussianPlural(count: number, one: string, few: string, many: string): string {
  const lastTwoDigits = count % 100;
  const lastDigit = count % 10;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return many;
  if (lastDigit === 1) return one;
  return lastDigit >= 2 && lastDigit <= 4 ? few : many;
}

const formatRussianPlaceFound = (placeCount: number) =>
  `Найдено: ${placeCount} ${pickRussianPlural(placeCount, "место", "места", "мест")}`;

/** 여행자 화면 문구: 러시아어 */
export const travelerMessagesRussian: TravelerMessages = {
  uiLanguage: "ru",
  landing: landingMessagesRussian,
  videoTimeline: videoTimelineMessagesRussian,
  waiting: waitingMessagesRussian,
  travelerScreenLinkLabel: "Найти места",
  themeToggleLabel: "Переключить светлую / тёмную тему",

  urlInputLabel: "Ссылка на YouTube",
  urlInputPlaceholder: "https://www.youtube.com/shorts/...",
  captionLabel: "Reels из Instagram? Вставьте подпись",
  captionPlaceholder:
    "Reels из Instagram? Вставьте сюда подпись или описание. Текст читается один раз и не сохраняется.",
  eitherInputHint: "Достаточно ссылки или подписи.",
  compactInputPlaceholder: "Введите ссылку на Shorts или описание места",
  compactAnalyzeButton: "Анализировать",
  findButton: "Найти места",
  emptyInputMessage: "Сначала вставьте ссылку на YouTube или подпись.",
  invalidLinkMessage:
    "Это не похоже на ссылку на YouTube. Проверьте ссылку или очистите поле и вставьте подпись.",
  examplesLabel: "Например:",
  exampleNormalLabel: "Подпись к поездке в Сеул на один день",
  exampleInjectionLabel: "Подпись со скрытой инструкцией",
  exampleLinkLabel: "Ссылка на YouTube Shorts",
  captionToggleLabel: "Добавить или изменить подпись",

  formatStepResultCount: (resultCount) =>
    `${resultCount} ${pickRussianPlural(resultCount, "результат", "результата", "результатов")}`,
  formatStepTokens: (inputTokenText, outputTokenText) =>
    `${inputTokenText} токенов на входе / ${outputTokenText} на выходе`,
  stepFailedText: "ошибка",
  stepSkippedText: "пропущено",
  stepDetail: stepDetailMessagesRussian,
  pipelineStepLabelByStepId: {
    S1: "Собираем содержание видео",
    S2: "ИИ ищет места в Сеуле",
    S3: "Проверяем официальную информацию Visit Seoul",
    S4: "Убеждаемся, что места совпадают",
    S5: "Получаем подробности из MCP туристических данных Сеула",
    S6: "Проверяем открытые данные Сеула",
  },

  newSearchButton: "Новый поиск",
  placesSectionTitle: "Места из этого видео",
  savedResultBadge: "Сохранённый результат",
  restoredFromSessionNotice:
    "Показан ваш последний результат из этой вкладки браузера.",
  formatPlaceCount: formatRussianPlaceFound,
  formatElapsed: (elapsedText) => `Готово за ${elapsedText}`,
  pastedCaptionTitle: "Вставленная подпись",
  untitledVideoTitle: "Видео без названия",
  metadataHint:
    "Удалось прочитать только название видео. Вставьте также подпись или описание — результат будет точнее.",
  noPlaceTitle: "Места в Сеуле не найдены",
  noPlaceDescription:
    "В этом тексте нет названий мест в Сеуле. Попробуйте вставить подпись или описание целиком.",

  resultLanguageNotice:
    "Эти результаты найдены на корейском, поэтому названия мест и адреса остаются на корейском.",
  searchAgainInThisLanguageButton: "Искать снова на русском",

  suspiciousInstructionBadge: "Инструкция проигнорирована",
  suspiciousInstructionBody:
    "В тексте этого видео найден фрагмент, похожий на инструкцию, и он был проигнорирован. У модели, читающей текст видео, нет доступа к инструментам.",

  suspiciousInstructionSignalModel: "(заметил ИИ)",
  suspiciousInstructionSignalPattern: "(выявила проверка по ключевым словам)",
  suspiciousInstructionSignalBoth: "(заметили и ИИ, и проверка по ключевым словам)",
  insightThemesLabel: "Темы",
  insightHashtagsLabel: "Хештеги",
  insightFoodsLabel: "Упомянутая еда",
  insightTipsLabel: "Советы из видео",
  formatFoodAtPlace: (foodName, placeName) => `${foodName} — ${placeName}`,

  formatResultSummary: (
    placeCount,
    elapsedText,
    verifiedPlaceCount,
    missingPlaceCount,
  ) =>
    [
      `${formatRussianPlaceFound(placeCount)} за ${elapsedText}`,
      `подтверждено по официальным данным: ${verifiedPlaceCount}`,
      ...(missingPlaceCount > 0
        ? [`пока нет в официальных данных: ${missingPlaceCount}`]
        : []),
    ].join(" · "),
  stampVerifiedText: "✓ Офиц. данные",
  stampMissingText: "нет в данных",
  stampSampleText: "пример",
  stampFallbackTopLabel: "Сеул",

  verifiedBadge: "Официальные туристические данные",
  unverifiedBadge: "Не подтверждено",
  unverifiedBody: "Официальной информации об этом месте найти не удалось.",
  locatedStampText: "✓ Место найдено",
  locatedBadgeText: {
    publicData: "Данные о лицензиях ресторанов и кафе",
    mapData: "Найдено на Kakao Map",
  },
  locatedBody:
    "Нет в туристических данных, но местоположение подтверждено. Эти сведения не сохраняются, поэтому в общих результатах их не видно.",
  phoneLabel: "Телефон",
  nearbyButton: "Показать рядом",
  nearbyLoadingText: "Осматриваемся вокруг",
  nearbyErrorText: "Не удалось загрузить информацию об окрестностях.",
  nearbyEmptyText: "Поблизости ничего не найдено.",
  nearbyFacilitiesTitle: "Транспорт и удобства",
  nearbyRestaurantsTitle: "Рестораны рядом",
  nearbyEventsTitle: "События и программы рядом",
  nearbyFacilityTypeText: {
    subway: "Метро",
    bus: "Автобус",
    bike: "Городской велопрокат",
    toilet: "Туалет",
    touristInformation: "Туристический центр",
  },
  formatWalkMinutes: (minutes) => `${minutes} мин пешком`,
  foundationInfoTitle: "Официальная информация Сеульской туристической организации",
  officialPageLabel: "Visit Seoul",
  officialPageLinkText: "Открыть официальную страницу",
  foundationInfoLoadingText: "Ищем официальную информацию",
  closedDaysLabel: "Выходные дни",
  usageFeeLabel: "Стоимость",
  homepageLabel: "Сайт",
  addressLabel: "Адрес",
  operatingHoursLabel: "Часы работы",
  subwayLabel: "Метро",
  notProvidedText: "В официальных данных не указано",
  evidenceLabel: "Источник",
  evidenceSourceText: {
    TEXT: "из текста видео",
    THUMBNAIL: "из текста на превью",
  },
  openInMapsLabel: "Открыть на карте",
  matchDecisionTitle: "Как решал ИИ",
  retrievalModeText: {
    HYBRID: "Поиск по смыслу + по ключевым словам",
    KEYWORD_ONLY: "Только поиск по ключевым словам",
  },
  candidateSourceText: {
    VECTOR: "Смысл",
    KEYWORD: "Ключевые слова",
    BOTH: "Смысл + ключевые слова",
  },
  candidateChosenBadge: "Выбрано",
  judgeSteps: judgeStepMessagesRussian,
  similarityLabel: "Сходство",
  noSimilarityText: "совпадение по ключевым словам",
  noCandidateChosenText:
    "Ни один из этих кандидатов не признан тем же местом.",

  modelOutputButton: "Показать JSON, который вернула модель",
  modelOutputTitle: "Что вернула модель",
  modelOutputDescription:
    "Проверенный структурированный вывод двух шагов ИИ. Всё остальное на этой странице — официальные данные, полученные кодом.",
  extractionOutputLabel: "Шаг 2 · Извлечение мест",
  matchJudgementOutputLabel: "Шаг 4 · Оценка совпадения",
  copyLabel: "Копировать",
  copiedLabel: "Скопировано",
  closeLabel: "Закрыть",
  shareButton: "Поделиться",
  shareQrButton: "QR-код",
  shareModalTitle: "Поделиться результатом",
  shareModalDescription:
    "Все, у кого есть ссылка, увидят эти карточки мест. Вставленные подписи не сохраняются.",
  copyLinkLabel: "Копировать ссылку",
  linkCopiedLabel: "Ссылка скопирована",
  qrCodeLabel: "QR-код этого результата",
  formatShareTitle: (placeNames) =>
    placeNames.length === 0
      ? "Места Сеула из короткого видео"
      : `${placeNames.slice(0, 3).join(", ")} · Места Сеула из короткого видео`,
  formatSharedResultNotice: (savedAtText) =>
    savedAtText === null
      ? "Общий результат"
      : `Общий результат · сохранён ${savedAtText} KST`,
  tryYourOwnVideoButton: "Попробовать со своим видео",
  sharedResultLoadingText: "Загружаем общий результат",
  sharedResultMissingTitle: "Этот общий результат недоступен",
  sharedResultMissingDescription:
    "Возможно, в ссылке опечатка или срок действия результата истёк.",
  confidenceLabel: "Уверенность",
  confidenceLevelText: { high: "высокая", mid: "средняя", low: "низкая" },
  toCategoryName: (categoryCode) => toCategoryName(categoryCode, "ru"),
  toLanguageName: (languageCode) => toLanguageName(languageCode, "ru"),
  availableLanguagesLabel: "Официальная страница доступна на языках",
  missingLanguagesLabel: "Пока недоступно на языках",
  formatSourceFetchedAt: (dateTimeText) =>
    `Официальные данные на ${dateTimeText} KST`,
  realtimeNowLabel: "Прямо сейчас",
  formatNearArea: (areaName, distanceText) =>
    `Измерено в районе ${areaName}, в ${distanceText} отсюда`,
  formatMeasuredAt: (clockTimeText) => `на ${clockTimeText} KST`,
  forecastLabel: "Ближайшие часы",
  noLiveDataTitle: "Нет данных о загруженности в реальном времени",
  realtimeUnavailableReasonText: {
    NOT_MATCHED: "Данные в реальном времени доступны только для подтверждённых мест.",
    OUT_OF_COVERAGE:
      "В радиусе 1 км от этого места нет зоны мониторинга Сеула в реальном времени.",
    KEY_NOT_CONFIGURED: "Данные о загруженности в реальном времени ещё не подключены.",
    FETCH_FAILED: "Сервис городских данных Сеула в реальном времени не ответил.",
  },
  congestionLevelText: {
    여유: "Свободно",
    보통: "Умеренно",
    "약간 붐빔": "Довольно людно",
    붐빔: "Многолюдно",
  },
  pipelineTitle: "Ход обработки в реальном времени",
  pipelineDescription:
    "Измерено на сервере для этого запроса. ИИ только читает текст; каждый поиск и каждый вызов API выполняет код.",
  formatTotalElapsed: (elapsedText) => `Всего ${elapsedText}`,
  routeSectionTitle: "Маршрут",
  openRouteInGoogleMapsLabel: "Открыть маршрут в Google Картах",
  mapUnavailableText:
    "Не удалось загрузить карту. Остановки ниже по-прежнему идут по порядку.",
  routeDescription:
    "Подтверждённые места упорядочены по принципу ближайшей следующей остановки; для каждой остановки по порядку предложено время визита с интервалом не меньше часа, выбранное из более спокойных ближайших часов.",
  routeDescriptionWithoutLiveData:
    "Подтверждённые места упорядочены по принципу ближайшей следующей остановки. Для рекомендаций по времени визита нужны данные о загруженности в реальном времени, они пока не подключены.",
  routeDescriptionWithoutForecast:
    "Подтверждённые места упорядочены по принципу ближайшей следующей остановки. Для этих мест нет прогноза загруженности, поэтому время визита не предлагается.",
  makeRouteButton: "Построить маршрут",
  routeNeedsTwoPlaces: "Для маршрута нужно минимум 2 подтверждённых места.",
  formatRouteTotalDistance: (distanceText) => `Всего ${distanceText}`,
  routeStartLabel: "Старт",
  formatDistanceFromPrevious: (distanceText) =>
    `${distanceText} от предыдущей остановки`,
  formatSuggestedVisitTime: (clockTimeText) =>
    `Рекомендуемое время визита: ${clockTimeText} KST`,
  formatNextDaySuggestedVisitTime: (clockTimeText) =>
    `Рекомендуемое время визита: на следующий день, ${clockTimeText} KST`,
  noVisitTimeSuggestionText: "Время визита не предложено",
  visitTimeNoteTextByCode: {
    CROWD_FORECAST_ONLY:
      "Основано только на прогнозе загруженности. Проверьте часы работы каждого места.",
    SAMPLE_CROWD_FORECAST_ONLY:
      "Основано только на примерных значениях загруженности, а не на измерениях в реальном времени. Проверьте часы работы каждого места.",
  },
  mapLabel: "Карта мест",
  notFoundTitle: "Такой страницы нет",
  notFoundDescription:
    "Возможно, в адресе опечатка или страница была перемещена.",
  notFoundHomeButton: "Вернуться к поиску мест",

  errorTitle: "Не удалось выполнить этот запрос",
  retryLabel: "Повторить",
  errorTextByCode: {
    INVALID_INPUT:
      "Не удалось использовать этот ввод. Проверьте ссылку или вставьте подпись.",
    ANALYSIS_LIMIT_REACHED: "Достигнут лимит анализа новых видео. Повторите попытку позже.",
    RATE_LIMITED: "Слишком много запросов. Повторите через минуту.",
    LLM_NOT_CONFIGURED:
      "Движок анализа сейчас недоступен. Повторите попытку позже.",
    LLM_FAILED: "Модель анализа не смогла ответить. Повторите попытку.",
    NOT_FOUND: "Этого анализа больше нет. Запустите его заново.",
    INTERNAL_ERROR: "На сервере произошла непредвиденная ошибка.",
    NETWORK_ERROR: "Не удалось связаться с сервером. Проверьте подключение.",
    UNEXPECTED_RESPONSE:
      "Сервис ответил не так, как ожидалось. Повторите попытку через минуту.",
  },
  unknownErrorText: "Произошла непредвиденная ошибка.",

  footerText:
    "Официальные данные о местах: Сеульская туристическая организация (данные Visit Seoul и её MCP), Корейская туристическая организация и открытые данные Сеула. Загруженность в реальном времени: Seoul Real-Time City Data.",
  footerTagline: "Превращаем Сеул из видео в реальные места.",
  footerServiceHeading: "Сервис",
  footerHomeLabel: "Главная",
  footerPrivacyLabel: "Политика конфиденциальности",
  footerSourcesHeading: "Источники данных",
  footerSourceVisitSeoul: "Visit Seoul",
  footerSourceKoreaTourism: "Корейская туристическая организация",
  footerSourceSeoulOpenData: "Портал открытых данных Сеула",
};
