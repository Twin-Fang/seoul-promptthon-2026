import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 독일어 */
export const landingMessagesGerman: LandingMessages = {
  heroTitleLines: ["Dieser Ort in Seoul aus dem Short?", "Wir finden ihn für dich"],
  heroLead:
    "Füge einen Link ein oder beschreibe einen Ort. SEOULIT sucht ähnliche Orte in Seoul in Shorts und offiziellen Daten.",
  heroSlideLabel: "Hintergrundfoto",

  searchLabel: "Short-Link oder Ortsbeschreibung",
  searchPlaceholder: "youtube.com/shorts/-Link einfügen oder einen Ort beschreiben",
  searchButton: "Analysieren",
  unsupportedLinkError: "Nur YouTube-Links können gelesen werden. Oder beschreibe den Ort mit Worten.",

  inspirationTitle: "Brauchst du Inspiration?",

  methodsTitle: { beforeLogo: "Finde Orte schnell mit", afterLogo: "" },
  linkMethod: {
    badge: "Mit einem Short-Link",
    description: "Hänge einen Short-Link an\nund wir finden die Orte darin",
    copyChip: "Kopieren",
  },
  keywordMethod: {
    badge: "Mit Name oder Beschreibung",
    description: "Gib etwa Gwangjang-Markt\noder ein Café in Seongsu ein und erhalte ähnliche Orte",
    suggestions: [
      { label: "Bukchon Hanok-Dorf", tone: "teal" },
      { label: "Essen nahe Gyeongbokgung", tone: "orange" },
      { label: "Gwangjang-Markt", tone: "purple" },
      { label: "Starfield-Bibliothek", tone: "pink" },
      { label: "Myeongdong-Kathedrale", tone: "teal" },
      { label: "Seoul Forest", tone: "orange" },
      { label: "N Seoul Tower", tone: "purple" },
      { label: "Dongdaemun Design Plaza", tone: "pink" },
      { label: "Changdeokgung-Palast", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `Abgeglichen mit ${sourceCount} öffentlichen Datenquellen`,
  publicDataLead: "Prüfe mit offiziellen Daten, ob es den Ort gibt und ob jetzt ein guter Zeitpunkt ist",
  publicDataItems: {
    seoulTransit: { name: "Verkehrsdaten Seoul", description: "U-Bahn, Busse, Leihfahrräder und Parkplätze" },
    tourApi: { name: "KTO TourAPI", description: "Mehrsprachige Infos, Sehenswürdigkeiten in der Nähe" },
    cityData: { name: "Seoul Echtzeit-Stadtdaten", description: "Andrang, Wetter und Luftqualität" },
    culturalEvents: { name: "Kulturveranstaltungen Seoul", description: "Festivals und Aufführungen in der Nähe" },
    publicReservation: { name: "Reservierungen Seoul", description: "Mitmachprogramme" },
    visitSeoul: { name: "Visit Seoul", description: "Offizielle Sehenswürdigkeiten in Seoul und Ortsdetails" },
    publicToilets: { name: "Öffentliche Toiletten Seoul", description: "Standorte öffentlicher Toiletten in der Nähe" },
    restaurantLicense: { name: "Gaststättenlizenzen", description: "Geöffnet oder geschlossen" },
  },

  footerQrCaption: "Diese Seite auf dem Handy öffnen",
  footerQrLabel: "QR-Code dieser Website",
};
