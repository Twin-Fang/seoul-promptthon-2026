"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

interface FittingPlaceholder {
  placeholder: string;
  // 칸 폭을 재기 전(서버 렌더·첫 수화)에는 false: 문구를 투명하게 두어 바뀌는 모습이 안 보이게
  isMeasured: boolean;
}

/** 안내 문구 고르기: 긴 문구가 입력 안쪽 폭에 들어가면 긴 문구, 아니면 짧은 문구 (폭·언어가 바뀔 때마다 다시 잼) */
export function useFittingPlaceholder(
  inputRef: RefObject<HTMLInputElement | null>,
  longPlaceholder: string,
  shortPlaceholder: string,
): FittingPlaceholder {
  // null: 아직 재지 않음
  const [isLongFitting, setIsLongFitting] = useState<boolean | null>(null);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (input === null) {
      return;
    }
    const canvasContext = document.createElement("canvas").getContext("2d");
    const measureFitting = () => {
      if (canvasContext === null) {
        setIsLongFitting(false);
        return;
      }
      const style = window.getComputedStyle(input);
      canvasContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const innerWidthPixels =
        input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setIsLongFitting(canvasContext.measureText(longPlaceholder).width <= innerWidthPixels);
    };
    measureFitting();
    const resizeObserver = new ResizeObserver(measureFitting);
    resizeObserver.observe(input);
    // 글꼴이 늦게 들어와도 다시 잼
    void document.fonts.ready.then(measureFitting);
    return () => resizeObserver.disconnect();
  }, [inputRef, longPlaceholder]);

  return {
    placeholder: isLongFitting === false ? shortPlaceholder : longPlaceholder,
    isMeasured: isLongFitting !== null,
  };
}
