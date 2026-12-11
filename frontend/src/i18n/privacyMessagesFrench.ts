import type { PrivacyMessages } from "./privacyMessages";

/** 개인정보처리방침 문구: fr */
export const privacyMessagesFrench: PrivacyMessages = {
  title: "Politique de confidentialité",
  draftNotice: "Ceci est un brouillon qui n'a pas été relu par un juriste.",
  sections: [
    {
      heading: "Ce que nous collectons",
      lines: [
        "Nationalité, tranche d'âge, genre, centres d'intérêt et besoins de voyage (tout est facultatif)",
        "L'heure d'envoi",
        "Cet enregistrement ne contient ni nom, ni coordonnées, ni identifiant d'appareil, ni adresse IP.",
        "Pour éviter les requêtes répétées, un hachage de votre adresse IP reste dans la mémoire du serveur pendant 10 minutes au maximum. Il n'est pas lié à l'enregistrement.",
      ],
    },
    {
      heading: "Pourquoi nous le collectons",
      lines: [
        "Pour compter quelles informations les gens recherchent selon la nationalité, la tranche d'âge, etc., et améliorer le guide touristique.",
        "L'écran d'administration n'affiche que des totaux et masque toute valeur de moins de 5 enregistrements.",
      ],
    },
    { heading: "Durée de conservation", lines: ["90 jours à compter de l'envoi. Les anciens enregistrements sont supprimés automatiquement une fois par jour."] },
    {
      heading: "Votre droit de refuser",
      lines: [
        "Vous n'êtes pas obligé d'accepter. Toutes les fonctions marchent de la même façon.",
        "Si vous n'acceptez pas, vos réponses restent dans ce navigateur et ne sont pas envoyées au serveur.",
        "Les enregistrements du serveur ne peuvent pas vous être rattachés ; nous ne pouvons donc pas en supprimer un sur demande. Ils sont supprimés à la fin de la période.",
        "Vous pouvez effacer ce qui est enregistré dans votre navigateur en supprimant les données de ce site.",
      ],
    },
    {
      heading: "Lieux enregistrés avec le cœur",
      lines: [
        "Lorsque vous touchez un cœur, nous enregistrons le nom du lieu, sa catégorie, l'heure, le résultat que vous consultiez et la langue de l'écran.",
        "Pour qu'un même cœur ne soit pas compté deux fois, nous enregistrons aussi un hachage d'une valeur aléatoire créée par votre navigateur. Il n'est pas lié à votre nom, vos coordonnées, votre adresse IP ni aux réponses ci-dessus.",
        "Nous l'utilisons pour voir quels lieux sont enregistrés et améliorer le guide touristique.",
        "Retirer le cœur supprime l'enregistrement. Les autres enregistrements sont supprimés 90 jours après votre appui.",
      ],
    },
    { heading: "Contact", lines: ["À définir par l'équipe"] },
  ],
};
