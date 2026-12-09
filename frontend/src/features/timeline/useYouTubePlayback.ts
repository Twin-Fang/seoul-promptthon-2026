"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const YOUTUBE_ORIGIN = "https://www.youtube.com";

/**
 * YouTube iframe 재생 제어: postMessage 로 지금 시각 받기(listening 신청 후 약 0.5초마다 전달), 원하는 시각으로 이동
 * 스크립트를 따로 불러오지 않음 (CSP 는 frame-src 만 허용)
 */
export function useYouTubePlayback() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [currentSeconds, setCurrentSeconds] = useState(0);

  useEffect(() => {
    const onPlayerMessageReceived = (messageEvent: MessageEvent) => {
      const isFromOurPlayer =
        messageEvent.origin === YOUTUBE_ORIGIN &&
        messageEvent.source === iframeRef.current?.contentWindow;
      if (!isFromOurPlayer || typeof messageEvent.data !== "string") {
        return;
      }
      try {
        const playerMessage = JSON.parse(messageEvent.data);
        const reportedSeconds = playerMessage?.info?.currentTime;
        if (
          playerMessage?.event === "infoDelivery" &&
          typeof reportedSeconds === "number"
        ) {
          setCurrentSeconds(reportedSeconds);
        }
      } catch {
        // 플레이어가 보내는 JSON 이 아닌 메시지는 무시
      }
    };
    window.addEventListener("message", onPlayerMessageReceived);
    return () => window.removeEventListener("message", onPlayerMessageReceived);
  }, []);

  const postToPlayer = useCallback((message: object) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify(message),
      YOUTUBE_ORIGIN,
    );
  }, []);

  // 플레이어가 뜨면 시각 알림 신청
  const onPlayerLoaded = useCallback(() => {
    postToPlayer({ event: "listening", id: 1, channel: "widget" });
  }, [postToPlayer]);

  const seekTo = useCallback(
    (seconds: number) => {
      postToPlayer({ event: "command", func: "seekTo", args: [seconds, true] });
      postToPlayer({ event: "command", func: "playVideo", args: [] });
      setCurrentSeconds(seconds);
    },
    [postToPlayer],
  );

  return { iframeRef, currentSeconds, onPlayerLoaded, seekTo };
}
