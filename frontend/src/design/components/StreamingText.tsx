import type { CSSProperties } from "react";
import { CountUpText } from "./CountUpText";

interface StreamingTextProps {
  text: string;
}

/** 글이 왼쪽에서 오른쪽으로 흐르며 나타남: 어절 단위 span, 시작 시각 = 앞 글자 수 x 글자 간격 (글 속 숫자는 올라가며 보임) */
export function StreamingText({ text }: StreamingTextProps) {
  // 조각(어절·공백)마다 앞쪽 글자 수 누적
  const pieces = text.split(/(\s+)/).filter((piece) => piece !== "");
  const precedingCharCounts = pieces.reduce<number[]>(
    (counts, _piece, pieceIndex) => [
      ...counts,
      pieceIndex === 0 ? 0 : counts[pieceIndex - 1] + Array.from(pieces[pieceIndex - 1]).length,
    ],
    [],
  );
  return (
    <>
      {pieces.map((piece, pieceIndex) => {
        if (/^\s+$/.test(piece)) return piece;
        const style = { "--seoulit-stream-char-offset": precedingCharCounts[pieceIndex] } as CSSProperties;
        return (
          <span key={pieceIndex} style={style} className="seoulit-stream-word">
            <CountUpText text={piece} />
          </span>
        );
      })}
    </>
  );
}
