import type { WaitingMessages } from "./WaitingMessages";

export const waitingMessagesEnglish: WaitingMessages = {
  introText: "This usually takes under a minute. Here are some Seoul stories while you wait.",
  introTextWithoutCards: "This usually takes under a minute.",
  headings: {
    reading: "Looking through the video",
    checking: "Checking with official Seoul data",
    scenes: "Finding places hidden in the scenes",
    done: "All found!",
  },
  stageLabels: {
    reading: "Look through the video",
    checking: "Check the places",
    scenes: "Find hidden places",
  },
  progressLabel: "Place search progress",
  foundTitle: "Places found so far",
  fromSceneBadge: "Found in the video",
  cardKindLabels: {
    EVENT: "Happening in Seoul",
    ATTRACTION: "Worth a visit",
  },
  yearRoundText: "Year-round",
  formatCardDotLabel: (cardNumber) => `Show story ${cardNumber}`,
};
