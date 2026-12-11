package kr.twinfang.seoulit.matching;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * S4 대조 판정: 모든 장소와 후보를 한 번에 Claude(도구 없음)에 보내 후보 ID 또는 NOT_FOUND를 받음
 * 받은 ID가 그 장소의 후보 목록에 없으면 버림 (코드 재확인), Claude 실패 시 규칙 기반 대체 판정
 */
@Slf4j
@Service
public class PlaceMatchJudgeService {

    public static final String NOT_FOUND_CANDIDATE_ID = "NOT_FOUND";
    private static final String SYSTEM_PROMPT_FILE_NAME = "place-match-judge-system.txt";
    private static final String OPERATION_NAME = "judge_matches";
    private static final long MAXIMUM_OUTPUT_TOKENS = 4000;
    // 후보 요약은 판정에 필요한 만큼만 보냄
    private static final int MAXIMUM_SUMMARY_LENGTH = 160;
    private static final String REQUEST_OPENING_TAG = "<match_request>";
    private static final String REQUEST_CLOSING_TAG = "</match_request>";

    private final ClaudeClient claudeClient;
    private final ObjectMapper objectMapper;
    private final RuleBasedMatchJudge ruleBasedMatchJudge;
    private final String systemPrompt;

    public PlaceMatchJudgeService(
            ClaudeClient claudeClient,
            ObjectMapper objectMapper,
            PromptTemplateLoader promptTemplateLoader,
            RuleBasedMatchJudge ruleBasedMatchJudge) {
        this.claudeClient = claudeClient;
        this.objectMapper = objectMapper;
        this.ruleBasedMatchJudge = ruleBasedMatchJudge;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
    }

    /**
     * 판정 1회: 요청 조립 > Claude 호출 > 후보 목록 안의 ID만 채택 (Claude 실패 시 규칙 기반 대체 판정)
     */
    public MatchJudgementResult judgeMatches(
            List<ExtractedPlace> extractedPlaces,
            List<List<OfficialCandidate>> candidatesByPlaceIndex,
            CallTrace callTrace) {
        boolean hasNoCandidate = candidatesByPlaceIndex.stream().allMatch(List::isEmpty);
        if (hasNoCandidate) {
            return MatchJudgementResult.createEmpty();
        }
        try {
            String userMessage = buildUserMessage(extractedPlaces, candidatesByPlaceIndex);
            PlaceMatchJudgementList judgementList = claudeClient.requestStructuredOutput(
                    new LlmRequest<>(
                            LlmTask.MATCH_JUDGE, PipelineStep.S4, OPERATION_NAME, systemPrompt, userMessage, PlaceMatchJudgementList.class,
                            MAXIMUM_OUTPUT_TOKENS),
                    callTrace);
            Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex =
                    selectValidMatches(judgementList, candidatesByPlaceIndex);
            return new MatchJudgementResult(
                    matchedCandidateByPlaceIndex,
                    toJudgementList(matchedCandidateByPlaceIndex, candidatesByPlaceIndex),
                    false);
        } catch (SeoulitException llmFailure) {
            return judgeByRules(extractedPlaces, candidatesByPlaceIndex, callTrace, "llm judge failed");
        }
    }

    /**
     * 규칙 기반 대체 판정: 이름이 거의 같은 첫 후보만 채택 (대체 동작 기록 포함)
     */
    public MatchJudgementResult judgeByRules(
            List<ExtractedPlace> extractedPlaces,
            List<List<OfficialCandidate>> candidatesByPlaceIndex,
            CallTrace callTrace,
            String reason) {
        Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex =
                ruleBasedMatchJudge.judgeMatches(extractedPlaces, candidatesByPlaceIndex);
        callTrace.add(CallRecord.createFallback(PipelineStep.S4, FallbackKind.RULE_BASED_JUDGE, reason));
        log.warn("[fallback] rule-based judge used : {} matched={}",
                LogTextSanitizer.sanitize(reason), matchedCandidateByPlaceIndex.size());
        return new MatchJudgementResult(
                matchedCandidateByPlaceIndex,
                toJudgementList(matchedCandidateByPlaceIndex, candidatesByPlaceIndex),
                true);
    }

