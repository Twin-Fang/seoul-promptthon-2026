// 소스 규칙 검사: 화면 코드(src/app, src/features)가 공통 지점을 우회하지 않는지 확인
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
// 검사 대상 폴더 3개 (화면, 기능, 화면 문구)
const scannedDirectories = ["src/app", "src/features", "src/i18n"];
const scannedExtensions = [".ts", ".tsx", ".css"];

// 금지 규칙 11개: 색 값 직접 쓰기(hex, rgb), HTML 직접 넣기, API 우회 호출, 임의 픽셀 값,
// 색 띠·색 바탕 안내 상자, 브라우저 기본 대화상자, 개발자용 문구, 그림자·큰 반경, 토큰에 없는 글자 크기, 예전 색 이름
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
    pattern: /NoticeBand|\bborder-l-(?:2|4|8)\b|\bborder-s-(?:2|4|8)\b/,
  },
  {
    ruleName:
      "native alert/confirm/prompt (use Modal or ConfirmDialog from src/design)",
    pattern: /\b(?:window\.)?(?:alert|confirm|prompt)\(/,
  },
  {
    ruleName:
      "developer-facing copy in product UI (env var names, file paths, restart hints)",
    pattern:
      /\b(?:LLM_API_KEY|YOUTUBE_API_KEY|SEOUL_OPENAPI_KEY|DATABASE_[A-Z]+|EMBEDDING_[A-Z_]+|BACKEND_ORIGIN|NEXT_PUBLIC_[A-Z_]+)\b|\.env\b|application\.yml|restart the server|서버를 재시작|환경변수/,
  },
  {
    ruleName:
      "untokened shadow or Tailwind default radius (use shadow-float/bar/glow, rounded-field/panel/card/hero)",
    pattern: /\bshadow-(?!none\b|float\b|bar\b|glow\b)[a-z0-9]|\brounded(?:-[trbl]{1,2})?-(?:xs|md|lg|xl|2xl|3xl)\b/,
  },
  {
    ruleName:
      "Tailwind text size missing from tokens.css (use text-xs/sm/base/lg/lead/title/heading/display/feature/banner/hero/numeral/metric)",
    pattern: /\btext-(?:\d*xl)\b/,
  },
  {
    ruleName:
      "retired palette name (lavender, mint, hero gradient; use the Seoul Stamp tokens)",
    pattern: /lavender|\bmint\b|hero-gradient/i,
  },
];

// 예외 목록: 없음 (필요하면 경로와 이유를 함께 추가)
const exemptedFiles = new Set([]);

// 개발자용 문구 규칙의 줄 단위 예외: 주석, 환경값을 읽는 코드 (화면 문구가 아님)
const exemptedLinePattern = /^\s*(?:\/\/|\*|\/\*)|process\.env\./;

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
        const isDeveloperCopyRule = ruleName.startsWith("developer-facing");
        if (isDeveloperCopyRule && exemptedLinePattern.test(line)) {
          return;
        }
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

// 디자인 컴포넌트도 색은 토큰만 (화면 밖 공통 지점의 우회 방지)
test("design components use colour tokens only", () => {
  const rawColourPattern =
    /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(/;
  const violations = [];
  for (const filePath of listSourceFiles(
    join(projectRoot, "src/design/components"),
  )) {
    readFileSync(filePath, "utf8")
      .split("\n")
      .forEach((line, lineIndex) => {
        if (rawColourPattern.test(line)) {
          violations.push(
            `${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`,
          );
        }
      });
  }
  assert.deepEqual(violations, []);
});

// 디자인 컴포넌트·스타일도 그림자는 토큰 2개(float, glow)만, 반경은 토큰 이름만
test("design layer has no drop shadow, large radius or retired palette name", () => {
  const forbiddenShapePattern =
    /\bshadow-(?!none\b|float\b|bar\b|glow\b)[a-z0-9]|box-shadow:(?!\s*none)|\brounded(?:-[trbl]{1,2})?-(?:xs|md|lg|xl|2xl|3xl)\b|lavender|\bmint\b|hero-gradient/i;
  const violations = [];
  for (const filePath of listSourceFiles(join(projectRoot, "src/design"))) {
    readFileSync(filePath, "utf8")
      .split("\n")
      .forEach((line, lineIndex) => {
        if (forbiddenShapePattern.test(line)) {
          violations.push(
            `${relative(projectRoot, filePath)}:${lineIndex + 1}: ${line.trim()}`,
          );
        }
      });
  }
  assert.deepEqual(violations, []);
});

// 파일 크기 한도: 300줄 (src 전체)
test("source files stay under 300 lines", () => {
  const MAXIMUM_LINE_COUNT = 300;
  const oversizedFiles = listSourceFiles(join(projectRoot, "src"))
    .map((filePath) => ({
      filePath: relative(projectRoot, filePath),
      lineCount: readFileSync(filePath, "utf8").split("\n").length,
    }))
    .filter(({ lineCount }) => lineCount > MAXIMUM_LINE_COUNT);
  assert.deepEqual(oversizedFiles, []);
});
