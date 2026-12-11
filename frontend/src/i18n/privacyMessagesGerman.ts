import type { PrivacyMessages } from "./privacyMessages";

/** 개인정보처리방침 문구: de */
export const privacyMessagesGerman: PrivacyMessages = {
  title: "Datenschutzerklärung",
  draftNotice: "Dies ist ein Entwurf, der nicht von einem Juristen geprüft wurde.",
  sections: [
    {
      heading: "Was wir erheben",
      lines: [
        "Nationalität, Altersgruppe, Geschlecht, Interessen und Reisebedürfnisse (alles optional)",
        "Den Zeitpunkt des Sendens",
        "Dieser Datensatz enthält keinen Namen, keine Kontaktdaten, keine Gerätekennung und keine IP-Adresse.",
        "Um wiederholte Anfragen zu verhindern, bleibt ein Hash deiner IP-Adresse bis zu 10 Minuten im Serverspeicher. Er wird nicht mit dem Datensatz verknüpft.",
      ],
    },
    {
      heading: "Warum wir es erheben",
      lines: [
        "Um zu zählen, welche Informationen nach Nationalität, Altersgruppe usw. gesucht werden, und die Reiseführung zu verbessern.",
        "Die Admin-Ansicht zeigt nur Anzahlen und blendet jeden Wert mit weniger als 5 Datensätzen aus.",
      ],
    },
    { heading: "Wie lange wir es speichern", lines: ["90 Tage ab dem Tag des Sendens. Ältere Datensätze werden einmal täglich automatisch gelöscht."] },
    {
      heading: "Dein Recht zur Ablehnung",
      lines: [
        "Du musst nicht zustimmen. Alle Funktionen funktionieren gleich.",
        "Wenn du nicht zustimmst, bleiben deine Angaben in diesem Browser und werden nicht an den Server gesendet.",
        "Datensätze auf dem Server lassen sich dir nicht zuordnen, daher können wir einen einzelnen nicht auf Anfrage löschen. Sie werden nach Ablauf der Frist gelöscht.",
        "Was in deinem Browser gespeichert ist, kannst du durch Löschen der Websitedaten entfernen.",
      ],
    },
    {
      heading: "Mit dem Herz gespeicherte Orte",
      lines: [
        "Wenn du auf ein Herz tippst, speichern wir den Ortsnamen, die Kategorie, den Zeitpunkt, das angesehene Ergebnis und die Anzeigesprache.",
        "Damit ein Herz nicht doppelt gezählt wird, speichern wir zusätzlich einen Hash eines zufälligen Werts, den dein Browser erzeugt. Er wird nicht mit deinem Namen, deinen Kontaktdaten, deiner IP-Adresse oder den obigen Angaben verknüpft.",
        "Wir nutzen ihn, um zu sehen, welche Orte gespeichert werden, und die Reiseführung zu verbessern.",
        "Entfernst du das Herz, wird der Datensatz gelöscht. Übrige Datensätze werden 90 Tage nach dem Tippen gelöscht.",
      ],
    },
    { heading: "Kontakt", lines: ["Vom Team noch festzulegen"] },
  ],
};
