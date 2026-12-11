/**
 * 비짓서울 새 소식의 표시 문구 단일 지점 (유형 이름, 제목이 없을 때 글)
 * 순수 함수 파일
 */
import type { VisitSeoulUpdate } from "@/api/seoulitOperatorApiTypes";

const updateTypeLabelByType: Record<string, string> = {
  PUBLISH: "등록",
  UPDATE: "수정",
  UNPUBLISH: "삭제",
};

/** 유형 > 한국어 이름 (모르는 유형은 받은 그대로) */
export function toUpdateTypeLabel(updateType: string): string {
  return updateTypeLabelByType[updateType] ?? updateType;
}

/** 제목이 없으면 콘텐츠 번호로 대신 보여 줌 */
export function toUpdateTitle(update: Pick<VisitSeoulUpdate, "cid" | "title">): string {
  const title = update.title?.trim();
  return title ? title : update.cid;
}
