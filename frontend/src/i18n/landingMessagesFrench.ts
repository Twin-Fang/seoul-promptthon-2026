import type { LandingMessages } from "./LandingMessages";

/** 홈 화면 문구: 프랑스어 (! ? : ; 앞 공백은 일반 공백) */
export const landingMessagesFrench: LandingMessages = {
  heroTitleLines: ["Ce lieu de Séoul dans le short ?", "On le retrouve pour vous"],
  heroLead:
    "Collez un lien ou décrivez un lieu. SEOULIT cherche des lieux similaires à Séoul dans les shorts et les données officielles.",
  heroSlideLabel: "Photo d’arrière-plan",

  searchLabel: "Lien d’un short ou description du lieu",
  searchPlaceholder: "Collez un lien youtube.com/shorts/ ou décrivez un lieu",
  searchButton: "Analyser",
  unsupportedLinkError: "Seuls les liens YouTube sont lisibles. Vous pouvez aussi décrire le lieu avec des mots.",

  inspirationTitle: "Besoin d’inspiration ?",

  methodsTitle: { beforeLogo: "Trouvez des lieux vite avec", afterLogo: "" },
  linkMethod: {
    badge: "Avec un lien de short",
    description: "Joignez un lien de short\net on retrouve les lieux de la vidéo",
    copyChip: "Copier",
  },
  keywordMethod: {
    badge: "Avec un nom ou une description",
    description: "Saisissez par exemple Marché Gwangjang\nou un café à Seongsu, et découvrez des lieux similaires",
    suggestions: [
      { label: "Village hanok de Bukchon", tone: "teal" },
      { label: "Restos près de Gyeongbokgung", tone: "orange" },
      { label: "Marché de Gwangjang", tone: "purple" },
      { label: "Bibliothèque Starfield", tone: "pink" },
      { label: "Cathédrale de Myeongdong", tone: "teal" },
      { label: "Forêt de Séoul", tone: "orange" },
      { label: "Tour N Séoul", tone: "purple" },
      { label: "Dongdaemun Design Plaza", tone: "pink" },
      { label: "Palais Changdeokgung", tone: "teal" },
    ],
  },

  publicDataTitle: (sourceCount) => `Vérifié avec ${sourceCount} jeux de données publiques`,
  publicDataLead: "Voyez grâce aux données officielles si le lieu existe et si c’est le bon moment pour y aller",
  publicDataItems: {
    seoulTransit: { name: "Données de transport de Séoul", description: "Métro, bus, vélos en libre-service et parkings" },
    tourApi: { name: "TourAPI de la KTO", description: "Infos multilingues, sites touristiques proches" },
    cityData: { name: "Données urbaines de Séoul en temps réel", description: "Affluence, météo et qualité de l’air" },
    culturalEvents: { name: "Événements culturels de Séoul", description: "Festivals et spectacles à proximité" },
    publicReservation: { name: "Réservations de Séoul", description: "Programmes d’expériences" },
    visitSeoul: { name: "Visit Seoul", description: "Sites officiels de Séoul et détails des lieux" },
    publicToilets: { name: "Toilettes publiques de Séoul", description: "Emplacements des toilettes publiques proches" },
    restaurantLicense: { name: "Licences de restaurants", description: "Ouvert ou fermé" },
  },

  footerQrCaption: "Ouvrez cette page sur votre téléphone",
  footerQrLabel: "QR code de ce site",
};
