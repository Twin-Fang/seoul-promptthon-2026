import { joinClassNames } from "../joinClassNames";

interface SkeletonProps {
  // 높이·너비 클래스 (예: h-6 w-40)
  className?: string;
}

/** 로딩 뼈대 1칸: 흐르는 빛 */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={joinClassNames("seoulit-skeleton rounded-sm", className)}
    />
  );
}

interface SkeletonBlockProps {
  // 보조 기술에 읽어 줄 문구
  label: string;
  lineCount?: number;
}

/** 로딩 뼈대 묶음: 제목 1줄 + 본문 여러 줄 */
export function SkeletonBlock({ label, lineCount = 3 }: SkeletonBlockProps) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3">
      <Skeleton className="h-7 w-1/3" />
      {Array.from({ length: lineCount }, (_, lineIndex) => (
        <Skeleton
          key={lineIndex}
          className={lineIndex === lineCount - 1 ? "h-4 w-2/3" : "h-4 w-full"}
        />
      ))}
    </div>
  );
}
