"use client";

import { useEffect, useState } from "react";
import { Card } from "@/design/components/Card";
import { joinClassNames } from "@/design/joinClassNames";
import type { VideoTimelineMessages } from "@/i18n/VideoTimelineMessages";

// 한 장을 읽을 시간
const FACT_INTERVAL_MILLISECONDS = 5_000;

/** 분석 대기 중에 넘겨 보는 서울 이야기 (점을 누르면 그 장부터 다시) */
export function SeoulFactsCarousel({
  messages,
}: {
  messages: VideoTimelineMessages;
}) {
  const [factIndex, setFactIndex] = useState(0);
  const factCount = messages.seoulFacts.length;

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setFactIndex((factIndex + 1) % factCount);
    }, FACT_INTERVAL_MILLISECONDS);
    return () => window.clearTimeout(timerId);
  }, [factIndex, factCount]);

  return (
    <Card>
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="label-caps text-text-muted">{messages.seoulFactsTitle}</h2>
        <p
          key={factIndex}
          className="flex min-h-16 animate-rise items-center font-display text-title text-balance text-text"
        >
          {messages.seoulFacts[factIndex]}
        </p>
        <div className="flex justify-center">
          {messages.seoulFacts.map((fact, dotIndex) => (
            <button
              key={fact}
              type="button"
              aria-label={messages.formatSeoulFactButton(dotIndex + 1)}
              aria-current={dotIndex === factIndex}
              onClick={() => setFactIndex(dotIndex)}
              className="flex size-6 items-center justify-center"
            >
              <span
                className={joinClassNames(
                  "size-2 rounded-full",
                  dotIndex === factIndex ? "bg-accent" : "bg-border-strong",
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
