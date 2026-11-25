import { Card } from "@/design/components/Card";
import { SkeletonBlock } from "@/design/components/Skeleton";

interface ResultSkeletonProps {
  label: string;
}

// 결과 자리 표시 카드 수
const SKELETON_CARD_COUNT = 3;

/** 결과 자리 표시: 카드 3장 뼈대 (분석 대기 중) */
export function ResultSkeleton({ label }: ResultSkeletonProps) {
  return (
    <>
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, cardIndex) => (
        <Card key={cardIndex} entranceOrder={cardIndex}>
          <SkeletonBlock label={label} lineCount={cardIndex === 0 ? 2 : 4} />
        </Card>
      ))}
    </>
  );
}
