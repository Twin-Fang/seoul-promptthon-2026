import { readFileSync } from "node:fs";
import { join } from "node:path";

// 토큰 원본 (빌드 시 서버에서만 읽음)
const TOKENS_FILE_PATH = join(process.cwd(), "src/design/tokens.css");

/**
 * tokens.css 의 색 토큰 값 읽기 (CSS 를 못 쓰는 곳: 웹 앱 매니페스트, 브라우저 테마색)
 * --seoulit-{이름}: light-dark(라이트, 다크) 또는 단일 값 > 라이트·다크 값
 */
export function readTokenColor(tokenName: string): { light: string; dark: string } {
  const tokensText = readFileSync(TOKENS_FILE_PATH, "utf8");
  const declaration = tokensText.match(
    new RegExp(`--seoulit-${tokenName}:\\s*([^;]+);`),
  );
  if (declaration === null) {
    throw new Error(`Unknown colour token: ${tokenName}`);
  }
  const tokenValue = declaration[1].trim();
  const themePair = tokenValue.match(/^light-dark\(\s*([^,]+),\s*([^)]+)\)$/);
  return themePair === null
    ? { light: tokenValue, dark: tokenValue }
    : { light: themePair[1].trim(), dark: themePair[2].trim() };
}
