import { useEffect, useRef, useState } from "react";

/** 한 번 켜지면 최소 시간 동안 true 유지 */
export function useMinimumDuration(isActive: boolean, minimumMilliseconds: number): boolean {
  const [isHeld, setIsHeld] = useState(isActive);
  const startedAtRef = useRef<number | null>(null);
  if (isActive && !isHeld) {
    setIsHeld(true);
  }

  useEffect(() => {
    if (isActive) {
      startedAtRef.current ??= Date.now();
      return;
    }
    if (!isHeld) {
      return;
    }
    const elapsedMilliseconds = Date.now() - (startedAtRef.current ?? 0);
    const timerId = window.setTimeout(
      () => {
        startedAtRef.current = null;
        setIsHeld(false);
      },
      Math.max(minimumMilliseconds - elapsedMilliseconds, 0),
    );
    return () => window.clearTimeout(timerId);
  }, [isActive, isHeld, minimumMilliseconds]);

  return isActive || isHeld;
}