    // 검증을 통과한 판정만 다시 적음 (후보가 있던 장소마다 1건, 채택 없으면 NOT_FOUND)
    private PlaceMatchJudgementList toJudgementList(
            Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex,
            List<List<OfficialCandidate>> candidatesByPlaceIndex) {
        List<PlaceMatchJudgement> judgements = new ArrayList<>();
        for (int placeIndex = 0; placeIndex < candidatesByPlaceIndex.size(); placeIndex++) {
            if (candidatesByPlaceIndex.get(placeIndex).isEmpty()) {
                continue;
            }
            OfficialCandidate matchedCandidate = matchedCandidateByPlaceIndex.get(placeIndex);
            judgements.add(new PlaceMatchJudgement(
                    placeIndex, matchedCandidate == null ? NOT_FOUND_CANDIDATE_ID : matchedCandidate.contentId()));
        }
        return new PlaceMatchJudgementList(judgements);
    }

    /**
     * 판정 결과 검증: 장소 번호 범위, 후보 목록 안의 ID인지 확인
     */
    Map<Integer, OfficialCandidate> selectValidMatches(
            PlaceMatchJudgementList judgementList, List<List<OfficialCandidate>> candidatesByPlaceIndex) {
        Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex = new HashMap<>();
        if (judgementList == null || judgementList.judgements() == null) {
            return matchedCandidateByPlaceIndex;
        }
        for (PlaceMatchJudgement judgement : judgementList.judgements()) {
            if (judgement == null || NOT_FOUND_CANDIDATE_ID.equals(judgement.candidateId())) {
                continue;
            }
            int placeIndex = judgement.placeIndex();
            if (placeIndex < 0 || placeIndex >= candidatesByPlaceIndex.size()) {
                continue;
            }
            candidatesByPlaceIndex.get(placeIndex).stream()
                    .filter(candidate -> candidate.contentId().equals(judgement.candidateId()))
                    .findFirst()
                    .ifPresentOrElse(
                            candidate -> matchedCandidateByPlaceIndex.putIfAbsent(placeIndex, candidate),
                            () -> log.warn("[match judge] rejected : candidate id not in list place_index={} id={}",
                                    placeIndex, LogTextSanitizer.sanitize(judgement.candidateId())));
        }
        return matchedCandidateByPlaceIndex;
    }

    // 후보가 있는 장소만 보냄 (장소 정보는 태그 안의 데이터)
    private String buildUserMessage(
            List<ExtractedPlace> extractedPlaces, List<List<OfficialCandidate>> candidatesByPlaceIndex) {
        List<Map<String, Object>> placeEntries = new ArrayList<>();
        for (int placeIndex = 0; placeIndex < extractedPlaces.size(); placeIndex++) {
            List<OfficialCandidate> candidates = candidatesByPlaceIndex.get(placeIndex);
            if (!candidates.isEmpty()) {
                placeEntries.add(toPlaceEntry(placeIndex, extractedPlaces.get(placeIndex), candidates));
            }
        }
        try {
            String requestJson = objectMapper.writeValueAsString(Map.of("places", placeEntries));
            return REQUEST_OPENING_TAG + "\n" + requestJson + "\n" + REQUEST_CLOSING_TAG;
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize match request", exception);
        }
    }

    private Map<String, Object> toPlaceEntry(
            int placeIndex, ExtractedPlace extractedPlace, List<OfficialCandidate> candidates) {
        Map<String, Object> placeEntry = new LinkedHashMap<>();
        placeEntry.put("placeIndex", placeIndex);
        placeEntry.put("nameOriginal", extractedPlace.nameOriginal());
        placeEntry.put("nameKo", extractedPlace.nameKo());
        placeEntry.put("nameEn", extractedPlace.nameEn());
        placeEntry.put("category", extractedPlace.category().toCategoryGroup());
        placeEntry.put("areaHint", extractedPlace.areaHint());
        placeEntry.put("evidence", extractedPlace.evidence());
        placeEntry.put("candidates", candidates.stream().map(this::toCandidateEntry).toList());
        return placeEntry;
    }

    private Map<String, Object> toCandidateEntry(OfficialCandidate candidate) {
        Map<String, Object> candidateEntry = new LinkedHashMap<>();
        candidateEntry.put("candidateId", candidate.contentId());
        candidateEntry.put("title", candidate.title());
        candidateEntry.put("categoryGroup", candidate.categoryGroup());
        candidateEntry.put("address", candidate.address());
        candidateEntry.put("summary", truncateSummary(candidate.summary()));
        return candidateEntry;
    }

    private String truncateSummary(String summary) {
        if (summary == null || summary.length() <= MAXIMUM_SUMMARY_LENGTH) {
            return summary;
        }
        return summary.substring(0, MAXIMUM_SUMMARY_LENGTH);
    }
}
