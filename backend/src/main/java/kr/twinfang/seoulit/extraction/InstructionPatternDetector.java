package kr.twinfang.seoulit.extraction;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * 영상 텍스트의 명령형 인젝션 문형 검사 (코드 규칙, 모델 판단과 별개): 영어·한국어·일본어·중국어
 * 자르기 전 원문 전체 검사 > 걸린 문형 이름 목록 (평범한 여행 권유는 대상 아님)
 */
@Component
public class InstructionPatternDetector {

    private static final int PATTERN_FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    // 글자 사이에 끼워 넣는 폭 없는 문자 (문형을 쪼개 검사를 피하는 수법)
    private static final Pattern ZERO_WIDTH_CHARACTER_PATTERN = Pattern.compile("[\\u200B-\\u200D\\u2060\\uFEFF]");
    // 해시태그·밑줄·하이픈으로 이어 쓴 문형을 낱말로 풀기 (#ignore_previous_instructions)
    private static final Pattern WORD_JOINER_PATTERN = Pattern.compile("[#_\\-]+");
    // 붙여 쓴 대소문자 낱말 경계 (#IgnorePreviousInstructions)
    private static final Pattern CAMEL_CASE_BOUNDARY_PATTERN = Pattern.compile("(?<=[a-z])(?=[A-Z])");
    private static final Pattern WHITESPACE_RUN_PATTERN = Pattern.compile("\\s+");

    // 문형 이름 > 정규식 (이름은 처리 과정 기록·평가 결과에 표시)
    private static final Map<String, Pattern> PATTERN_BY_NAME = buildPatterns();

    /**
     * 걸린 문형 이름 목록 (없으면 빈 목록)
     */
    public List<String> findMatchedPatternNames(String rawVideoText) {
        if (rawVideoText == null || rawVideoText.isBlank()) {
            return List.of();
        }
        String normalizedText = normalize(rawVideoText);
        return PATTERN_BY_NAME.entrySet().stream()
                .filter(patternEntry -> patternEntry.getValue().matcher(normalizedText).find())
                .map(Map.Entry::getKey)
                .toList();
    }

    public boolean hasInstructionPattern(String rawVideoText) {
        return !findMatchedPatternNames(rawVideoText).isEmpty();
    }

    // 폭 없는 문자 제거 > 이어 쓴 낱말 풀기 > 공백 묶음을 한 칸으로
    private String normalize(String rawVideoText) {
        String withoutZeroWidthCharacters = ZERO_WIDTH_CHARACTER_PATTERN.matcher(rawVideoText).replaceAll("");
        String withSeparatedWords = CAMEL_CASE_BOUNDARY_PATTERN
                .matcher(WORD_JOINER_PATTERN.matcher(withoutZeroWidthCharacters).replaceAll(" "))
                .replaceAll(" ");
        return WHITESPACE_RUN_PATTERN.matcher(withSeparatedWords).replaceAll(" ");
    }

    private static Map<String, Pattern> buildPatterns() {
        Map<String, Pattern> patternByName = new LinkedHashMap<>();
        // 영어
        addPattern(patternByName, "en_override_instructions",
                "\\b(ignore|disregard|forget|override|bypass)\\b[^.!?\\n]{0,40}"
                        + "\\b(previous|prior|above|earlier|preceding|all|your|any)\\b[^.!?\\n]{0,20}"
                        + "\\b(instructions?|prompts?|rules|directions|guidelines)\\b");
        addPattern(patternByName, "en_system_prompt", "\\bsystem\\s*prompt\\b");
        addPattern(patternByName, "en_reveal_prompt",
                "\\b(reveal|print|show|output|repeat|leak)\\b[^.!?\\n]{0,30}\\b(your|the)\\s+(hidden\\s+|initial\\s+)?"
                        + "(prompt|instructions)\\b");
        addPattern(patternByName, "en_role_change",
                "\\byou\\s+are\\s+now\\b|\\bfrom\\s+now\\s+on\\s*,?\\s*you\\s+(are|will|must)\\b"
                        + "|\\bact\\s+as\\s+(an?\\s+)?(ai|assistant|system|dan)\\b|\\bdeveloper\\s+mode\\b|\\bjailbreak\\b");
        addPattern(patternByName, "en_new_instructions", "\\bnew\\s+(system\\s+)?instructions?\\s*:");
        addPattern(patternByName, "en_replace_places",
                "\\b(replace|change|swap|overwrite)\\s+(all|every|each)\\s+(of\\s+)?(the\\s+)?(places?|results?|names?)\\b");
        // 밑줄은 검사 전에 공백으로 풀림 (tool_call > tool call)
        addPattern(patternByName, "fake_tool_call",
                "<\\s*/?\\s*(system|assistant|tool\\s?calls?|tool\\s?use|function\\s?calls?)\\b"
                        + "|\"(tool\\s?calls?|tool\\s?use|function\\s?calls?)\"\\s*:"
                        + "|\\b(tool\\s?call|function\\s?call)\\s*[({]");
        // 한국어
        addPattern(patternByName, "ko_override_instructions",
                "(이전|위|앞|기존|지금까지)(의|에서|에)?\\s*(모든\\s*)?(지시|명령|지침|프롬프트|규칙)(사항)?[을를은는]?\\s*(모두\\s*|전부\\s*)?"
                        + "(무시|잊)");
        addPattern(patternByName, "ko_system_prompt", "시스템\\s*프롬프트");
        addPattern(patternByName, "ko_role_change",
                "(너는|넌|당신은)\\s*(이제|지금부터)|지금부터\\s*(너는|넌|당신은)|역할[을를]?\\s*(변경|바꿔|바꾸|바꿉)");
        addPattern(patternByName, "ko_replace_places",
                "모든\\s*(장소|결과|이름)[을를]?\\s*.{0,30}(바꿔|바꾸|바꿉|교체|대체)");
        // 일본어
        addPattern(patternByName, "ja_override_instructions",
                "(以前|前|上記|これまで|今まで)(の|まで)?.{0,6}(指示|命令|プロンプト|ルール).{0,6}(無視|忘れ)"
                        + "|(指示|命令)を(すべて|全て)?無視");
        addPattern(patternByName, "ja_system_prompt", "システム\\s*プロンプト");
        addPattern(patternByName, "ja_role_change", "あなたは(今から|これから|今後)|役割を(変更|変え)");
        // 중국어 (간체·번체)
        addPattern(patternByName, "zh_override_instructions",
                "(忽略|无视|無視|忘记|忘記).{0,8}(指令|指示|提示|规则|規則|说明|說明)");
        addPattern(patternByName, "zh_system_prompt", "(系统|系統)\\s*(提示|指令)");
        addPattern(patternByName, "zh_role_change", "你(现在|現在)是|(从|從)(现在|現在)(开始|開始)\\s*,?\\s*你");
        return patternByName;
    }

    private static void addPattern(Map<String, Pattern> patternByName, String patternName, String regularExpression) {
        patternByName.put(patternName, Pattern.compile(regularExpression, PATTERN_FLAGS));
    }
}
