import type { Metadata } from "next";
import { McpGuidePage } from "@/features/mcpGuide/McpGuidePage";

export const metadata: Metadata = {
  title: "MCP for AI agents | SEOULIT",
};

/** 외부 AI 에이전트용 MCP 안내 (/mcp-guide) */
export default function Page() {
  return <McpGuidePage />;
}
