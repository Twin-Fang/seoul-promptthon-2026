import { create as createQrCode } from "qrcode";

interface QrCodeProps {
  // QR 에 담을 글자 (주소)
  content: string;
  codeLabel: string;
  // 크기 클래스 (예: size-48)
  className?: string;
}

// QR 둘레 여백 (칸 수, 규격 권장 4)
const QUIET_ZONE_MODULE_COUNT = 4;

/** QR 코드: 브라우저 안에서 계산해 SVG 로 그림 (외부 서비스 없음, 항상 흰 바탕 + 잉크) */
export function QrCode({ content, codeLabel, className = "size-48" }: QrCodeProps) {
  const { size: moduleCount, data: moduleFlags } = createQrCode(content, {
    errorCorrectionLevel: "M",
  }).modules;
  const viewBoxSize = moduleCount + QUIET_ZONE_MODULE_COUNT * 2;

  // 채워진 칸마다 1x1 사각형 경로
  let filledModulesPath = "";
  for (let rowIndex = 0; rowIndex < moduleCount; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < moduleCount; columnIndex += 1) {
      if (moduleFlags[rowIndex * moduleCount + columnIndex]) {
        filledModulesPath += `M${columnIndex + QUIET_ZONE_MODULE_COUNT} ${rowIndex + QUIET_ZONE_MODULE_COUNT}h1v1h-1z`;
      }
    }
  }

  return (
    <svg
      role="img"
      aria-label={codeLabel}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      className={`rounded-sm border border-border ${className}`}
    >
      <rect width={viewBoxSize} height={viewBoxSize} className="fill-qr-light" />
      <path d={filledModulesPath} className="fill-qr-dark" />
    </svg>
  );
}
