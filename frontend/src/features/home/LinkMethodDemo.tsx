"use client";

import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { toTypingFrame } from "./toTypingFrame";
import { useTicker } from "./useTicker";

// 시연에 보여 주는 가짜 쇼츠 주소
const SAMPLE_SHORTS_URL = "https://youtube.com/shorts/S30UL1T?si=dkal1944s1";
// 한 글자 간격 (밀리초)
const TICK_MILLISECONDS = 55;
// 다 친 뒤 머무는 틱 수 (약 3.3초: 찾는 중 > 장소 3개 등장)
const HOLD_TICK_COUNT = 60;
// 다 친 뒤 몇 틱째에 장소가 하나씩 나오는지
const FIRST_RESULT_TICK = 16;
const RESULT_GAP_TICKS = 7;

interface LinkMethodDemoProps {
  copyChip: string;
  searchingLabel: string;
  foundPlaces: string[];
}

/** 링크 방법 시연: 주소 입력 > 버튼 눌림 > 찾는 중 > 장소가 하나씩 나타남 (반복, 장식) */
export function LinkMethodDemo({ copyChip, searchingLabel, foundPlaces }: LinkMethodDemoProps) {
  const { elementRef, tickIndex, isStill } = useTicker<HTMLDivElement>(TICK_MILLISECONDS);
  const frame = toTypingFrame([SAMPLE_SHORTS_URL], tickIndex, HOLD_TICK_COUNT);
  // 다 친 뒤 지난 틱 수
  const ticksAfterTyping =
    (tickIndex % (SAMPLE_SHORTS_URL.length + HOLD_TICK_COUNT)) - SAMPLE_SHORTS_URL.length;
  const isTyped = isStill || frame.isComplete;
  const isButtonPressed = !isStill && ticksAfterTyping >= 3 && ticksAfterTyping < 8;
  const visibleResultCount = isStill
    ? foundPlaces.length
    : foundPlaces.filter(
        (_, index) => ticksAfterTyping >= FIRST_RESULT_TICK + index * RESULT_GAP_TICKS,
      ).length;

  return (
    <div ref={elementRef} aria-hidden className="mx-auto w-5/6">
      <div className="h-56 rounded-t-field bg-surface p-5 shadow-glow sm:p-7">
        <div
          className={joinClassNames(
            "flex items-center gap-3 rounded-field border py-2 pr-2 pl-4 transition-colors duration-(--seoulit-duration-base)",
            isTyped ? "border-brand" : "border-border-strong",
          )}
        >
          {/* 길어지면 방금 친 끝부분이 보이게 오른쪽 정렬로 넘침 */}
          <span className="flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap">
            <span className="flex max-w-full justify-end overflow-hidden text-base">
              {isStill ? SAMPLE_SHORTS_URL : frame.visibleText}
            </span>
            {!isTyped && <span className="ml-0.5 h-5 w-0.5 shrink-0 animate-pulse-dot bg-brand" />}
          </span>
          <span
            className={joinClassNames(
              "shrink-0 rounded-full border px-3 py-2 text-xs transition-all duration-(--seoulit-duration-fast) ease-spring",
              isButtonPressed ? "scale-90 border-brand bg-brand text-on-photo" : "border-border-strong",
            )}
          >
            {copyChip}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {isTyped && visibleResultCount === 0 && (
            <p className="flex animate-fade items-center gap-2 text-sm text-text-muted">
              <span className="size-2 animate-pulse-dot rounded-full bg-brand" />
              {searchingLabel}
            </p>
          )}
          <ul className="flex flex-wrap gap-2">
            {foundPlaces.slice(0, visibleResultCount).map((placeName) => (
              <li
                key={placeName}
                className="flex animate-rise items-center gap-1.5 rounded-full bg-surface-muted px-4 py-2 text-sm font-semibold"
              >
                <Icon name="mapPin" className="size-4 text-brand" />
                {placeName}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
