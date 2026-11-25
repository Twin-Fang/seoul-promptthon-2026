package kr.twinfang.seoulit.mcpserver;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * MCP 도구 실행기: 도구 정의와 실행 (결과는 JSON으로 바꿀 수 있는 값)
 */
public interface McpToolHandler {

    McpToolDefinition findDefinition();

    Object callTool(JsonNode toolArguments);
}
