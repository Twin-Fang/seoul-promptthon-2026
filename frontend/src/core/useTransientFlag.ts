"use client";

import { useCallback, useEffect, useState } from "react";

/** 잠깐 켜지는 표시: 켜면 durationMilliseconds 뒤 저절로 꺼짐 (복사 완료 문구 등) */
export function useTransientFlag(
  durationMilliseconds: number,
): [boolean, (isOn: boolean) => void] {
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    if (!isOn) {
      return;
    }
    const timerId = window.setTimeout(() => setIsOn(false), durationMilliseconds);
    return () => window.clearTimeout(timerId);
  }, [isOn, durationMilliseconds]);

  const changeFlag = useCallback((nextIsOn: boolean) => setIsOn(nextIsOn), []);
  return [isOn, changeFlag];
}
