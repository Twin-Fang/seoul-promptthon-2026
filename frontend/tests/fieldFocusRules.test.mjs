import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// 입력칸 초점 규칙: input·textarea·select 는 .seoulit-field 상자를 거쳐야 함 (전역 검은 테두리 방지)
const SOURCE_ROOT = fileURLToPath(new URL("../src", import.meta.url));
// 예외 (파일 경로 일부): 체크박스는 기본 초점 표시를 유지하므로 상자 불필요
const EXEMPT_PATH_PARTS = ["features/profile/ProfileDialog.tsx#checkbox"];

function listTsxFiles(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? listTsxFiles(path) : path.endsWith(".tsx") ? [path] : [];
  });
}

test("입력칸은 seoulit-field 를 거친다", () => {
  const violations = [];
  for (const file of listTsxFiles(SOURCE_ROOT)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/<(input|textarea|select)\b/g)) {
      // 태그 앞 600자 ~ 뒤 400자 안에 seoulit-field 가 있어야 함 (감싸는 label 또는 자신)
      const around = source.slice(Math.max(0, match.index - 600), match.index + 400);
      const isCheckbox = match[1] === "input" && /type="checkbox"/.test(source.slice(match.index, match.index + 200));
      if (isCheckbox && EXEMPT_PATH_PARTS.some((part) => file.includes(part.split("#")[0]))) continue;
      if (!around.includes("seoulit-field")) violations.push(`${file.replace(SOURCE_ROOT, "src")}: <${match[1]}>`);
    }
  }
  assert.deepEqual(violations, []);
});

test("전역 초점 규칙에 입력 끄기와 단일 분홍 링이 있다", () => {
  const css = readFileSync(join(SOURCE_ROOT, "design/base.css"), "utf8");
  assert.match(css, /input:not\(\[type="checkbox"\]\):focus-visible/);
  assert.ok(!css.includes("seoulit-hero-field"));
});
