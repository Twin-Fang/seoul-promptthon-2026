"use client";

import { Icon } from "@/design/components/Icon";
import { Reveal } from "@/design/components/Reveal";
import { joinClassNames } from "@/design/joinClassNames";
import { trackPointer } from "@/design/trackPointer";
import type { LandingMessages } from "@/i18n/LandingMessages";
import { publicDataSources } from "./publicDataSources";
import { useTicker } from "./useTicker";

// 넓은 화면의 열 수 (같은 줄 카드가 차례로 떠오름)
const COLUMN_COUNT = 4;
// 다음 데이터를 확인하는 간격 (밀리초)
const CHECK_INTERVAL_MILLISECONDS = 900;

/** 사용 중인 공공데이터 카드: 흰 원 아이콘 > 이름 > 설명, 보이는 동안 한 장씩 차례로 확인하듯 강조 */
export function PublicDataSection({ messages }: { messages: LandingMessages }) {
  const { elementRef, tickIndex, isStill } =
    useTicker<HTMLUListElement>(CHECK_INTERVAL_MILLISECONDS);
  const checkingIndex = isStill ? -1 : tickIndex % publicDataSources.length;

  return (
    <section className="mx-auto flex w-full max-w-gallery flex-col gap-12 px-4 py-24 sm:px-6 2xl:gap-20 2xl:px-0 2xl:pt-102.5 2xl:pb-32">
      <Reveal className="flex flex-col items-center gap-4 text-center 2xl:gap-5.5">
        <h2 className="text-title leading-[1.1] tracking-tight sm:text-heading">
          {messages.publicDataTitle(publicDataSources.length)}
        </h2>
        <p className="text-lg text-text-muted 2xl:text-subtitle 2xl:text-text-faint">{messages.publicDataLead}</p>
      </Reveal>
      <ul ref={elementRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {publicDataSources.map(({ sourceId, iconName }, sourceIndex) => {
          const item = messages.publicDataItems[sourceId];
          const isChecking = sourceIndex === checkingIndex;
          return (
            <li key={sourceId}>
              <Reveal order={sourceIndex % COLUMN_COUNT} className="h-full">
                <div
                  onPointerMove={trackPointer}
                  style={{ ["--seoulit-spot-color" as string]: "var(--color-tag-teal)" }}
                  className={joinClassNames(
                    "seoulit-spotlight group flex h-full min-h-54 flex-col items-start gap-4 overflow-hidden rounded-tile bg-surface-muted p-8 transition-all duration-(--seoulit-duration-slow) ease-spring hover:-translate-y-2 hover:shadow-float 2xl:p-10",
                    isChecking && "-translate-y-2",
                  )}
                >
                  <span className="relative flex size-14 shrink-0">
                    {isChecking && (
                      <span className="absolute inset-0 animate-ripple rounded-full bg-tag-teal" />
                    )}
                    <span
                      className={joinClassNames(
                        "relative flex size-14 items-center justify-center rounded-full transition-all duration-(--seoulit-duration-slow) ease-spring group-hover:scale-125 group-hover:-rotate-12 group-hover:bg-tag-teal group-hover:text-on-photo",
                        isChecking ? "scale-110 bg-tag-teal text-on-photo" : "bg-surface text-tag-teal",
                      )}
                    >
                      <Icon name={isChecking ? "check" : iconName} className="size-7" />
                    </span>
                  </span>
                  <h3 className="text-lead leading-none tracking-tight transition-transform duration-(--seoulit-duration-base) ease-spring group-hover:translate-x-1 2xl:text-title">{item.name}</h3>
                  <p className="text-base leading-none text-text-muted transition-all duration-(--seoulit-duration-base) ease-spring group-hover:translate-x-1 group-hover:text-text 2xl:text-subtitle 2xl:text-text-subtle">{item.description}</p>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
