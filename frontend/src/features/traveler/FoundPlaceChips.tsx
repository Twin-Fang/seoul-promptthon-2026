import Image from "next/image";
import type { WaitingMessages } from "@/i18n/WaitingMessages";
import type { FoundPlaceChip } from "./toFoundPlaceChips";

interface FoundPlaceChipsProps {
  chips: FoundPlaceChip[];
  // 아직 찾는 중이면 끝에 빈 칩이 반짝임
  isWaitingForMore: boolean;
  messages: WaitingMessages;
}

/** 지금까지 찾은 곳: 칩이 생길 때마다 떠오름 (이미 있던 칩은 key 가 같아 다시 움직이지 않음) */
export function FoundPlaceChips({ chips, isWaitingForMore, messages }: FoundPlaceChipsProps) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="text-base font-bold">
        {messages.foundTitle}
        <span className="ml-1 text-accent tabular-nums">{chips.length}</span>
      </h3>
      <ul className="flex min-h-10 flex-wrap gap-2">
        {chips.map((chip) => (
          <li
            key={chip.key}
            className="flex animate-rise items-center gap-2 rounded-full bg-surface-muted py-2 pr-3.5 pl-2.5 text-sm font-semibold"
          >
            <Image src="/home/flower-emblem.png" alt="" width={18} height={18} unoptimized />
            {chip.name}
            {chip.isFromScene && (
              <span className="text-xs font-bold text-accent">{messages.fromSceneBadge}</span>
            )}
          </li>
        ))}
        {isWaitingForMore && (
          <li aria-hidden className="seoulit-skeleton h-9 w-28 rounded-full" />
        )}
      </ul>
    </section>
  );
}
