package kr.twinfang.seoulit.mcpserver;

import java.util.Map;

/**
 * MCP 도구 1개의 공개 정의: 이름, 설명(영어), 입력 JSON 스키마
 */
public record McpToolDefinition(String name, String description, Map<String, Object> inputSchema) {
}
