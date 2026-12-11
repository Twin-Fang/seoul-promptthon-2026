"use client";

import { fetchOpenStatus } from "@/api/seoulitApiClient";
import type { OpenStatusResponse } from "@/api/seoulitLiveInfoApiTypes";
import { Badge } from "@/design/components/Badge";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { useCachedRequest } from "./usePlaceInfo";

interface OpenStatusViewProps {
  openStatus: NonNullable<OpenStatusResponse["openStatus"]>;
  messages: TravelerMessages;
}

/** 영업 상태 표시: 배지 + 닫는·여는 시각 (이미 받은 값을 그림) */
export function OpenStatusView({ openStatus, messages }: OpenStatusViewProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const timeText =
    openStatus.state === "open"
      ? openStatus.closesAt && resultMessages.formatClosesAt(openStatus.closesAt)
      : openStatus.opensAt && resultMessages.formatOpensAt(openStatus.opensAt);

  return (
    <p className="flex animate-fade items-center gap-2 text-sm text-text-muted">
      <Badge tone={openStatus.state === "open" ? "verified" : "alert"}>
        {resultMessages.openStateText[openStatus.state]}
      </Badge>
      {timeText}
    </p>
  );
}

/** 공식 장소의 지금 영업 상태 (모르면 아무것도 표시하지 않음) */
export function OpenStatusLine({ contentId, messages }: { contentId: string; messages: TravelerMessages }) {
  const { result } = useCachedRequest(`open:${contentId}`, () => fetchOpenStatus(contentId));
  return result?.openStatus ? <OpenStatusView openStatus={result.openStatus} messages={messages} /> : null;
}
