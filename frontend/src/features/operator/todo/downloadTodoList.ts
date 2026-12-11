import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { saveBlobAsFile } from "@/core/saveBlobAsFile";
import type { TodoListKind } from "./todoFilter";
import { toTodoCsv, toTodoMarkdown } from "./todoExport";
import { todoListLabelByKind } from "./todoLabels";

export type TodoDownloadFormat = "csv" | "md";

const exportLabelers = {
  toCategoryName: (categoryCode: string) => toCategoryName(categoryCode, "ko"),
  toLanguageName: toKoreanLanguageName,
};

/** 지금 보는 목록(거른 전체, 쪽과 관계없음)을 CSV 나 Markdown 파일로 내려받음 */
export function downloadTodoList(
  kind: TodoListKind,
  visibleItems: TodoItem[],
  format: TodoDownloadFormat,
): void {
  const listLabel = todoListLabelByKind[kind];
  const fileContent =
    format === "csv"
      ? toTodoCsv(visibleItems, exportLabelers)
      : toTodoMarkdown(listLabel, visibleItems, exportLabelers);
  const mimeType = format === "csv" ? "text/csv" : "text/markdown";
  saveBlobAsFile(
    new Blob([fileContent], { type: `${mimeType};charset=utf-8` }),
    `seoulit-${listLabel.replace(/\s+/g, "-")}.${format}`,
  );
}
