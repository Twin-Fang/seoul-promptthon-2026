import type { ReactNode } from "react";
import type { RemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { Card } from "@/design/components/Card";
import { InlineStatus } from "@/design/components/InlineStatus";
import { SectionHeading } from "@/design/components/SectionHeading";
import { SkeletonBlock } from "@/design/components/Skeleton";
import { joinClassNames } from "@/design/joinClassNames";
import { isFeatureNotReady, toDashboardErrorText } from "./dashboardLabels";

interface DashboardSectionProps<Data> {
  // 보조 내비 앵커 id
  sectionId?: string;
  // 제목 위 작은 대문자 줄 (주간 등)
  eyebrow?: string;
  title: string;
  description?: string;
  // 제목 오른쪽 행동
  action?: ReactNode;
  resource: RemoteResource<Data>;
  // 기능이 아직 없는 응답(404)은 오류 대신 "준비 중" 한 줄
  isOptionalFeature?: boolean;
  children: (data: Data) => ReactNode;
}

/**
 * 대시보드 구역 카드: 제목 + 자료 상태별 본문
 * 처음 불러오는 중 뼈대, 실패 시 이 구역만 다시 시도 한 줄, 다시 불러오는 중·실패해도 마지막 값 유지
 */
export function DashboardSection<Data>({
  sectionId,
  eyebrow,
  title,
  description,
  action,
  resource,
  isOptionalFeature = false,
  children,
}: DashboardSectionProps<Data>) {
  const { data, error, isFetching, reload } = resource;
  const retryButton = (
    <Button variant="outline" size="small" onClick={reload}>
      다시 시도
    </Button>
  );
  const isNotReady =
    isOptionalFeature && error !== null && isFeatureNotReady(error);

  return (
    <Card id={sectionId}>
      <div className="flex flex-col gap-6">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          action={action}
        />
        {data === null && error === null && (
          <SkeletonBlock label={`${title} 불러오는 중`} />
        )}
        {error !== null &&
          (isNotReady ? (
            <InlineStatus tone="info" isMuted>
              준비 중
            </InlineStatus>
          ) : (
            <InlineStatus tone="danger" action={retryButton}>
              {data === null
                ? "불러오지 못했습니다"
                : "최신 값을 불러오지 못해 이전 값을 보여 줍니다"}{" "}
              ·{" "}
              <span className="text-text-muted">
                {toDashboardErrorText(error)}
              </span>
            </InlineStatus>
          ))}
        {data !== null && (
          <div
            className={joinClassNames(
              "transition-opacity duration-(--seoulit-duration-base)",
              isFetching && "opacity-60",
            )}
          >
            {children(data)}
          </div>
        )}
      </div>
    </Card>
  );
}
