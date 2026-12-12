import { CountUpNumber } from "./CountUpNumber";

// 정수만: 쉼표 묶음(6,812) 또는 일반 정수, 연도("2026년")·소수·날짜·시각 속 숫자는 제외
const COUNTABLE_NUMBER_PATTERN =
  /(?<![\d,.\-:])(?:\d{1,3}(?:,\d{3})+|\d+)(?![\d,]|[-.:]\d|년)/g;

function formatCountedNumber(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

interface CountUpTextProps {
  text: string;
}

/** 글 속 정수는 0에서 올라가며 표시 (연도·소수·날짜는 그대로, 끝 값은 원문과 같음) */
export function CountUpText({ text }: CountUpTextProps) {
  const pieces: Array<string | number> = [];
  let lastEnd = 0;
  for (const match of text.matchAll(COUNTABLE_NUMBER_PATTERN)) {
    pieces.push(text.slice(lastEnd, match.index));
    pieces.push(Number(match[0].replaceAll(",", "")));
    lastEnd = match.index + match[0].length;
  }
  pieces.push(text.slice(lastEnd));
  return (
    <>
      {pieces.map((piece, order) =>
        typeof piece === "number" ? (
          <CountUpNumber key={order} value={piece} formatValue={formatCountedNumber} />
        ) : (
          piece
        ),
      )}
    </>
  );
}
