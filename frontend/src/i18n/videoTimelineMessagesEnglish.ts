import type { VideoTimelineMessages } from "./VideoTimelineMessages";

export const videoTimelineMessagesEnglish: VideoTimelineMessages = {
  sectionTitle: "Video timeline",
  pendingTitle: "Reading the video scenes",
  pendingHint: "This takes 1 to 3 minutes",
  sceneStepLabel: "AI is looking through the video scenes",
  elapsedLabel: "Elapsed",
  pendingStepLabels: ["Fetching video", "Splitting scenes", "Reading scenes", "Checking places"],
  failedTitle: "Couldn't build the video timeline",
  foundInVideoBadge: "New from the video",
  videoEvidenceSourceText: "Video scene",
  seoulFactsTitle: "About Seoul",
  seoulFacts: [
    "Seoul became the capital of Joseon in 1394.",
    "Gyeongbokgung, built in 1395, was Joseon's first royal palace.",
    "Changdeokgung joined the UNESCO World Heritage list in 1997.",
    "Jongmyo Shrine joined the UNESCO World Heritage list in 1995.",
    "The Seoul City Wall runs about 18.6 km across Bugak, Naksan, Namsan and Inwang mountains.",
    "Seoul Subway Line 1 opened in 1974.",
    "Cheonggyecheon stream reopened in 2005 after restoration.",
    "Bukchon Hanok Village sits between Gyeongbokgung and Changdeokgung.",
  ],
  formatSeoulFactButton: (factNumber) => `Show fact ${factNumber}`,
};
