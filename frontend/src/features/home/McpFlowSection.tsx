"use client";

import Link from "next/link";
import { MCP_GUIDE_PATH } from "@/core/routes";
import { Icon, type IconName } from "@/design/components/Icon";
import { Reveal } from "@/design/components/Reveal";
import { McpToolMark } from "@/features/shared/McpToolMark";
import { getMcpMessages, type McpFlowStepId, type SeoulitDataToolName } from "@/i18n/mcpMessages";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { MCP_FLOW_STEPS, NEARBY_SECTION_TOOL_NAMES } from "../traveler/mcpToolSources";

// 단계 아이콘
const STEP_ICON_NAMES: Record<McpFlowStepId, IconName> = {
  extract: "sparkles",
  match: "link",
  connect: "landmark",
};

/** 홈 MCP 흐름 구역: AI 추출 > MCP 대조 > 공식 정보 연결 (단계마다 실제로 부르는 도구) > 주변 구역 도구 > 외부 에이전트 안내 링크 */
export function McpFlowSection({ uiLanguage }: { uiLanguage: UiLanguage }) {
  const messages = getMcpMessages(uiLanguage);
  return (
    <section
      aria-labelledby="mcp-flow-title"
      className="mx-auto flex w-full max-w-gallery flex-col gap-12 px-4 py-24 sm:px-6 2xl:gap-16 2xl:px-0 2xl:py-32"
    >
      <Reveal className="flex flex-col items-center gap-4 text-center 2xl:gap-5.5">
        <p className="label-caps text-tag-teal">{messages.homeEyebrow}</p>
        <h2 id="mcp-flow-title" className="max-w-4xl text-title leading-[1.15] tracking-tight sm:text-heading">
          {messages.homeTitle}
        </h2>
        <p className="max-w-3xl text-lg text-text-muted 2xl:text-subtitle">{messages.homeLead}</p>
      </Reveal>

      <ol className="grid gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-stretch">
        {MCP_FLOW_STEPS.map(({ stepId, toolNames }, stepIndex) => (
          <McpFlowStep
            key={stepId}
            stepNumber={stepIndex + 1}
            iconName={STEP_ICON_NAMES[stepId]}
            title={messages.homeSteps[stepId].title}
            description={messages.homeSteps[stepId].description}
            toolNames={toolNames}
            toolMarkLabel={messages.toolMarkLabel}
            aiOnlyText={messages.homeAiOnlyText}
            hasArrow={stepIndex < MCP_FLOW_STEPS.length - 1}
          />
        ))}
      </ol>

      <Reveal className="flex flex-col items-center gap-5 text-center">
        <p className="flex flex-col items-center gap-3 text-base text-text-muted sm:flex-row sm:flex-wrap sm:justify-center">
          <span>{messages.homeNearbyText}</span>
          <McpToolMark toolNames={NEARBY_SECTION_TOOL_NAMES} label={messages.toolMarkLabel} className="justify-center text-sm" />
        </p>
        <Link
          href={MCP_GUIDE_PATH}
          className="inline-flex items-center gap-1.5 text-base font-semibold text-accent-text underline-offset-4 hover:underline"
        >
          {messages.homeGuideLink}
          <Icon name="arrowRight" className="size-4" />
        </Link>
      </Reveal>
    </section>
  );
}

interface McpFlowStepProps {
  stepNumber: number;
  iconName: IconName;
  title: string;
  description: string;
  toolNames: SeoulitDataToolName[];
  toolMarkLabel: string;
  aiOnlyText: string;
  hasArrow: boolean;
}

/** 단계 카드 1장 (+ 다음 단계 화살표): 번호·아이콘 > 이름 > 하는 일 > 부르는 도구 (없으면 AI만) */
function McpFlowStep({ stepNumber, iconName, title, description, toolNames, toolMarkLabel, aiOnlyText, hasArrow }: McpFlowStepProps) {
  return (
    <>
      <li className="contents">
        <Reveal order={stepNumber - 1} className="h-full">
          <div className="flex h-full flex-col items-start gap-4 rounded-tile bg-surface-muted p-8 2xl:p-10">
            <span className="flex items-center gap-3">
              <span className="flex size-14 items-center justify-center rounded-full bg-surface text-tag-teal">
                <Icon name={iconName} className="size-7" />
              </span>
              <span className="font-mono text-sm font-semibold text-text-subtle">{String(stepNumber).padStart(2, "0")}</span>
            </span>
            <h3 className="text-lead leading-none tracking-tight 2xl:text-title">{title}</h3>
            <p className="text-base text-text-muted">{description}</p>
            <div className="mt-auto pt-2">
              {toolNames.length > 0 ? (
                <McpToolMark toolNames={toolNames} label={toolMarkLabel} className="text-sm" />
              ) : (
                <span className="text-sm text-text-subtle">{aiOnlyText}</span>
              )}
            </div>
          </div>
        </Reveal>
      </li>
      {hasArrow && (
        <li aria-hidden className="flex items-center justify-center text-text-subtle">
          <Icon name="arrowRight" className="size-6 rotate-90 lg:rotate-0" />
        </li>
      )}
    </>
  );
}
