// 앱 아이콘 생성: brand/seoulit-app-icon.svg (원본) > PNG 사본들 (사본은 손으로 고치지 않음)
// 실행: node scripts/generateAppIcons.mjs
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceIconPath = join(projectRoot, "brand/seoulit-app-icon.svg");

// 출력: 경로, 한 변 크기(픽셀)
const outputIcons = [
  // 웹 앱 매니페스트 (src/app/manifest.ts 가 참조)
  { outputPath: "public/icons/icon-192.png", sizePixels: 192 },
  { outputPath: "public/icons/icon-512.png", sizePixels: 512 },
  // 브라우저 탭, iOS 홈 화면 (Next 파일 규칙)
  { outputPath: "src/app/icon.png", sizePixels: 64 },
  { outputPath: "src/app/apple-icon.png", sizePixels: 180 },
];

for (const { outputPath, sizePixels } of outputIcons) {
  await sharp(sourceIconPath, { density: 300 })
    .resize(sizePixels, sizePixels)
    .png()
    .toFile(join(projectRoot, outputPath));
  console.log(`[app icons] wrote ${outputPath} (${sizePixels}px)`);
}
