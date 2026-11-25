import type { LandingMessages } from "./LandingMessages";

/** 여행자 첫 화면 구역 문구: 영어 (기본) */
export const landingMessagesEnglish: LandingMessages = {
  heroEyebrow: "Seoul Shorts Place Finder",
  heroTitleFirstLine: "Paste a link.",
  heroTitleSecondLine: { before: "Get the ", accent: "Seoul", after: " in it." },
  heroLead:
    "Every place in the reel, stamped with its official address, hours and subway exit from Visit Seoul data.",
  heroFactLabels: {
    languageEditions: "official language editions checked",
    pipelineSteps: "steps, each one timed live",
    inventedAddresses: "invented addresses",
  },
  heroStampsLabel: "Example place stamps",
  heroBandSentence:
    "Nothing is invented. A place that is not in Visit Seoul data gets a “not in data” stamp and no address.",
  youWillSeeTitle: "What every result shows",
  youWillSeeItems: [
    "Every place named in the video, with the exact phrase it came from",
    "Official address, opening hours and nearest subway exit",
    "Which languages the official page is available in",
    "How crowded the area is now, and in the next hours",
    "A walking order for the places, on a map",
    "Each step the AI took, including the JSON it returned",
  ],

  howItWorksSteps: [
    "Paste a Shorts link or a Reel caption in the field above",
    "Watch six steps run live, from reading the text to checking crowds",
    "Open the place cards, then turn them into a route",
  ],

  processTitle: "What happens to the video text",
  processDescription:
    "The model that reads untrusted text can do nothing but read. Everything factual comes from official sources, fetched by code.",
  processCards: [
    {
      title: "Claude reads, with no tools",
      description:
        "The video text goes to Claude with no tool access. It can only return a fixed JSON structure: place names and the phrase each came from.",
    },
    {
      title: "Official Seoul Tourism data",
      description:
        "Code searches the Seoul Tourism Organization's official data by meaning and by keyword, and a second pass decides whether a candidate is truly the same place.",
    },
    {
      title: "Live crowd levels",
      description:
        "For matched places, code attaches Seoul's real-time city data: how crowded the nearest monitored area is and the forecast for the next hours.",
    },
  ],

  shareFromAppTitle: "Share it straight from YouTube or Instagram",
  shareFromAppDescription:
    "On Android, add SEOULIT to your home screen once. After that it appears in the share sheet.",
  shareFromAppSteps: [
    "Tap Share on the Short or Reel",
    "Choose SEOULIT in the share sheet",
    "The link is filled in and the search starts on its own",
  ],

  dashboardBandTitle: "Every search also tells Seoul what travelers want.",
  dashboardBandDescription:
    "The foundation dashboard ranks the places foreign travelers are watching and shows where official content is missing.",
  dashboardBandButton: "Open the dashboard",

  faqTitle: "Questions",
  faqItems: [
    {
      question: "What data is used?",
      answer:
        "Place facts come from the Seoul Tourism Organization's official Visit Seoul data. Crowd levels come from Seoul's real-time city data. The video itself is never downloaded: only its title, description or the caption you paste is read.",
    },
    {
      question: "Why are some places shown as unverified?",
      answer:
        "If a place cannot be matched to official data, the card says so and shows no address or hours. Nothing is invented to fill the gap. Unverified can also mean the automatic match failed, not that the place does not exist.",
    },
    {
      question: "What about Instagram?",
      answer:
        "Instagram posts are not collected automatically. Paste the caption text and it is analysed the same way. The pasted text is read once and not stored.",
    },
    {
      question: "What if the video text contains hidden instructions?",
      answer:
        "Instruction-like text is treated as content, not as a command. The model that reads it has no tools, its answer must fit a fixed structure, and you see a notice when such text was found.",
    },
  ],

  footerQrCaption: "Open this page on your phone",
  footerQrLabel: "QR code for this site",
};
