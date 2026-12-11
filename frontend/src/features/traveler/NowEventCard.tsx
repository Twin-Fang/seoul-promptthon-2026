import { Icon } from "@/design/components/Icon";
import { scrollToSectionWithoutHash } from "@/core/resultAddress";
import type { ResultMessages } from "@/i18n/ResultMessages";
import { NOW_CARD_CLASS_NAME, NowCardLabel } from "./NowCard";
import { toResultAnchorId } from "./resultSectionIds";
import type { NowEvent } from "./toNowEvents";

interface NowEventCardProps {
  eventCount: number;
  events: NowEvent[];
  resultMessages: ResultMessages;
}

/** 주변 행사 카드: 개수 > 대표 행사 1~2개(제목, 기간·무료) > 행사·문화 구역 이동 (누르면 그 구역으로) */
export function NowEventCard({ eventCount, events, resultMessages }: NowEventCardProps) {
  const eventsAnchorId = toResultAnchorId("events");
  return (
    <a
      href={`#${eventsAnchorId}`}
      onClick={(event) => scrollToSectionWithoutHash(event, eventsAnchorId)}
      className={`${NOW_CARD_CLASS_NAME} group transition-colors hover:bg-surface-strong`}
    >
      <NowCardLabel iconName="sparkles" iconSizeClassName="h-4.75 w-6.25" label={resultMessages.nearbyEventLabel} />
      <p className="mt-4 text-feature leading-8 font-bold tracking-heading break-keep text-text tabular-nums">
        {resultMessages.formatEventCount(eventCount)}
      </p>
      {events.length > 0 && (
        <ul className="mt-3 flex w-full flex-col gap-2.5">
          {events.map((nowEvent) => {
            const metaText = [nowEvent.period, nowEvent.isFree ? resultMessages.freeText : null].filter(Boolean).join(" · ");
            return (
              <li key={`${nowEvent.title}:${nowEvent.period}`} className="min-w-0">
                <p className="line-clamp-1 text-lg leading-5.5 font-medium tracking-compact text-text" title={nowEvent.title}>
                  {nowEvent.title}
                </p>
                {metaText && <p className="mt-0.5 text-sm leading-5 tracking-compact text-text-subtitle">{metaText}</p>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-auto flex items-center gap-1 pt-3.5 text-base leading-5 tracking-compact text-text-subtitle transition-colors group-hover:text-text">
        {resultMessages.viewAllEventsText}
        <Icon name="chevronRight" className="h-3.5 w-3.5" />
      </p>
    </a>
  );
}
