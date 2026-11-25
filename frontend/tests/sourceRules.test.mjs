// 소스 규칙 검사: 화면 코드(src/app, src/features)가 공통 지점을 우회하지 않는지 확인
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
// 검사 대상 폴더 2개
const scannedDirectories = ["src/app", "src/features"];
const scannedExtensions = [".ts", ".tsx", ".css"];

// 금지 규칙 5개: 색 값 직접 쓰기, HTML 직접 넣기, API 우회 호출, 임의 픽셀 값, 색 띠 안내 상자
const forbiddenPatterns = [
  {
    ruleName: "raw hex colour (use tokens in src/design/tokens.css)",
    pattern: /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/,
  },
  {
    ruleName: "raw rgb()/hsl() colour (use tokens)",
    pattern: /\b(?:rgba?|hsla?)\(/,
  },
  {
    ruleName: "dangerouslySetInnerHTML (render external text as React text)",
    pattern: /dangerouslySetInnerHTML/,
  },
  {
    ruleName: "fetch( outside src/api (use seoulitApiClient)",
    pattern: /\bfetch\(/,
  },
  {
    ruleName: "arbitrary pixel value (use spacing/size tokens)",
    pattern: /\[[^\]\s]*\d+px[^\]\s]*\]|\b\d+px\b/,
  },
  {
    ruleName:
      "boxed callout (NoticeBand or thick left accent bar; use InlineStatus)",
    pattern: /NoticeBand|\bborder-l-(?:4|8)\b/,
  },
];

// 예외 목록: 없음 (필요하면 경로와 이유를 함께 추가)
const exemptedFiles = new Set([]);

function listSourceFiles(directoryPath) {
  return readdirSync(directoryPath, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directoryPath, entry.name);
    if (entry.isDirectory()) {
      return listSourceFiles(entryPath);
    }
    return scannedExtensions.some((extension) => entry.name.endsWith(extension))
      ? [entryPath]
      : [];
  });
}

const sourceFiles = scannedDirectories
  .flatMap((directory) => listSourceFiles(join(projectRoot, directory)))
  .filter((filePath) => !exemptedFiles.has(relative(projectRoot, filePath)));

test("screen source files exist to be scanned", () => {
  assert.ok(sourceFiles.length > 0);
});

for (const { ruleName, pattern } of forbiddenPatterns) {
  test(`screen code has no ${ruleName}`, () => {
    const violations = [];
    for (const filePath of sourceFiles) {
      const lines = readFileSync(filePath, "utf8").split("\n");
      lines.forEach((line, lineIndex) => {
        if (pattern.test(line)) {
          violations.push(
            `${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`,
          );
        }
      });
    }
    assert.deepEqual(violations, []);
  });
}
