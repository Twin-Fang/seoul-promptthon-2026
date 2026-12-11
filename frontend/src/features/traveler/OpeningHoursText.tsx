import { toOpeningHoursDisplayLine, toOpeningHoursLines } from "@/core/toOpeningHoursLines";

interface OpeningHoursTextProps {
  openingHoursText: string | null | undefined;
  // 보여 줄 최대 줄 수 (없으면 전체), 넘치면 말줄임
  maximumLineCount?: number;
  className?: string;
}

/** 영업시간 표시: 항목마다 줄바꿈 (카드는 처음 몇 줄 + 말줄임, 상세는 전체) */
export function OpeningHoursText({ openingHoursText, maximumLineCount, className }: OpeningHoursTextProps) {
  const lines = toOpeningHoursLines(openingHoursText);
  if (lines.length === 0) {
    return null;
  }
  const isTruncated = maximumLineCount !== undefined && lines.length > maximumLineCount;
  const visibleLines = isTruncated ? lines.slice(0, maximumLineCount) : lines;
  return (
    <div className={className}>
      {visibleLines.map((line, lineIndex) => (
        <p key={`${line}-${lineIndex}`}>
          {toOpeningHoursDisplayLine(line)}
          {isTruncated && lineIndex === visibleLines.length - 1 ? " …" : ""}
        </p>
      ))}
    </div>
  );
}
