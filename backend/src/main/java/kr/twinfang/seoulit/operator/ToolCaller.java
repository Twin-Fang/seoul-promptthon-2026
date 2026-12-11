package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Map;
import java.util.Optional;

/**
 * 데이터 서버 도구 1회 호출 (재시도 없음)
 */
public interface ToolCaller {

    /** 실패했거나 도구가 없으면 빈 값 */
    Optional<JsonNode> callTool(String toolName, Map<String, Object> toolArguments);
}
