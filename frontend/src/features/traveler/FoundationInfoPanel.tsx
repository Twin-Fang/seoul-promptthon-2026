"use client";

import { OpeningHoursText } from "./OpeningHoursText";
import { useEffect, useRef, useState } from "react";
import { fetchOfficialInfo } from "@/api/seoulitApiClient";
import type { OfficialInfo } from "@/api/seoulitOfficialInfoApiTypes";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { AiBadge } from "@/design/components/AiBadge";
import { ExternalLink } from "@/design/components/ExternalLink";
import { InlineStatus } from "@/design/components/InlineStatus";
import { aiTranslationLabelByLanguage } from "@/i18n/aiTranslationMessages";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface FoundationInfoPanelProps {
  // 공식 장소의 데이터 서버 ID
  contentId: string;
  messages: TravelerMessages;
  // 조회에 성공했을 때 (상세의 버튼, 가까운 역·출구용)
  onInfoFound?: (info: OfficialInfo) => void;
}

// 모든 카드가 함께 쓰는 대기 줄: 앞 조회가 끝난 뒤 다음 조회 (데이터 서버의 외부 호출 한도)
let lastQueuedRequest: Promise<unknown> = Promise.resolve();

function runInTurn(request: () => Promise<void>): Promise<void> {
  const result = lastQueuedRequest.then(request);
  // 앞 조회가 실패해도 줄은 계속 진행
  lastQueuedRequest = result.catch(() => undefined);
  return result;
}

/** 서울관광재단 공식 정보: 자동으로 한 번 조회 > 사진, 소개, 운영시간, 휴무일, 요금, 전화, 홈페이지 (없으면 아무것도 안 그림) */
export function FoundationInfoPanel({
  contentId,
  messages,
  onInfoFound,
}: FoundationInfoPanelProps) {
  const { uiLanguage } = messages;
  const requestKey = `${contentId}:${uiLanguage}`;
  // 조회를 마친 요청과 결과 (보여 줄 것이 없으면 info 는 null)
  const [loaded, setLoaded] = useState<{
    requestKey: string;
    info: OfficialInfo | null;
  } | null>(null);
  // 차례가 되어 조회를 시작한 요청 (대기 중인 카드는 아무것도 안 그림)
  const [startedRequestKey, setStartedRequestKey] = useState<string | null>(null);
  // 실제로 열린 사진 주소 (재단 서버가 403 을 돌려주는 사진은 열리지 않아 자리가 생기지 않음)
  const [loadedImageUrls, setLoadedImageUrls] = useState<string[]>([]);

  useEffect(() => {
    let isCancelled = false;
    const finishLoading = (info: OfficialInfo | null) => {
      if (!isCancelled) {
        setLoaded({ requestKey, info });
      }
    };
    runInTurn(async () => {
      // 차례를 기다리는 동안 사라진 카드는 부르지 않음
      if (isCancelled) {
        return;
      }
      setStartedRequestKey(requestKey);
      const response = await fetchOfficialInfo(contentId, uiLanguage);
      finishLoading(response.status === "ok" ? response.info : null);
    }).catch(() => finishLoading(null));
    return () => {
      isCancelled = true;
    };
  }, [contentId, uiLanguage, requestKey]);

  const foundInfo = loaded?.requestKey === requestKey ? loaded.info : null;
  // 부모 콜백은 렌더마다 새로 만들어짐 > 결과가 바뀔 때만 알림
  const onInfoFoundRef = useRef(onInfoFound);
  useEffect(() => {
    onInfoFoundRef.current = onInfoFound;
  });
  useEffect(() => {
    if (foundInfo) onInfoFoundRef.current?.(foundInfo);
  }, [foundInfo]);

  if (loaded?.requestKey !== requestKey) {
    return startedRequestKey === requestKey ? (
      <InlineStatus tone="info" isMuted>
        {messages.foundationInfoLoadingText}
      </InlineStatus>
    ) : null;
  }
  const { info } = loaded;
  if (info === null) {
    return null;
  }

  const factMessages = getPlaceFactMessages(uiLanguage);
  const facts = [
    { label: messages.addressLabel, factText: info.address },
    { label: getResultMessages(uiLanguage).nearestStationLabel, factText: info.subwayInfo },
    { label: factMessages.categoryLabel, factText: info.categoryPath },
    { label: factMessages.businessDaysLabel, factText: info.businessDays },
    { label: messages.operatingHoursLabel, factText: info.hours && <OpeningHoursText openingHoursText={info.hours} /> },
    { label: messages.closedDaysLabel, factText: info.closedDays },
    { label: messages.usageFeeLabel, factText: info.usageFee },
    { label: messages.phoneLabel, factText: info.phone },
    { label: factMessages.tagsLabel, factText: info.tags?.join(", ") },
  ].filter((fact) => fact.factText);
  const hasLoadedImage = info.images.some((imageUrl) => loadedImageUrls.includes(imageUrl));
  const homepageUrl = toSafeExternalUrl(info.homepage);
  const officialPageUrl = toSafeExternalUrl(info.officialPageUrl ?? null);

  return (
    <section className="flex animate-fade flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="label-caps">{messages.foundationInfoTitle}</h4>
        {info.isTranslated && <AiBadge label={aiTranslationLabelByLanguage[uiLanguage]} />}
      </div>
      {/* 열린 사진만 자리를 차지함: 못 연 사진은 숨긴 채 두어 빈 칸·깜빡임 없이 공식 사진(위 카드)만 보임 */}
      <ul className={hasLoadedImage ? "grid grid-cols-3 gap-2" : "hidden"}>
        {info.images.map((imageUrl) => (
          <li key={imageUrl} className={loadedImageUrls.includes(imageUrl) ? "animate-fade" : "hidden"}>
            {/* 재단 이미지를 그대로 보여 주므로 next/image 대신 img 사용 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={info.title ?? messages.foundationInfoTitle}
              width={320}
              height={240}
              onLoad={() => setLoadedImageUrls((urls) => (urls.includes(imageUrl) ? urls : [...urls, imageUrl]))}
              className="aspect-4/3 w-full rounded-field object-cover"
            />
          </li>
        ))}
      </ul>
      {info.summary && (
        <p className="text-sm break-words whitespace-pre-line text-text-muted">
          {info.summary}
        </p>
      )}
      {info.description && (
        <p className="text-sm break-words whitespace-pre-line text-text-muted">{info.description}</p>
      )}
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        {facts.map((fact) => (
          <div key={fact.label} className="contents">
            <dt className="label-caps pt-0.5">{fact.label}</dt>
            <dd className="min-w-0 break-words whitespace-pre-line text-text">
              {fact.factText}
            </dd>
          </div>
        ))}
        {homepageUrl && (
          <div className="contents">
            <dt className="label-caps pt-0.5">{messages.homepageLabel}</dt>
            <dd className="min-w-0 break-all">
              <ExternalLink externalUrl={homepageUrl}>{homepageUrl}</ExternalLink>
            </dd>
          </div>
        )}
        {officialPageUrl && (
          <div className="contents">
            <dt className="label-caps pt-0.5">{messages.officialPageLabel}</dt>
            <dd className="min-w-0 break-all">
              <ExternalLink externalUrl={officialPageUrl}>{messages.officialPageLinkText}</ExternalLink>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
