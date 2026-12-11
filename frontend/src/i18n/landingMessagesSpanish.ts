import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 스페인어 */
export const landingMessagesSpanish: LandingMessages = {
  heroTitleLines: ["¿Ese lugar de Seúl del short?", "Te ayudamos a encontrarlo"],
  heroLead:
    "Pega un enlace o describe un lugar. SEOULIT busca sitios parecidos de Seúl en shorts y datos oficiales.",
  heroSlideLabel: "Foto de fondo",

  searchLabel: "Enlace de un short o descripción del lugar",
  searchPlaceholder: "Pega un enlace youtube.com/shorts/ o describe un lugar",
  searchButton: "Analizar",
  unsupportedLinkError: "Solo se pueden leer enlaces de YouTube. También puedes describir el lugar con palabras.",

  inspirationTitle: "¿Necesitas inspiración?",
  inspirations: [
    { label: "A Day in Jongno, 0:58", query: null },
    { label: "Mercado Gwangjang", query: "Mercado Gwangjang" },
    { label: "Cafetería hanok cerca de Anguk", query: "Cafetería hanok cerca de la estación Anguk" },
  ],

  methodsTitle: { beforeLogo: "Encuentra lugares al instante con", afterLogo: "" },
  linkMethod: {
    badge: "Con un enlace de short",
    description: "Adjunta el enlace de un short\ny encontramos los lugares que salen",
    copyChip: "Copiar",
  },
  keywordMethod: {
    badge: "Con un nombre o descripción",
    description: "Escribe algo como Mercado Gwangjang\no una cafetería en Seongsu y te mostramos lugares parecidos",
    suggestions: [
      { label: "Cafetería hanok en Anguk", tone: "teal" },
      { label: "Comida cerca de Gyeongbokgung", tone: "orange" },
      { label: "Pop-up", tone: "purple" },
      { label: "Mercado navideño", tone: "pink" },
      { label: "Catedral de Myeongdong", tone: "teal" },
      { label: "Cafetería en Seongsu", tone: "orange" },
      { label: "Vistas nocturnas", tone: "purple" },
      { label: "K-pop", tone: "pink" },
      { label: "Bar en Itaewon", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `Verificado con ${sourceCount} fuentes de datos públicos`,
  publicDataLead: "Comprueba con datos oficiales si el lugar existe y si ahora es buen momento para ir",
  publicDataItems: {
    seoulTransit: { name: "Datos de transporte de Seúl", description: "Metro, autobuses, bicis públicas y aparcamientos" },
    tourApi: { name: "TourAPI de la KTO", description: "Información en varios idiomas, atracciones cercanas" },
    cityData: { name: "Datos urbanos de Seúl en tiempo real", description: "Aglomeraciones, clima y calidad del aire" },
    culturalEvents: { name: "Eventos culturales de Seúl", description: "Festivales y espectáculos cercanos" },
    publicReservation: { name: "Reservas de Seúl", description: "Programas de experiencias" },
    visitSeoul: { name: "Visit Seoul", description: "Atracciones oficiales de Seúl y detalles de lugares" },
    publicToilets: { name: "Baños públicos de Seúl", description: "Ubicación de baños públicos cercanos" },
    restaurantLicense: { name: "Licencias de restaurantes", description: "Abierto o cerrado" },
  },

  footerQrCaption: "Abre esta página en tu móvil",
  footerQrLabel: "Código QR de este sitio",
};
