/**
 * 할 일 목록 내려받기 글 만들기: CSV(엑셀용 BOM), Markdown
 * 표 계산 프로그램·Markdown 에서 글이 명령이나 링크로 읽히지 않게 무력화
 * 순수 함수 파일 (불러오기는 타입만)
 */
import type { TodoItem } from "../../../api/seoulitOperatorApiTypes";

// 엑셀이 UTF-8 한글을 바로 읽도록 맨 앞에 붙이는 표시
const BYTE_ORDER_MARK = "﻿";
const CSV_ROW_SEPARATOR = "\r\n";
// 셀 첫 글자가 이 중 하나면 수식으로 읽힘
const FORMULA_START_PATTERN = /^[=+\-@\t\r]/;

const EXPORT_COLUMN_NAMES = [
  "장소",
  "분류",
  "동네",
  "조회수",
  "영상 수",
  "이유",
  "빠진 언어",
  "마지막 수정일",
];

/** 분류·언어 코드를 화면 이름으로 바꾸는 함수 (안 주면 코드 그대로) */
export interface TodoExportLabelers {
  toCategoryName: (categoryCode: string) => string;
  toLanguageName: (languageCode: string) => string;
}

const codeAsIs: TodoExportLabelers = {
  toCategoryName: (categoryCode) => categoryCode,
  toLanguageName: (languageCode) => languageCode,
};

function toExportCells(item: TodoItem, labelers: TodoExportLabelers): string[] {
  return [
    item.displayName,
    item.category === null ? "" : labelers.toCategoryName(item.category),
    item.areaHint ?? "",
    String(item.viewCount),
    String(item.videoCount),
    item.why,
    item.missingLanguages.map(labelers.toLanguageName).join(", "),
    item.lastUpdatedOn ?? "",
  ];
}

function toCsvCell(cellText: string): string {
  const safeText = FORMULA_START_PATTERN.test(cellText)
    ? `'${cellText}`
    : cellText;
  return `"${safeText.replace(/"/g, '""')}"`;
}

/** 목록 > CSV 글 (BOM + 머리 줄 + 항목마다 한 줄, 모든 칸을 따옴표로 감쌈) */
export function toTodoCsv(
  items: TodoItem[],
  labelers: TodoExportLabelers = codeAsIs,
): string {
  const rows = [
    EXPORT_COLUMN_NAMES,
    ...items.map((item) => toExportCells(item, labelers)),
  ];
  return (
    BYTE_ORDER_MARK +
    rows.map((cells) => cells.map(toCsvCell).join(",")).join(CSV_ROW_SEPARATOR)
  );
}

// 표 칸에서 의미가 생기는 글자 > 그냥 글자로
const MARKDOWN_ESCAPES: Record<string, string> = {
  "\\": "\\\\",
  "|": "\\|",
  "[": "\\[",
  "]": "\\]",
  "<": "&lt;",
};

function toMarkdownCell(cellText: string): string {
  return cellText
    .replace(/\r\n|\r|\n/g, " ")
    .replace(/[\\|[\]<]/g, (character) => MARKDOWN_ESCAPES[character]);
}

function toMarkdownRow(cells: string[]): string {
  return `| ${cells.map(toMarkdownCell).join(" | ")} |`;
}

/** 목록 > Markdown 글 (제목 + 표) */
export function toTodoMarkdown(
  title: string,
  items: TodoItem[],
  labelers: TodoExportLabelers = codeAsIs,
): string {
  const tableLines = [
    toMarkdownRow(EXPORT_COLUMN_NAMES),
    toMarkdownRow(EXPORT_COLUMN_NAMES.map(() => "---")),
    ...items.map((item) => toMarkdownRow(toExportCells(item, labelers))),
  ];
  return `# ${title}\n\n${tableLines.join("\n")}\n`;
}
