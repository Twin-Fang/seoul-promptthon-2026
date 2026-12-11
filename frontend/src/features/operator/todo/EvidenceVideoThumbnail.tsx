"use client";

import { useState } from "react";
import { toYouTubeVideoId } from "@/core/youtubeVideoId";
import { Icon } from "@/design/components/Icon";
import { toYouTubeThumbnailUrl } from "@/features/traveler/toPlaceShortsRequest";

/** 근거 영상 썸네일: 주소에서 뽑은 영상 id 의 유튜브 썸네일, 주소가 없거나 id 를 못 뽑거나 불러오기 실패면 재생 표식 */
export function EvidenceVideoThumbnail({ videoUrl }: { videoUrl: string | null }) {
  const videoId = toYouTubeVideoId(videoUrl);
  const [failedVideoId, setFailedVideoId] = useState<string | null>(null);
  const isThumbnailShown = videoId !== null && videoId !== failedVideoId;
  return (
    <span
      aria-hidden
      className="relative grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-control bg-inverse text-on-inverse"
    >
      {isThumbnailShown ? (
        // eslint-disable-next-line @next/next/no-img-element -- 유튜브 썸네일은 원본 주소 그대로 표시 (CSP img-src 에 i.ytimg.com 허용)
        <img
          src={toYouTubeThumbnailUrl(videoId)}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedVideoId(videoId)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <Icon name="play" className="size-3.5" />
      )}
    </span>
  );
}
