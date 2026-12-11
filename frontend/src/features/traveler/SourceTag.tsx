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
export function SourceTag({ source, messages }: { source: string | null | undefined; messages: TravelerMessages }) {
  const sourceName = source ? getResultMessages(messages.uiLanguage).sourceNameBySource[source] : undefined;
  if (!sourceName) {
    return null;
  }
  return (
    <span className="flex w-fit items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs text-text-subtle">
      <Icon name={ICON_NAME_BY_SOURCE[source ?? ""] ?? "info"} className="size-3.5" />
      {sourceName}
    </span>
  );
}
