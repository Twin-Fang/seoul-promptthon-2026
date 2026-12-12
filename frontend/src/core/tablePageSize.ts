/**
 * 관리자 표 한 쪽 건수 규칙 단일 지점: 선택지 10·20·50, 기본 20 (순수 함수 파일, 저장은 useTablePageSize)
 */
// "N개씩 보기" 선택지
export const TABLE_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
// 저장값이 없거나 틀릴 때의 한 쪽 건수
export const DEFAULT_TABLE_PAGE_SIZE = 20;

/** 저장된 글자 > 한 쪽 건수 (선택지에 없으면 기본값) */
export function parseTablePageSize(storedText: string | null): number {
  const parsedSize = Number(storedText);
  return TABLE_PAGE_SIZE_OPTIONS.some((option) => option === parsedSize) ? parsedSize : DEFAULT_TABLE_PAGE_SIZE;
}
