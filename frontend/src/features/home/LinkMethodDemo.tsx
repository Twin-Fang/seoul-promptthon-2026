"use client";

import { joinClassNames } from "@/design/joinClassNames";
import { toTypingFrame } from "./toTypingFrame";
import { useTicker } from "./useTicker";

// 시연에 보여 주는 가짜 쇼츠 주소
const SAMPLE_SHORTS_URL = "https://youtube.com/shorts/S30UL1T?si=dkal1944s1";
// 한 글자 간격 (밀리초)
const TICK_MILLISECONDS = 55;
// 다 친 뒤 머무는 틱 수 (약 3.3초)
const HOLD_TICK_COUNT = 60;
// 다 친 뒤 몇 틱째에 복사 버튼이 눌리는지, 몇 틱 동안 눌려 있는지
const BUTTON_PRESS_START_TICK = 3;
const BUTTON_PRESS_END_TICK = 8;

interface LinkMethodDemoProps {
  copyChip: string;
}

/** 링크 방법 시연 (Figma 231:418 ~ 231:423): 주소 입력 > 복사 버튼 눌림 (반복, 장식), 아래는 카드 면으로 서서히 사라짐 */
export function LinkMethodDemo({ copyChip }: LinkMethodDemoProps) {
  const { elementRef, tickIndex, isStill } = useTicker<HTMLDivElement>(TICK_MILLISECONDS);
  const frame = toTypingFrame([SAMPLE_SHORTS_URL], tickIndex, HOLD_TICK_COUNT);
  // 다 친 뒤 지난 틱 수
  const ticksAfterTyping =
    (tickIndex % (SAMPLE_SHORTS_URL.length + HOLD_TICK_COUNT)) - SAMPLE_SHORTS_URL.length;
  const isTyped = isStill || frame.isComplete;
  const isButtonPressed =
    !isStill &&
    ticksAfterTyping >= BUTTON_PRESS_START_TICK &&
    ticksAfterTyping < BUTTON_PRESS_END_TICK;

  return (
    <div ref={elementRef} aria-hidden className="relative mx-auto w-5/6 2xl:w-139">
      <div className="h-56 rounded-t-field bg-surface p-5 shadow-glow sm:p-7 2xl:h-60 2xl:p-10">
        <div
          className={joinClassNames(
            "flex h-14.5 items-center gap-3 rounded-input border pr-2.5 pl-4 transition-colors duration-(--seoulit-duration-base) 2xl:pl-6",
            isTyped ? "border-brand" : "border-input-border",
          )}
        >
          {/* 길어지면 방금 친 끝부분이 보이게 오른쪽 정렬로 넘침 */}
          <span className="flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap">
            <span className="flex max-w-full justify-end overflow-hidden text-base leading-tight font-normal tracking-[-0.0556em] 2xl:text-lg">
              {isStill ? SAMPLE_SHORTS_URL : frame.visibleText}
            </span>
            {!isTyped && <span className="ml-0.5 h-5 w-0.5 shrink-0 animate-pulse-dot bg-brand" />}
          </span>
          <span
            className={joinClassNames(
              "flex h-9.5 w-13 shrink-0 items-center justify-center rounded-full border text-sm font-medium transition-all duration-(--seoulit-duration-fast) ease-spring",
              isButtonPressed ? "scale-90 border-brand bg-brand text-on-photo" : "border-input-border",
            )}
          >
            {copyChip}
          </span>
        </div>
      </div>
      {/* 판 아래쪽이 카드 면으로 녹아듦 (142) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-35.5 bg-linear-to-b from-transparent to-surface-muted" />
    </div>
  );
}
