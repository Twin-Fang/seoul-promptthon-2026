import { Icon, type IconName } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { MatchDecisionStepFacts } from "./toMatchDecisionStepFacts";

interface MatchDecisionStepsProps {
  // 영상에서 읽은 장소 이름
  placeName: string;
  stepFacts: MatchDecisionStepFacts;
  messages: TravelerMessages;
}

interface StepDisplay {
  iconName: IconName;
  title: string;
  detail: string;
  // 마지막 "선택"만 초록 체크 원
  isChosenStep?: boolean;
}

/** 판정 4단계 줄: 영상 속 장소 > 후보 찾기 > AI 판정 > 선택 (회색 원 + 화살표) */
export function MatchDecisionSteps({
  placeName,
  stepFacts,
  messages,
}: MatchDecisionStepsProps) {
  const steps: StepDisplay[] = [
    {
      iconName: "video",
      title: messages.judgeSteps.videoPlaceTitle,
      detail: placeName,
    },
    {
      iconName: "search",
      title: messages.judgeSteps.findCandidatesTitle,
      detail: messages.judgeSteps.formatCandidateCount(stepFacts.candidateCount),
    },
    {
      iconName: "scale",
      title: messages.judgeSteps.aiJudgeTitle,
      detail: messages.judgeSteps.aiJudgeDetail,
    },
    stepFacts.hasChosen
      ? {
          iconName: "check",
          title: messages.judgeSteps.chosenTitle,
          detail: messages.judgeSteps.formatChosenCount(stepFacts.chosenCount),
          isChosenStep: true,
        }
      : {
          iconName: "check",
          title: messages.judgeSteps.chosenTitle,
          detail: messages.judgeSteps.noChosenText,
        },
  ];

  return (
    <ol className="flex items-start justify-between gap-0.5 pb-3">
      {steps.map((step, stepIndex) => (
        <li key={step.title} className="contents">
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
            <span
              className={joinClassNames(
                "flex size-11 items-center justify-center rounded-full",
                step.isChosenStep
                  ? "bg-verified text-on-inverse"
                  : "bg-surface-strong text-text",
              )}
            >
              <Icon name={step.iconName} className="size-5" />
            </span>
            <span className="text-xs leading-tight font-semibold break-keep text-text">
              {step.title}
            </span>
            <span className="-mt-1 line-clamp-2 text-xs leading-tight break-keep text-text-subtle">
              {step.detail}
            </span>
          </div>
          {stepIndex < steps.length - 1 && (
            <Icon
              name="chevronRight"
              className="mt-3.5 size-4 text-border-strong"
            />
          )}
        </li>
      ))}
    </ol>
  );
}
