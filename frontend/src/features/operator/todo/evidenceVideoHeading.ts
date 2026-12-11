/**
 * 근거 영상 카드의 제목 자리 글자 정하기 (순수 함수 파일)
 */
import type { TodoVideo } from "../../../api/seoulitOperatorApiTypes";

// 제목·근거 구절·채널 이름이 모두 없을 때의 제목
export const FALLBACK_VIDEO_HEADING = "유튜브 쇼츠";

export interface EvidenceVideoHeading {
  headingText: string;
  // 제목 자리에 근거 구절을 썼으면 아래에 다시 보이지 않음
  isEvidenceShownAsHeading: boolean;
  // 제목 자리에 채널 이름을 썼으면 아래에 다시 보이지 않음
  isChannelShownAsHeading: boolean;
}

const toPresentText = (text: string | null): string | null =>
  text === null || text.trim() === "" ? null : text.trim();

/** 영상 > 제목 자리 글자: 제목, 없으면 근거 구절, 없으면 채널 이름, 없으면 "유튜브 쇼츠" */
export function toEvidenceVideoHeading(
  video: Pick<TodoVideo, "title" | "evidence" | "channelTitle">,
): EvidenceVideoHeading {
  const title = toPresentText(video.title);
  const evidence = toPresentText(video.evidence);
  const channelTitle = toPresentText(video.channelTitle);
  if (title !== null) {
    return { headingText: title, isEvidenceShownAsHeading: false, isChannelShownAsHeading: false };
  }
  if (evidence !== null) {
    return { headingText: evidence, isEvidenceShownAsHeading: true, isChannelShownAsHeading: false };
  }
  if (channelTitle !== null) {
    return { headingText: channelTitle, isEvidenceShownAsHeading: false, isChannelShownAsHeading: true };
  }
  return { headingText: FALLBACK_VIDEO_HEADING, isEvidenceShownAsHeading: false, isChannelShownAsHeading: false };
}
