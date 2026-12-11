"use client";

import { useEffect, useRef } from "react";
import { toCountUpProgress, toEasedCountUpProgress } from "@/core/countUpProgress";
import { readMotionDurationMilliseconds } from "@/core/readMotionDurationMilliseconds";

interface CountUpNumberProps {
  value: number;
  // 숫자 > 표시 글자 (단위·자릿수 포함)
  formatValue: (value: number) => string;
}

/** 숫자 올라가기: 이전 값에서 새 값까지 부드럽게 (첫 표시는 0부터, 움직임 줄이기면 바로) */
export function CountUpNumber({ value, formatValue }: CountUpNumberProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const shownValueRef = useRef(0);
  const formatValueRef = useRef(formatValue);
  useEffect(() => {
    formatValueRef.current = formatValue;
  }, [formatValue]);

  useEffect(() => {
    const startValue = shownValueRef.current;
    const durationMilliseconds = readMotionDurationMilliseconds("slow") * 2;
    const startedAt = performance.now();
    let frameId = 0;
    const drawFrame = (now: number) => {
      // 프레임 시각이 시작보다 앞서도 0~1 안 (음수 진행도로 숫자가 뒤집히지 않게)
      const progress = toCountUpProgress(now, startedAt, durationMilliseconds);
      // 끝으로 갈수록 느려짐
      const easedProgress = toEasedCountUpProgress(progress);
      const frameValue = startValue + (value - startValue) * easedProgress;
      shownValueRef.current = frameValue;
      if (textRef.current !== null) {
        textRef.current.textContent = formatValueRef.current(
          progress === 1 ? value : frameValue,
        );
      }
      if (progress < 1) {
        frameId = requestAnimationFrame(drawFrame);
      }
    };
    frameId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  // 서버·스크립트 없는 환경에서는 최종 값 그대로
  return (
    <span ref={textRef} className="tabular-nums">
      {formatValue(value)}
    </span>
  );
}
