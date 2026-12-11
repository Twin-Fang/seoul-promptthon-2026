import type { PrivacyMessages } from "./privacyMessages";

/** 개인정보처리방침 문구: en */
export const privacyMessagesEnglish: PrivacyMessages = {
  title: "Privacy policy",
  draftNotice: "This is a draft that has not been reviewed by a lawyer.",
  sections: [
    {
      heading: "What we collect",
      lines: [
        "Nationality, age group, gender, interests and travel needs (all optional)",
        "The time it was sent",
        "This record holds no name, contact details, device identifier or IP address.",
        "To stop repeated requests, a hash of your IP address stays in server memory for up to 10 minutes. It is not linked to the record.",
      ],
    },
    {
      heading: "Why we collect it",
      lines: [
        "To count which information people look for by nationality, age group and so on, and improve travel guidance.",
        "The admin screen shows counts only, and hides any value with fewer than 5 records.",
      ],
    },
    {
      heading: "How long we keep it",
      lines: ["90 days from the day it was sent. Older records are deleted automatically once a day."],
    },
    {
      heading: "Your right to refuse",
      lines: [
        "You do not have to agree. Every feature works the same.",
        "If you do not agree, your answers stay in this browser and are not sent to the server.",
        "Records on the server cannot be traced to you, so we cannot delete one on request. They are deleted when the period ends.",
        "You can remove what is saved in your browser by clearing this site's data.",
      ],
    },
    {
      heading: "Places you save with the heart",
      lines: [
        "When you tap a heart, we store the place name, its category, the time, the result you were viewing and the screen language.",
        "So that one heart is not counted twice, we also store a hash of a random value made by your browser. It is not linked to your name, contact details, IP address or the answers above.",
        "We use it to see which places people save and improve travel guidance.",
        "Removing the heart deletes the record. Other records are deleted 90 days after you tapped.",
      ],
    },
    { heading: "Contact", lines: ["To be decided by the team"] },
  ],
};
