// 앱 아이콘 생성: brand/seoulit-flower.png (원본) > 아이콘 PNG 사본들 + favicon.ico + 화면용 꽃 표식 (사본은 손으로 고치지 않음)
// 실행: node scripts/generateAppIcons.mjs
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceFlowerPath = join(projectRoot, "brand/seoulit-flower.png");
// 아이콘 바탕색: src/design/tokens.css 의 canvas 라이트 값과 같음
const ICON_BACKGROUND_COLOR = "#ffffff";
// 꽃이 아이콘 한 변에서 차지하는 비율 (마스크 안전 영역 안)
const FLOWER_SCALE_IN_ICON = 0.7;

// 바탕 위 가운데에 꽃을 올린 정사각 아이콘 PNG
async function renderIcon(sizePixels) {
  const flowerSizePixels = Math.round(sizePixels * FLOWER_SCALE_IN_ICON);
  const flowerBuffer = await sharp(sourceFlowerPath)
    .resize(flowerSizePixels, flowerSizePixels, { kernel: "lanczos3" })
    .png()
    .toBuffer();
  return sharp({
    create: { width: sizePixels, height: sizePixels, channels: 4, background: ICON_BACKGROUND_COLOR },
  })
    .composite([{ input: flowerBuffer, gravity: "center" }])
    .png()
    .toBuffer();
}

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
  writeFileSync(join(projectRoot, outputPath), await renderIcon(sizePixels));
  console.log(`[app icons] wrote ${outputPath} (${sizePixels}px)`);
}

// 화면용 꽃 표식 (투명 바탕, 화면 컴포넌트 SeoulitFlowerMark 가 사용)
const FLOWER_MARK_OUTPUT_PATH = "public/brand/seoulit-flower.png";
mkdirSync(join(projectRoot, "public/brand"), { recursive: true });
copyFileSync(sourceFlowerPath, join(projectRoot, FLOWER_MARK_OUTPUT_PATH));
console.log(`[app icons] wrote ${FLOWER_MARK_OUTPUT_PATH}`);

// 브라우저 탭 기본 아이콘 (favicon.ico): PNG 2장(32, 48)을 ICO 한 파일에 담음
const FAVICON_OUTPUT_PATH = "src/app/favicon.ico";
const FAVICON_SIZES_PIXELS = [32, 48];
// ICO 형식: 머리 6바이트 + 그림마다 목록 16바이트 + PNG 원본
const ICO_HEADER_BYTES = 6;
const ICO_ENTRY_BYTES = 16;

const faviconImages = await Promise.all(
  FAVICON_SIZES_PIXELS.map((sizePixels) => renderIcon(sizePixels)),
);
const icoHeader = Buffer.alloc(ICO_HEADER_BYTES);
// 예약 0, 종류 1(아이콘), 그림 수
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(faviconImages.length, 4);
let imageOffset = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * faviconImages.length;
const icoEntries = faviconImages.map((imageBuffer, imageIndex) => {
  const icoEntry = Buffer.alloc(ICO_ENTRY_BYTES);
  // 너비, 높이, 색 수 0, 예약 0, 색 평면 1, 픽셀당 32비트, 크기, 위치
  icoEntry.writeUInt8(FAVICON_SIZES_PIXELS[imageIndex], 0);
  icoEntry.writeUInt8(FAVICON_SIZES_PIXELS[imageIndex], 1);
  icoEntry.writeUInt16LE(1, 4);
  icoEntry.writeUInt16LE(32, 6);
  icoEntry.writeUInt32LE(imageBuffer.length, 8);
  icoEntry.writeUInt32LE(imageOffset, 12);
  imageOffset += imageBuffer.length;
  return icoEntry;
});
writeFileSync(
  join(projectRoot, FAVICON_OUTPUT_PATH),
  Buffer.concat([icoHeader, ...icoEntries, ...faviconImages]),
);
console.log(`[app icons] wrote ${FAVICON_OUTPUT_PATH} (${FAVICON_SIZES_PIXELS.join(", ")}px)`);
