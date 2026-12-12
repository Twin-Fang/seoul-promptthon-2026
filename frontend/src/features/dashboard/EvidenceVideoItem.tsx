import type { EvidenceVideo } from "@/api/seoulitApiTypes";
import { formatCount, formatSeoulDateTime } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { Button } from "@/design/components/Button";
import { CopyButton } from "@/design/components/CopyButton";
import { ExternalLink } from "@/design/components/ExternalLink";
import { toVideoSourceBadge } from "./dashboardLabels";

interface EvidenceVideoItemProps {
  evidenceVideo: EvidenceVideo;
  // 현재 오매칭 표시 여부 (서버 값 + 이 패널에서 바꾼 값)
  isMarkedMismatch: boolean;
  // 같은 장소로 합쳐졌지만 이 영상에서는 자동 대조되지 않은 근거면 true
  isUnmatchedInThisVideo: boolean;
  isPending: boolean;
  isDisabled: boolean;
  onMismatchToggleRequested: (isMismatch: boolean) => void;
}

/** 근거 영상 1건: 출처·오매칭 배지, 제목·채널, 분석 시각, 근거 구절, 링크 복사, 오매칭 표시·해제 */
export function EvidenceVideoItem({
  evidenceVideo,
  isMarkedMismatch,
  isUnmatchedInThisVideo,
  isPending,
  isDisabled,
  onMismatchToggleRequested,
}: EvidenceVideoItemProps) {
  const sourceBadge = toVideoSourceBadge(evidenceVideo.source);
  const videoUrl = evidenceVideo.videoUrl;

  return (
    <li className="border-b border-border py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={sourceBadge.tone}>{sourceBadge.label}</Badge>
        {isMarkedMismatch && <Badge tone="alert">불일치 표시됨</Badge>}
        {isUnmatchedInThisVideo && (
          <Badge
            tone="outline"
            title="이름이 같아 이 장소의 근거로 합쳤습니다. 이 영상에서는 자동 공식 정보 대조가 되지 않았습니다."
          >
            이 영상에서는 자동 공식 정보 대조 안 됨
          </Badge>
        )}
        {evidenceVideo.viewCount !== null && (
          <span className="text-xs text-text-muted tabular-nums">
            조회 {formatCount(evidenceVideo.viewCount)}
          </span>
        )}
      </div>
      <p className="mt-2 font-semibold break-words text-text">
        <ExternalLink externalUrl={videoUrl}>
          {evidenceVideo.videoTitle ?? "제목 없음 (붙여 넣은 캡션)"}
        </ExternalLink>
      </p>
      <p className="text-xs text-text-muted">
        {evidenceVideo.channelTitle && `${evidenceVideo.channelTitle} · `}
        {evidenceVideo.analyzedAt !== null && (
          <span className="tabular-nums">
            분석 {formatSeoulDateTime(evidenceVideo.analyzedAt)}
          </span>
        )}
      </p>
      {evidenceVideo.evidence && (
        <blockquote className="mt-3 text-base break-words text-text">
          “{evidenceVideo.evidence}”
        </blockquote>
      )}
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {videoUrl !== null && (
          <CopyButton
            getTextToCopy={() => videoUrl}
            label="링크 복사"
            copiedLabel="복사됨"
          />
        )}
        <Button
          variant="outline"
          size="small"
          aria-pressed={isMarkedMismatch}
          isLoading={isPending}
          disabled={isDisabled}
          onClick={() => onMismatchToggleRequested(!isMarkedMismatch)}
        >
          {isMarkedMismatch ? "불일치 표시 해제" : "불일치 표시"}
        </Button>
      </div>
    </li>
  );
}
