"use client";

import type { ReactNode } from "react";
import { fetchMcpToolList, MCP_ENDPOINT_PATH } from "@/api/seoulitApiClient";
import type { McpToolInfo } from "@/api/seoulitDashboardApiTypes";
import { useDocumentLanguage } from "@/core/useDocumentLanguage";
import { useHasMounted } from "@/core/useHasMounted";
import { usePrepaintRelease } from "@/core/usePrepaintRelease";
import { useRemoteResource } from "@/core/useRemoteResource";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Collapsible } from "@/design/components/Collapsible";
import { CopyButton } from "@/design/components/CopyButton";
import { JsonViewer } from "@/design/components/JsonViewer";
import { FloatingPageHeader } from "@/features/shared/FloatingPageHeader";
import { TravelerFooter } from "@/features/traveler/TravelerFooter";
import { getMcpMessages, type McpMessages } from "@/i18n/mcpMessages";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";
import { SEOULIT_DATA_TOOL_NAMES, toCurlExample, toMcpRequestExamples } from "../traveler/mcpToolSources";

// 토큰이 필요한 서버가 tools/list 에 답하는 상태
const UNAUTHORIZED_STATUS = 401;

/** 외부 에이전트용 MCP 안내 (/mcp-guide): 주소 > 서버가 알려 준 도구 목록 > 복사용 호출 예시 > 서울릿이 안에서 부르는 도구 */
export function McpGuidePage() {
  const [uiLanguage] = useUiLanguage();
  const messages = getMcpMessages(uiLanguage);
  const hasMounted = useHasMounted();
  const toolListResource = useRemoteResource(fetchMcpToolList);
  useDocumentLanguage(uiLanguage);
  usePrepaintRelease();

  // 전체 주소는 브라우저에서만 알 수 있음
  const endpointUrl = hasMounted ? `${window.location.origin}${MCP_ENDPOINT_PATH}` : MCP_ENDPOINT_PATH;
  const tools = toolListResource.data;
  const isTokenRequired = toolListResource.error?.httpStatus === UNAUTHORIZED_STATUS;
  const { listRequest, callRequest } = toMcpRequestExamples(tools?.[0]?.name ?? null);

  return (
    <div lang={uiLanguage} data-prepaint-hidden className="flex min-h-full flex-1 flex-col">
      <FloatingPageHeader />
      <main className="mx-auto flex w-full max-w-result flex-1 flex-col gap-14 px-4 pt-10 pb-16 sm:px-8 lg:px-20 lg:pt-18.5">
        <header className="flex max-w-3xl flex-col gap-4">
          <p className="label-caps text-tag-teal">{messages.guideEyebrow}</p>
          <h1 className="font-display text-[2.375rem] leading-[1.1] font-bold! tracking-heading text-text">{messages.guideTitle}</h1>
          <p className="text-lg text-text-muted">{messages.guideLead}</p>
        </header>

        <GuideBlock title={messages.endpointTitle}>
          <div className="flex flex-col gap-3 rounded-tile bg-surface-muted p-6 sm:flex-row sm:items-center">
            <code className="min-w-0 flex-1 font-mono text-base break-all text-text">POST {endpointUrl}</code>
            <CopyButton getTextToCopy={() => endpointUrl} label={messages.copyAddressLabel} copiedLabel={messages.copiedLabel} />
          </div>
          <p className="text-sm text-text-muted">{messages.endpointHint}</p>
          {isTokenRequired && <p className="text-sm font-medium text-text">{messages.tokenRequiredText}</p>}
        </GuideBlock>

        <GuideBlock title={messages.toolListTitle} asideText={tools ? messages.formatToolCount(tools.length) : undefined}>
          {tools === null && toolListResource.isFetching && <p className="text-sm text-text-muted">{messages.loadingText}</p>}
          {tools === null && toolListResource.error !== null && !isTokenRequired && (
            <p className="text-sm text-text-muted">{messages.loadFailedText}</p>
          )}
          {tools !== null && <ToolList tools={tools} messages={messages} />}
        </GuideBlock>

        <GuideBlock title={messages.examplesTitle}>
          <div className="grid gap-6 lg:grid-cols-2">
            <JsonViewer jsonValue={listRequest} viewerLabel={messages.listExampleLabel} copyLabel={messages.copyLabel} copiedLabel={messages.copiedLabel} />
            {callRequest !== null && (
              <JsonViewer jsonValue={callRequest} viewerLabel={messages.callExampleLabel} copyLabel={messages.copyLabel} copiedLabel={messages.copiedLabel} />
            )}
          </div>
          <CurlExample curlText={toCurlExample(endpointUrl, isTokenRequired)} messages={messages} />
        </GuideBlock>

        <GuideBlock title={messages.internalToolsTitle}>
          <p className="text-base text-text-muted">{messages.internalToolsLead}</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SEOULIT_DATA_TOOL_NAMES.map((toolName) => (
              <li key={toolName} className="flex flex-col gap-1 rounded-field bg-surface-muted p-4">
                <code className="font-mono text-sm font-semibold text-text">{toolName}</code>
                <span className="text-sm text-text-muted">{messages.toolPurposes[toolName]}</span>
              </li>
            ))}
          </ul>
        </GuideBlock>
      </main>
      <TravelerFooter messages={getTravelerMessages(uiLanguage)} />
    </div>
  );
}

function GuideBlock({ title, asideText, children }: { title: string; asideText?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-3 border-b border-border-strong pb-3">
        <h2 className="text-lead font-bold tracking-tight text-text">{title}</h2>
        {asideText && <span className="ml-auto text-sm text-text-subtle">{asideText}</span>}
      </div>
      {children}
    </section>
  );
}

/** 서버가 tools/list 로 알려 준 도구: 이름·설명 > 펼치면 입력 형태 */
function ToolList({ tools, messages }: { tools: McpToolInfo[]; messages: McpMessages }) {
  return (
    <ul className="flex flex-col">
      {tools.map((tool) => (
        <li key={tool.name} className="border-b border-border py-3">
          <Collapsible
            summary={
              <span className="flex flex-col gap-0.5">
                <code className="font-mono text-sm font-semibold text-text">{tool.name}</code>
                <span className="text-sm font-medium text-text-muted">{tool.description}</span>
              </span>
            }
          >
            <div className="pt-3">
              <JsonViewer jsonValue={tool.inputSchema} viewerLabel={messages.inputShapeLabel} copyLabel={messages.copyLabel} copiedLabel={messages.copiedLabel} />
            </div>
          </Collapsible>
        </li>
      ))}
    </ul>
  );
}

function CurlExample({ curlText, messages }: { curlText: string; messages: McpMessages }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-center justify-between gap-3">
        <span className="label-caps">{messages.curlExampleLabel}</span>
        <CopyButton getTextToCopy={() => curlText} label={messages.copyLabel} copiedLabel={messages.copiedLabel} />
      </figcaption>
      <pre className="overflow-x-auto rounded-field bg-surface-muted p-4 font-mono text-sm text-text">{curlText}</pre>
    </figure>
  );
}
