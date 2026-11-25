"use client";

import { fetchMcpInfo } from "@/api/seoulitApiClient";
import type { McpInfo } from "@/api/seoulitApiTypes";
import { useHasMounted } from "@/core/useHasMounted";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Collapsible } from "@/design/components/Collapsible";
import { CopyButton } from "@/design/components/CopyButton";
import { InlineStatus } from "@/design/components/InlineStatus";
import { JsonViewer } from "@/design/components/JsonViewer";
import { DashboardSection } from "./DashboardSection";

/** 바로 복사해 쓸 JSON-RPC 호출 예시 (첫 번째 도구 기준, 인자는 비워 둠) */
function toToolCallExample(mcpInfo: McpInfo): unknown {
  return {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: mcpInfo.tools[0]?.name ?? "", arguments: {} },
  };
}

/** MCP 구역: 엔드포인트 주소, 토큰 필요 여부, 도구 목록(설명·입력 형태), 복사용 호출 예시 */
export function McpInfoSection() {
  const mcpInfoResource = useRemoteResource(fetchMcpInfo);
  return (
    <DashboardSection
      sectionId="integration"
      title="다른 에이전트에서 쓰기 (MCP)"
      description="이 엔진을 재단 챗봇이나 다른 AI 에이전트가 도구로 부를 수 있습니다. 아래 주소에 JSON-RPC 2.0으로 요청합니다."
      resource={mcpInfoResource}
      isOptionalFeature
    >
      {(mcpInfo) => <McpInfoBody mcpInfo={mcpInfo} />}
    </DashboardSection>
  );
}

function McpInfoBody({ mcpInfo }: { mcpInfo: McpInfo }) {
  // 전체 주소는 브라우저에서만 알 수 있음
  const hasMounted = useHasMounted();
  const endpointUrl = hasMounted
    ? `${window.location.origin}${mcpInfo.endpointPath}`
    : mcpInfo.endpointPath;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-link">엔드포인트</span>
        <code className="font-mono text-sm break-all text-text">
          POST {endpointUrl}
        </code>
        <CopyButton
          getTextToCopy={() => endpointUrl}
          label="주소 복사"
          copiedLabel="복사됨"
        />
      </div>

      <InlineStatus tone={mcpInfo.isTokenRequired ? "success" : "info"} isMuted>
        {mcpInfo.isTokenRequired
          ? "접근 토큰 필요 · 요청마다 Authorization: Bearer 헤더에 발급받은 토큰을 넣어야 합니다"
          : "접근 토큰 없이 열려 있음 · 외부에 공개하기 전에 토큰을 설정하세요"}
      </InlineStatus>

      <div>
        <p className="text-sm font-semibold text-link">
          도구 {mcpInfo.tools.length}개
        </p>
        <ul className="mt-2 flex flex-col border-t border-border-strong">
          {mcpInfo.tools.map((tool) => (
            <li key={tool.name} className="border-b border-border py-3">
              <Collapsible
                summary={
                  <span className="flex flex-col gap-0.5">
                    <code className="font-mono text-sm font-semibold text-text">
                      {tool.name}
                    </code>
                    <span className="text-sm font-medium text-text-muted">
                      {tool.description}
                    </span>
                  </span>
                }
              >
                <div className="pt-3">
                  <JsonViewer
                    jsonValue={tool.inputSchema}
                    viewerLabel="입력 형태"
                    copyLabel="복사"
                    copiedLabel="복사됨"
                  />
                </div>
              </Collapsible>
            </li>
          ))}
        </ul>
      </div>

      {mcpInfo.tools.length > 0 && (
        <JsonViewer
          jsonValue={toToolCallExample(mcpInfo)}
          viewerLabel="호출 예시 (JSON-RPC)"
          copyLabel="복사"
          copiedLabel="복사됨"
        />
      )}
    </div>
  );
}
