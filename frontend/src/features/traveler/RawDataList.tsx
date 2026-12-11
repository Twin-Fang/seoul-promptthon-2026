import { toRawDataRows } from "@/core/toRawDataRows";
import { Collapsible } from "@/design/components/Collapsible";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

/** "전체 데이터": 응답 원본을 접힌 목록으로 (값이 없으면 그리지 않음) */
export function RawDataList({ data, messages }: { data: unknown; messages: TravelerMessages }) {
  const rows = toRawDataRows(data);
  if (rows.length === 0) return null;
  return (
    <Collapsible summary={getPlaceFactMessages(messages.uiLanguage).allDataTitle}>
      <dl className="flex flex-col divide-y divide-border pt-2">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-col gap-0.5 py-1.5 text-xs">
            <dt className="break-all text-text-muted">{row.label}</dt>
            <dd className="min-w-0 break-all whitespace-pre-line text-text">{row.valueText}</dd>
          </div>
        ))}
      </dl>
    </Collapsible>
  );
}
