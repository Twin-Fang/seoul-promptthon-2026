import type { VideoSearchFormValues } from "./VideoSearchForm";

/** 제출한 입력 > 머리줄 검색칸 값: 링크가 있으면 링크, 없으면 입력한 설명 (compact 는 캡션 칸이 없어 설명도 링크 칸에 보임) */
export function toSearchBoxFormValues(
  submittedInput: { videoUrl: string | null; captionText: string | null } | null | undefined,
): VideoSearchFormValues {
  const searchBoxText = submittedInput?.videoUrl || submittedInput?.captionText || "";
  return { videoUrl: searchBoxText, captionText: "" };
}
