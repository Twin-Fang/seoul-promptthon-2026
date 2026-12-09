import type { CSSProperties, ReactNode } from "react";

// 꽃 색 조합 개수 (tokens.css 의 --seoulit-flower-{번호}-petal·inner·center)
const FLOWER_COLOR_SET_COUNT = 8;
const FLOWER_SHAPE_COUNT = 7;
// 꽃잎·속잎·꽃술 면 + 흰 외곽선 (색은 tokens.css 변수)
const OUTLINE_CLASS = "stroke-(--seoulit-flower-outline)";
const PETAL_PROPS = {
  className: `fill-(--flower-petal) ${OUTLINE_CLASS}`,
  strokeWidth: 2.4,
  strokeLinejoin: "round",
} as const;
const INNER_OUTLINED_PROPS = {
  className: `fill-(--flower-inner) ${OUTLINE_CLASS}`,
  strokeWidth: 2.4,
  strokeLinejoin: "round",
} as const;
const CENTER_PROPS = {
  className: `fill-(--flower-center) ${OUTLINE_CLASS}`,
  strokeWidth: 2.4,
  strokeLinejoin: "round",
} as const;

/** 문자열 > 0 이상 정수 (같은 키는 항상 같은 값) */
function hashKey(key: string): number {
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** 같은 모양을 중심 기준으로 count 번 돌려 배치 */
function repeatAround(
  count: number,
  renderOne: () => ReactNode,
  extraAngle = 0,
): ReactNode {
  return Array.from({ length: count }, (_, index) => (
    <g key={index} transform={`rotate(${(360 / count) * index + extraAngle} 50 50)`}>
      {renderOne()}
    </g>
  ));
}

/** 모양 번호 > 꽃잎 도형 (0 네잎 둥근, 1 여덟 뾰족, 2 여덟 겹, 3 나비, 4 두 겹, 5 별, 6 매화) */
function renderPetals(shape: number): ReactNode {
  switch (shape) {
    case 0:
      return repeatAround(4, () => (
        <>
          <circle cx="50" cy="26" r="17" {...PETAL_PROPS} />
          <path d="M50 34 V18" className="stroke-(--flower-inner)" strokeWidth="3" strokeLinecap="round" />
        </>
      ));
    case 1:
      return repeatAround(8, () => (
        <>
          <path d="M50 50 L58 22 L50 6 L42 22Z" {...PETAL_PROPS} />
          <path d="M50 34 V16" className="stroke-(--flower-inner)" strokeWidth="3" strokeLinecap="round" />
        </>
      ));
    case 2:
      return (
        <>
          {repeatAround(8, () => (
            <ellipse cx="50" cy="26" rx="11" ry="19" {...PETAL_PROPS} />
          ))}
          {repeatAround(8, () => (
            <ellipse cx="50" cy="30" rx="4" ry="11" className="fill-(--flower-inner)" />
          ))}
        </>
      );
    case 3:
      return repeatAround(
        4,
        () => (
          <>
            <path d="M50 50 C30 44 30 8 50 8 C70 8 70 44 50 50Z" {...PETAL_PROPS} />
            <path d="M50 40 C45 30 45 20 50 16 C55 20 55 30 50 40Z" className="fill-(--flower-inner)" />
          </>
        ),
        45,
      );
    case 4:
      return (
        <>
          {repeatAround(8, () => (
            <ellipse cx="50" cy="24" rx="12" ry="20" {...INNER_OUTLINED_PROPS} />
          ))}
          {repeatAround(
            8,
            () => <ellipse cx="50" cy="30" rx="8" ry="14" {...PETAL_PROPS} />,
            22.5,
          )}
        </>
      );
    case 5:
      return (
        <>
          {repeatAround(4, () => (
            <path d="M50 50 C60 36 58 18 50 5 C42 18 40 36 50 50Z" {...PETAL_PROPS} />
          ))}
          {repeatAround(
            4,
            () => <path d="M50 50 C56 42 55 32 50 24 C45 32 44 42 50 50Z" {...INNER_OUTLINED_PROPS} />,
            45,
          )}
        </>
      );
    default:
      return (
        <>
          {repeatAround(10, () => (
            <circle cx="50" cy="20" r="13" {...PETAL_PROPS} />
          ))}
          <circle cx="50" cy="50" r="24" {...INNER_OUTLINED_PROPS} />
          {repeatAround(12, () => (
            <path d="M50 36 V28" className="stroke-(--flower-petal)" strokeWidth="3" strokeLinecap="round" />
          ))}
        </>
      );
  }
}

/** 꽃 모양·색 번호 결정: 장소 순서가 있으면 순서대로(한 영상 안에서 겹치지 않음), 없으면 장소 키 해시 */
function resolveFlowerLook(placeKey: string, variantNumber?: number) {
  if (variantNumber !== undefined) {
    return {
      colorSetNumber: variantNumber % FLOWER_COLOR_SET_COUNT,
      shape: (variantNumber * 5 + Math.floor(variantNumber / FLOWER_COLOR_SET_COUNT)) % FLOWER_SHAPE_COUNT,
    };
  }
  const hash = hashKey(placeKey);
  return {
    colorSetNumber: hash % FLOWER_COLOR_SET_COUNT,
    shape: Math.floor(hash / FLOWER_COLOR_SET_COUNT) % FLOWER_SHAPE_COUNT,
  };
}

/** 그 장소 꽃의 꽃잎 색 (막대·표식이 꽃과 같은 색을 쓰도록) */
export function toPlaceColorVariable(placeKey: string, variantNumber?: number): string {
  return `var(--seoulit-flower-${resolveFlowerLook(placeKey, variantNumber).colorSetNumber}-petal)`;
}

interface PlaceFlowerProps {
  // 장소를 구분하는 값 (같은 값이면 어디서나 같은 꽃)
  placeKey: string;
  // 한 화면 안 장소 순서 (주면 서로 다른 꽃이 보장됨)
  variantNumber?: number;
  sizePixels?: number;
}

/** 장소 꽃: 장소 키 > 고유한 전통 꽃 문양 (모양 7종 x 색 8조합) */
export function PlaceFlower({ placeKey, variantNumber, sizePixels = 40 }: PlaceFlowerProps) {
  const { colorSetNumber, shape } = resolveFlowerLook(placeKey, variantNumber);
  const colorVariables = {
    "--flower-petal": `var(--seoulit-flower-${colorSetNumber}-petal)`,
    "--flower-inner": `var(--seoulit-flower-${colorSetNumber}-inner)`,
    "--flower-center": `var(--seoulit-flower-${colorSetNumber}-center)`,
  } as CSSProperties;
  return (
    <svg
      viewBox="0 0 100 100"
      width={sizePixels}
      height={sizePixels}
      aria-hidden
      className="shrink-0"
      style={colorVariables}
    >
      {renderPetals(shape)}
      <circle cx="50" cy="50" r={shape === 6 ? 8 : 9} {...CENTER_PROPS} />
    </svg>
  );
}
