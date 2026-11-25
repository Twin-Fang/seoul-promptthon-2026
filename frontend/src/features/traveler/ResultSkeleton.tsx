import { Card } from "@/design/components/Card";
import { PlaceStamp } from "@/design/components/PlaceStamp";
import { SkeletonBlock } from "@/design/components/Skeleton";

interface ResultSkeletonProps {
  label: string;
}

// 결과 자리 표시 카드 수
const SKELETON_CARD_COUNT = 3;

/** 결과 자리 표시: 아직 찍지 않은 도장 자리 + 뼈대 카드 3장 (분석 대기 중) */
export function ResultSkeleton({ label }: ResultSkeletonProps) {
  return (
    <>
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, cardIndex) => (
        <Card key={cardIndex} entranceOrder={cardIndex}>
          <div className="flex items-center gap-6">
            <PlaceStamp tone="blank" size="small" />
            <div className="min-w-0 flex-1">
              <SkeletonBlock label={label} lineCount={cardIndex === 0 ? 2 : 3} />
            </div>
          </div>
        </Card>
      ))}
    </>
  );
}
