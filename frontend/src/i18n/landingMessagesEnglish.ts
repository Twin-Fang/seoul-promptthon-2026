import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 영어 */
export const landingMessagesEnglish: LandingMessages = {
  heroTitleLines: ["That Seoul spot in the short?", "We'll find it for you"],
  heroLead:
    "Paste a link or describe a place. SEOULIT looks for matching Seoul spots in shorts and official data.",
  heroSlideLabel: "Background photo",

  searchLabel: "Shorts link or place description",
  searchPlaceholder: "Paste a youtube.com/shorts/ link or describe a place",
  searchButton: "Analyze",
  unsupportedLinkError: "Only YouTube links can be read. Or describe the place in words.",

  inspirationTitle: "Need some inspirations?",
  inspirations: [
    { label: "A Day in Jongno, 0:58", query: null },
    { label: "Gwangjang Market", query: "Gwangjang Market" },
    { label: "Hanok cafe near Anguk", query: "Hanok cafe near Anguk station" },
  ],

  methodsTitle: { beforeLogo: "Find places fast with", afterLogo: "" },
  linkMethod: {
    badge: "With a Shorts link",
    description: "Attach a Shorts link\nand we find the places in it",
    copyChip: "Copy",
    searchingLabel: "Finding places in the video",
    foundPlaces: ["Gwangjang Market", "Gyeongbokgung", "Ikseon-dong"],
  },
  keywordMethod: {
    badge: "With a name or description",
    description: "Type something like Gwangjang Market\nor a cafe in Seongsu, and get similar places",
    suggestions: [
      { label: "Hanok cafe in Anguk", tone: "teal" },
      { label: "Food near Gyeongbokgung", tone: "orange" },
      { label: "Pop-up", tone: "purple" },
      { label: "Christmas market", tone: "pink" },
      { label: "Myeongdong Cathedral", tone: "teal" },
      { label: "Seongsu cafe", tone: "orange" },
      { label: "Night view", tone: "purple" },
      { label: "K-pop", tone: "pink" },
      { label: "Itaewon bar", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `Checked against ${sourceCount} public datasets`,
  publicDataLead: "See from official data whether a place exists and whether now is a good time to go",
  publicDataItems: {
    seoulTransit: { name: "Seoul transit data", description: "Subway, buses, public bikes and parking" },
    tourApi: { name: "KTO TourAPI", description: "Multilingual info, nearby sights" },
    cityData: { name: "Seoul real-time city data", description: "Crowds, weather and air quality" },
    culturalEvents: { name: "Seoul cultural events", description: "Festivals and shows nearby" },
    publicReservation: { name: "Seoul reservations", description: "Hands-on programs" },
    visitSeoul: { name: "Visit Seoul", description: "Official Seoul attractions and place details" },
    publicToilets: { name: "Seoul public toilets", description: "Locations of nearby public toilets" },
    restaurantLicense: { name: "Restaurant licenses", description: "Open or closed" },
  },

  footerQrCaption: "Open this page on your phone",
  footerQrLabel: "QR code for this site",
};
