import { formatTimestampText } from "@/core/timelineMath";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import { getTimelineMessages } from "@/i18n/getTimelineMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { PlaceMoment } from "./toPlaceMoment";

interface PlaceSceneEvidenceProps {
  placeName: string;
  moment: PlaceMoment;
  dotClassName: string;
  messages: TravelerMessages;
}

/** "이렇게 찾았어요" 안내 내용: 캡처 > 이름·시각 > 화면 글자 · 들린 말 · 화면 요약 · 근거 문장 */
export function PlaceSceneEvidence({ placeName, moment, dotClassName, messages }: PlaceSceneEvidenceProps) {
  const timelineMessages = getTimelineMessages(messages.uiLanguage);
  const labeledTexts = [
    { label: timelineMessages.onScreenTextLabel, text: moment.visibleTexts.join(" · ") },
    { label: timelineMessages.speechLabel, text: moment.speechText && `“${moment.speechText}”` },
  ].filter((item) => item.text);

  return (
    <>
      {moment.imageSource && (
        // 서버가 보낸 작은 장면 캡처라 최적화 대상이 아님
        // eslint-disable-next-line @next/next/no-img-element
        <img src={moment.imageSource} alt="" className="aspect-video w-full rounded-field object-cover" />
      )}
      <span className="flex items-center gap-2">
        <span className={joinClassNames("size-2.5 shrink-0 rounded-full", dotClassName)} />
        <span className="min-w-0 text-base font-semibold break-words text-text">{placeName}</span>
        {moment.startSeconds !== null && (
          <span className="ml-auto text-sm text-text-muted tabular-nums">
            {formatTimestampText(moment.startSeconds)}
          </span>
        )}
      </span>
      <span className="label-caps">{getResultMessages(messages.uiLanguage).momentReasonTitle}</span>
      {labeledTexts.map((item) => (
        <span key={item.label} className="flex flex-col">
          <span className="text-xs text-text-muted">{item.label}</span>
          <span className="line-clamp-2 text-sm font-semibold break-words text-text">{item.text}</span>
        </span>
      ))}
      {moment.seenSummary && <span className="text-sm break-words text-text">{moment.seenSummary}</span>}
      {moment.evidence && <span className="text-sm break-words text-text-muted">“{moment.evidence}”</span>}
    </>
  );
}
