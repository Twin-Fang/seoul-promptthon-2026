import type { RefObject } from "react";

interface TimelineVideoPlayerProps {
  videoId: string;
  title: string;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  onPlayerLoaded: () => void;
}

/** 영상 플레이어: YouTube 임베드 (세로 영상 비율) */
export function TimelineVideoPlayer({
  videoId,
  title,
  iframeRef,
  onPlayerLoaded,
}: TimelineVideoPlayerProps) {
  const playerQuery = new URLSearchParams({
    enablejsapi: "1",
    playsinline: "1",
    rel: "0",
    origin: window.location.origin,
  });
  return (
    <div className="mx-auto aspect-9/16 w-full max-w-80 overflow-hidden border border-border bg-inverse">
      <iframe
        ref={iframeRef}
        title={title}
        src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${playerQuery.toString()}`}
        allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        onLoad={onPlayerLoaded}
        className="size-full"
      />
    </div>
  );
}
