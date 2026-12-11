"use client";

import { useState } from "react";
import { useHasMounted } from "@/core/useHasMounted";
import { SharedResultPage } from "./SharedResultPage";
import { TravelerPage } from "./TravelerPage";
import { readStoredAnalysis } from "./useAnalysisRunner";

/** 이 탭에서 만든 결과인지 1회 판정 > 여행자 화면(검색 줄, 코스 포함) | 읽기 전용 화면 */
function MountedResultRoute({ shareId }: { shareId: string }) {
  // 처음 값 고정: "새로 찾기"가 보관 결과를 지워도 화면이 바뀌지 않게
  const [isOwnResult] = useState(() => readStoredAnalysis(shareId) !== null);
  return isOwnResult ? <TravelerPage /> : <SharedResultPage shareId={shareId} />;
}

/** 분석 결과 주소(/r/{shareId}): 새로고침한 본인과 링크를 받은 사람 모두 같은 결과 */
export function ResultRoute({ shareId }: { shareId: string }) {
  const hasMounted = useHasMounted();
  // 서버 렌더·첫 수화: 브라우저 저장소를 읽기 전이라 읽기 전용 화면의 틀
  return hasMounted ? (
    <MountedResultRoute key={shareId} shareId={shareId} />
  ) : (
    <SharedResultPage shareId={shareId} />
  );
}
