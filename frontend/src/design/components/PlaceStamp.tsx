import type { CSSProperties } from "react";
import { joinClassNames } from "../joinClassNames";

// verified 공식 확인(초록), missing 데이터에 없음(주홍), brand 서비스 도장(주홍), neutral 예시·중립(보조색), blank 찍지 않은 자리(점선)
export type PlaceStampTone =
  | "verified"
  | "missing"
  | "brand"
  | "neutral"
  | "blank";
// 지름: small 6.5rem, medium 10.5rem, large 12.5rem
export type PlaceStampSize = "small" | "medium" | "large";

interface PlaceStampProps {
  tone: PlaceStampTone;
  size?: PlaceStampSize;
  // 위 줄: 자치구·분류 (작은 대문자)
  topLabel?: string;
  // 가운데: 장소 이름 (명조)
  name?: string;
  // 아래 줄: 상태 한 줄
  statusText?: string;
  // 기울기 (도, 음수는 왼쪽)
  rotationDegrees?: number;
  // 나타날 때 누르는 움직임
  isPressed?: boolean;
  // 여러 도장이 차례로 찍히는 순서 (0부터)
  pressOrder?: number;
  className?: string;
}

// 이름 글자 폭 어림값: 한글·한자는 2, 그 밖은 1 (1 = 글자 크기의 0.58배)
const WIDE_CHARACTER_PATTERN = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af]/;
const CHARACTER_WIDTH_RATIO = 0.58;
// 원 안에서 이름 한 줄이 쓸 수 있는 폭 (도장 글자 크기 기준 em)
const NAME_LINE_WIDTH_EM = 7.3;
// 이름 글자 크기 범위 (em): 가장 긴 낱말이 한 줄에 들어가도록 이 안에서 정함
const MINIMUM_NAME_SIZE_EM = 0.8;
const MAXIMUM_NAME_SIZE_EM = 1.85;
// 이름 전체가 이보다 길면(세 줄을 넘김) 글자 크기 상한을 낮춤
const LONG_NAME_WIDTH = 24;
const LONG_NAME_MAXIMUM_SIZE_EM = 1.05;

function measureTextWidth(text: string): number {
  return Array.from(text).reduce(
    (width, character) =>
      width + (WIDE_CHARACTER_PATTERN.test(character) ? 2 : 1),
    0,
  );
}

/** 장소 이름 > 글자 크기(em): 가장 긴 낱말이 원 안 한 줄에 들어가는 크기 */
function toNameSizeEm(name: string): number {
  const widestWordWidth = Math.max(...name.split(/\s+/).map(measureTextWidth), 1);
  const fittingSizeEm =
    NAME_LINE_WIDTH_EM / (CHARACTER_WIDTH_RATIO * widestWordWidth);
  const maximumSizeEm =
    measureTextWidth(name) > LONG_NAME_WIDTH
      ? LONG_NAME_MAXIMUM_SIZE_EM
      : MAXIMUM_NAME_SIZE_EM;
  return Math.max(MINIMUM_NAME_SIZE_EM, Math.min(maximumSizeEm, fittingSizeEm));
}

/** 장소 도장: 이중 원, 위 작은 대문자(자치구·분류), 가운데 명조 이름, 아래 상태 한 줄 (모양은 stamp.css) */
export function PlaceStamp({
  tone,
  size = "medium",
  topLabel,
  name,
  statusText,
  rotationDegrees = -6,
  isPressed = false,
  pressOrder,
  className,
}: PlaceStampProps) {
  const hasText = Boolean(topLabel || name || statusText);
  return (
    <div
      // 글자가 없는 도장은 장식 (빈 상태)
      aria-hidden={hasText ? undefined : true}
      data-tone={tone}
      data-size={size}
      data-pressed={isPressed}
      style={
        {
          "--seoulit-stamp-rotation": `${rotationDegrees}deg`,
          ...(name
            ? { "--seoulit-stamp-name-size": `${toNameSizeEm(name).toFixed(2)}em` }
            : {}),
          ...(pressOrder === undefined
            ? {}
            : { "--seoulit-stagger-order": pressOrder }),
        } as CSSProperties
      }
      className={joinClassNames(
        "seoulit-stamp",
        pressOrder !== undefined && "seoulit-stagger",
        className,
      )}
    >
      {topLabel && <span className="seoulit-stamp-top">{topLabel}</span>}
      {name && <span className="seoulit-stamp-name">{name}</span>}
      {statusText && <span className="seoulit-stamp-status">{statusText}</span>}
    </div>
  );
}
