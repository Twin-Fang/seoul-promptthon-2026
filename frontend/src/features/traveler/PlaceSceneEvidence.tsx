import { formatTimestampText } from "@/core/timelineMath";
import { Icon } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { PlaceMoment } from "./toPlaceMoment";

interface PlaceSceneEvidenceProps {
  moment: PlaceMoment;
  messages: TravelerMessages;
}

/** 이 장소로 안 장면: 시각 + 캡처 + 간판 글자 · 들린 말 · 화면 요약 (장면이 없으면 표시 안 함) */
export function PlaceSceneEvidence({ moment, messages }: PlaceSceneEvidenceProps) {
  const timelineMessages = getTimelineMessages(messages.uiLanguage);
  const hasScene = Boolean(
    moment.imageSource || moment.seenSummary || moment.speechText || moment.visibleTexts.length,
  );
  if (!hasScene) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4 rounded-field bg-surface-muted p-6">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-text-muted">
        <Icon name="video" />
        {getResultMessages(messages.uiLanguage).momentReasonTitle}
        {moment.startSeconds !== null && (
          <span className="ml-auto text-base text-brand tabular-nums">
            {formatTimestampText(moment.startSeconds)}
          </span>
        )}
      </h3>
      <div className="flex flex-col gap-4 sm:flex-row">
        {moment.imageSource && (
          // 서버가 보낸 작은 장면 캡처라 최적화 대상이 아님
          // eslint-disable-next-line @next/next/no-img-element
          <img src={moment.imageSource} alt="" className="w-40 shrink-0 self-start rounded-field object-cover" />
        )}
        <dl className="flex min-w-0 flex-col gap-3">
          {moment.visibleTexts.length > 0 && (
            <div>
              <dt className="label-caps text-text-muted">{timelineMessages.onScreenTextLabel}</dt>
              <dd className="text-base font-semibold break-words text-text">{moment.visibleTexts.join(" · ")}</dd>
            </div>
          )}
          {moment.speechText && (
            <div>
              <dt className="label-caps text-text-muted">{timelineMessages.speechLabel}</dt>
              <dd className="text-base break-words text-text">“{moment.speechText}”</dd>
            </div>
          )}
          {moment.seenSummary && (
            <dd className="text-sm break-words text-text-muted">{moment.seenSummary}</dd>
          )}
        </dl>
      </div>
    </section>
  );
}
