import { Icon } from "@/design/components/Icon";
import type { SafetyCard, SafetyTone } from "./toSafetyCards";

// 상태별 원형 아이콘 면과 카드 면 (위험은 옅은 분홍 면)
const TONE_STYLE: Record<SafetyTone, { circleClassName: string; cardClassName: string }> = {
  ok: { circleClassName: "bg-tag-teal", cardClassName: "bg-surface-muted" },
  caution: { circleClassName: "bg-caution", cardClassName: "bg-surface-muted" },
  danger: { circleClassName: "bg-brand", cardClassName: "bg-brand/5" },
};

/** 편의와 안전 카드 격자: 상태 원 > 종류 라벨, 이름, 거리, 출처 (시안 576x180, 모서리 20, 여백 24, 간격 16) */
export function SafetyCardGrid({ cards }: { cards: SafetyCard[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, cardIndex) => (
        <li
          key={`${card.kindLabel}-${card.title}-${cardIndex}`}
          className={`flex min-h-45 items-start gap-4 rounded-field p-6 ${TONE_STYLE[card.tone].cardClassName}`}
        >
          <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-on-photo ${TONE_STYLE[card.tone].circleClassName}`}>
            <Icon name={card.tone === "ok" ? "check" : "exclamation"} className="size-4.75" />
          </span>
          <div className="flex min-h-full min-w-0 flex-1 flex-col self-stretch">
            <p className="text-lg leading-none font-medium tracking-compact text-text-subtitle">{card.kindLabel}</p>
            <p className="mt-2 font-display text-subhead font-bold tracking-heading break-words text-text">{card.title}</p>
            <p className="mt-3.5 -mb-0.5 text-lg leading-5.5 font-medium tracking-compact break-words text-text">{card.detailText}</p>
            {card.infoLines.map((line) => (
              <p key={line} className="mt-1.5 text-base break-words text-text-muted">{line}</p>
            ))}
            <p className="mt-auto -mb-0.5 pt-3.5 text-base leading-5 tracking-compact text-text-subtitle">{card.sourceText}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
