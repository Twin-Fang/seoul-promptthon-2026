import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 러시아어 */
export const landingMessagesRussian: LandingMessages = {
  heroTitleLines: ["Это место в Сеуле из шортса?", "Мы поможем его найти"],
  heroLead:
    "Вставьте ссылку или опишите место. SEOULIT найдёт похожие места в Сеуле по шортсам и официальным данным.",
  heroSlideLabel: "Фоновое фото",

  searchLabel: "Ссылка на шортс или описание места",
  searchPlaceholder: "Вставьте ссылку youtube.com/shorts/ или опишите место",
  searchButton: "Анализ",
  unsupportedLinkError: "Читаются только ссылки YouTube. Или опишите место словами.",

  inspirationTitle: "Нужно вдохновение?",

  methodsTitle: { beforeLogo: "Быстро находите места с", afterLogo: "" },
  linkMethod: {
    badge: "По ссылке на шортс",
    description: "Прикрепите ссылку на шортс,\nи мы найдём места из видео",
    copyChip: "Копировать",
  },
  keywordMethod: {
    badge: "По названию или описанию",
    description: "Введите, например, рынок Кванджан\nили кафе в Сонсу, и получите похожие места",
    suggestions: [
      { label: "Деревня ханоков Букчон", tone: "teal" },
      { label: "Еда у Кёнбоккуна", tone: "orange" },
      { label: "Рынок Кванджан", tone: "purple" },
      { label: "Библиотека Старфилд", tone: "pink" },
      { label: "Собор Мёндон", tone: "teal" },
      { label: "Сеульский лес", tone: "orange" },
      { label: "Сеульская башня N", tone: "purple" },
      { label: "Дондэмун Дизайн Плаза", tone: "pink" },
      { label: "Дворец Чхандоккун", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `Сверяем с ${sourceCount} источниками открытых данных`,
  publicDataLead: "Официальные данные покажут, существует ли место и подходящее ли сейчас время для поездки",
  publicDataItems: {
    seoulTransit: { name: "Транспортные данные Сеула", description: "Метро, автобусы, прокатные велосипеды и парковки" },
    tourApi: { name: "KTO TourAPI", description: "Информация на разных языках, ближайшие достопримечательности" },
    cityData: { name: "Городские данные Сеула в реальном времени", description: "Загруженность, погода и качество воздуха" },
    culturalEvents: { name: "Культурные события Сеула", description: "Фестивали и выступления поблизости" },
    publicReservation: { name: "Бронирование в Сеуле", description: "Практические программы" },
    visitSeoul: { name: "Visit Seoul", description: "Официальные достопримечательности Сеула и сведения о местах" },
    publicToilets: { name: "Общественные туалеты Сеула", description: "Расположение ближайших общественных туалетов" },
    restaurantLicense: { name: "Лицензии ресторанов", description: "Открыто или закрыто" },
  },

  footerQrCaption: "Откройте эту страницу на телефоне",
  footerQrLabel: "QR-код этого сайта",
};
