import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// 규칙: 관리자 화면의 AI 표식은 AiMark·AiSparkle(움직이는 별)만 거친다

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
// 관리자 화면 폴더 (관광객 화면은 정적 AI 별 그대로)
const adminDirectories = ["src/features/operator", "src/features/dashboard"];

function listSourceFiles(directory) {
  return readdirSync(directory).flatMap((entryName) => {
    const entryPath = join(directory, entryName);
    if (statSync(entryPath).isDirectory()) return listSourceFiles(entryPath);
    return entryPath.endsWith(".tsx") || entryPath.endsWith(".ts") ? [entryPath] : [];
  });
}

const adminSourceFiles = adminDirectories.flatMap((directory) =>
  listSourceFiles(join(projectRoot, directory)),
);

test("admin screens draw AI marks only through AiMark or AiSparkle", () => {
  // 일반 아이콘(star·sparkles)으로 직접 그린 AI 표식 금지 (AreasView 는 isAiMark 와 함께일 때만 허용, 행사 뜻 sparkles 는 관리자 화면에 없음)
  const violations = adminSourceFiles.flatMap((filePath) =>
    readFileSync(filePath, "utf8")
      .split("\n")
      .flatMap((line, lineIndex) =>
        /(name|iconName)="(star|sparkles)"/.test(line) && !line.includes("isAiMark")
          ? [`${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`]
          : [],
      ),
  );
  assert.deepEqual(violations, []);
});

test("every AiMark on admin screens moves its star", () => {
  const violations = adminSourceFiles.flatMap((filePath) =>
    readFileSync(filePath, "utf8")
      .split("\n")
      .flatMap((line, lineIndex) =>
        line.includes("<AiMark") && !line.includes("sparkleState")
          ? [`${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`]
          : [],
      ),
  );
  assert.deepEqual(violations, []);
});

test("admin screens never use AiBadge (static pill is for traveler screens)", () => {
  const violations = adminSourceFiles.filter((filePath) => readFileSync(filePath, "utf8").includes("AiBadge"));
  assert.deepEqual(violations, []);
});
