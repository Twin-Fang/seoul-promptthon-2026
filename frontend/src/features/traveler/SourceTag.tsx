import { Icon, type IconName } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

const ICON_NAME_BY_SOURCE: Record<string, IconName> = {
  tourApi: "landmark",
  seoulCulturalEvent: "ticket",
  seoulReservation: "check",
  visitSeoul: "seoul",
};

/** 데이터 출처 태그 (옅은 회색, 모르는 출처면 표시 안 함) */
export function SourceTag({
  source,
  messages,
  appearance = "outlined",
}: {
  source: string | null | undefined;
  messages: TravelerMessages;
  // chip: 장소 카드의 회색 알약 (아이콘 없음), plainOutlined: 상세 창의 테두리 알약 (아이콘 없음)
  appearance?: "outlined" | "chip" | "plainOutlined";
}) {
  const sourceName = source ? getResultMessages(messages.uiLanguage).sourceNameBySource[source] : undefined;
  if (!sourceName) {
    return null;
  }
  if (appearance === "chip") {
    return <span className="flex h-6 w-fit items-center rounded-full bg-text/5 px-3 text-xs text-text-subtle">{sourceName}</span>;
  }
  if (appearance === "plainOutlined") {
    return <span className="flex h-6 w-fit items-center rounded-full border border-border px-3 text-xs text-text-subtle">{sourceName}</span>;
  }
  return (
    <span className="flex w-fit items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs text-text-subtle">
      <Icon name={ICON_NAME_BY_SOURCE[source ?? ""] ?? "info"} className="size-3.5" />
      {sourceName}
    </span>
  );
}
