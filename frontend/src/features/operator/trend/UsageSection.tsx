"use client";

import type { CSSProperties } from "react";
import { fetchProfileStatistics } from "@/api/seoulitProfileApiClient";
import { useRemoteResource } from "@/core/useRemoteResource";
import { formatPercent } from "@/core/seoulitFormatters";
import { getProfileMessages } from "@/i18n/profileMessages";
import { toUsageGroups, type UsageGroup } from "./usageGroups";

// 연령대 표시 순서 (어린 쪽부터)
const AGE_GROUP_ORDER = ["teens", "twenties", "thirties", "forties", "fifties", "sixtiesPlus"] as const;
// 나라 막대에 그리는 나라 수
const COUNTRY_LIMIT = 5;

function UsageBars({ title, groups }: { title: string; groups: UsageGroup[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="text-sm font-extrabold text-text">{title}</h3>
      <ul aria-label={title} className="flex flex-col gap-2.5">
        {groups.map((group, index) => (
          <li key={group.value} className="grid grid-cols-[4.5rem_1fr_2.5rem] items-center gap-3 text-sm">
            <span className="truncate text-text">{group.label}</span>
            <span className="h-2.5 overflow-hidden bg-border">
              <span
                aria-hidden
                style={{ width: `${group.ratio * 100}%`, "--seoulit-stagger-order": index } as CSSProperties}
                className="seoulit-stagger block h-full origin-left animate-grow-x bg-accent"
              />
            </span>
            <span className="text-right font-mono text-xs font-semibold text-text tabular-nums">{formatPercent(group.ratio)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GenderStackedBar({ title, groups }: { title: string; groups: UsageGroup[] }) {
  // 성별 구성 순서대로 잉크, 주홍, 회색
  const segmentClassNames = ["bg-text", "bg-accent", "bg-text-faint"];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="text-sm font-extrabold text-text">{title}</h3>
      <div role="img" aria-label={title} className="flex h-3.5 gap-0.5 overflow-hidden">
        {groups.map((group, index) => (
          <span
            key={group.value}
            style={{ width: `${group.ratio * 100}%` }}
            className={`${segmentClassNames[index % segmentClassNames.length]} origin-left animate-grow-x`}
          />
        ))}
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
        {groups.map((group, index) => (
          <span key={group.value} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={`size-2 rounded-full ${segmentClassNames[index % segmentClassNames.length]}`} />
            {group.label} {formatPercent(group.ratio)}
          </span>
        ))}
      </p>
    </div>
  );
}

/** 누가 쓰고 있나: 성별·연령대·나라 (값이 없거나 불러오지 못하면 이 구역을 그리지 않음) */
export function UsageSection() {
  const { data: statistics } = useRemoteResource(fetchProfileStatistics);
  if (statistics === null || statistics.totalCount === 0) {
    return null;
  }
  const messages = getProfileMessages("ko");
  const countryNames = new Intl.DisplayNames(["ko"], { type: "region" });
  const genderGroups = toUsageGroups(statistics, "gender", (value) => messages.genderNames[value] ?? value);
  const ageGroups = toUsageGroups(statistics, "ageGroup", (value) => messages.ageNames[value] ?? value, AGE_GROUP_ORDER);
  const countryGroups = toUsageGroups(statistics, "countryCode", (value) => countryNames.of(value) ?? value).slice(0, COUNTRY_LIMIT);
  if (genderGroups.length + ageGroups.length + countryGroups.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="usage-title" className="flex flex-col gap-5 rounded-notice border border-border bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="usage-title" className="text-base font-extrabold text-text">누가 쓰고 있나</h2>
        <p className="text-xs text-text-muted">
          동의한 익명 입력 {statistics.totalCount}건 · 사람 수가 아니라 제출 건수, {statistics.minimumGroupSize}건 미만은 숨김
        </p>
      </div>
      <div className="grid gap-8 md:grid-cols-3">
        {genderGroups.length > 0 && <GenderStackedBar title={messages.genderLabel} groups={genderGroups} />}
        {ageGroups.length > 0 && <UsageBars title={messages.ageLabel} groups={ageGroups} />}
        {countryGroups.length > 0 && <UsageBars title={messages.countryLabel} groups={countryGroups} />}
      </div>
    </section>
  );
}
