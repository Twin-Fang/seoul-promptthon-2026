package kr.twinfang.seoulit.operator;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.OutputTextCleaner;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.SingleFlight;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingSection;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 운영자 AI 브리핑: 할 일·뜨는 지역·새 소식 > digest > Claude(주간 요약과 같은 모델 설정) > 형식·숫자 검증 > 메모리 캐시
 * DB 저장 없음(데이터 서버 값), 트랜잭션 없음, 실패는 예외 대신 isAvailable=false
 */
@Slf4j
@Service
public class OperatorBriefingService {

    private static final String SYSTEM_PROMPT_FILE_NAME = "operator-briefing-system.txt";
    private static final String OPERATION_NAME = "operator_briefing";
    private static final long MAXIMUM_OUTPUT_TOKENS = 1500;
    private static final String DIGEST_OPENING_TAG = "<digest>";
    private static final String DIGEST_CLOSING_TAG = "</digest>";
    // 성공 결과 보관 시간, 실패 결과는 짧게 (화면을 열 때마다 Claude 를 다시 부르지 않게)
    private static final Duration SUCCESS_TIME_TO_LIVE = Duration.ofHours(6);
    private static final Duration FAILURE_TIME_TO_LIVE = Duration.ofMinutes(5);
    private static final int MAXIMUM_SUMMARY_LENGTH = 120;
    private static final int MAXIMUM_SENTENCE_LENGTH = 100;
    // Claude 호출 최대 횟수 (최초 1회 + 거절 사유를 덧붙인 재시도 1회)
    private static final int MAXIMUM_ATTEMPT_COUNT = 2;
    private static final String RETRY_NOTICE_PREFIX =
            "\n\n이전 응답이 거절되었다. 자료에 없는 숫자를 쓰지 말고 형식을 지켜 다시 작성하라. 사유: ";
    // 섹션 1개당 문장 수
    private static final int MINIMUM_SENTENCE_COUNT = 1;
    private static final int MAXIMUM_SENTENCE_COUNT = 2;
    // 문장 정리용 (길이 검사는 정리 후 따로 하므로 자르지 않을 큰 값)
    private static final int NO_TRUNCATION_LENGTH = 10_000;

    private final OperatorTodoService operatorTodoService;
    private final OperatorAreaService operatorAreaService;
    private final OperatorUpdateService operatorUpdateService;
    private final OperatorBriefingDigestBuilder digestBuilder;
    private final ClaudeClient claudeClient;
    private final CallLogRecorder callLogRecorder;
    private final String systemPrompt;
    private final Clock clock;
    private final BriefingCache briefingCache;
    // 같은 digest 의 동시 요청은 Claude 를 한 번만 부름
    private final SingleFlight<BriefingResponse> singleFlight = new SingleFlight<>();

    @Autowired
    public OperatorBriefingService(
            OperatorTodoService operatorTodoService,
            OperatorAreaService operatorAreaService,
            OperatorUpdateService operatorUpdateService,
            OperatorBriefingDigestBuilder digestBuilder,
            ClaudeClient claudeClient,
            CallLogRecorder callLogRecorder,
            PromptTemplateLoader promptTemplateLoader) {
        this(operatorTodoService, operatorAreaService, operatorUpdateService, digestBuilder, claudeClient,
                callLogRecorder, promptTemplateLoader, Clock.system(SeoulTime.ZONE_ID));
    }

    // 테스트용: 시계 교체
    OperatorBriefingService(
            OperatorTodoService operatorTodoService,
            OperatorAreaService operatorAreaService,
            OperatorUpdateService operatorUpdateService,
            OperatorBriefingDigestBuilder digestBuilder,
            ClaudeClient claudeClient,
            CallLogRecorder callLogRecorder,
            PromptTemplateLoader promptTemplateLoader,
            Clock clock) {
        this.operatorTodoService = operatorTodoService;
        this.operatorAreaService = operatorAreaService;
        this.operatorUpdateService = operatorUpdateService;
        this.digestBuilder = digestBuilder;
        this.claudeClient = claudeClient;
        this.callLogRecorder = callLogRecorder;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
        this.clock = clock;
        this.briefingCache = new BriefingCache(clock);
    }

    /**
     * 브리핑 조회: digest 구성 > 캐시 확인 > 생성 (입력이 비었거나 어느 단계든 실패하면 isAvailable=false)
     */
    public BriefingResponse findBriefing() {
        try {
            Optional<String> digest = buildDigest();
            if (digest.isEmpty()) {
                return createUnavailableResponse();
            }
            String digestHash = hashDigest(digest.get());
            Optional<BriefingResponse> cachedBriefing = briefingCache.find(digestHash);
            if (cachedBriefing.isPresent()) {
                return cachedBriefing.get();
            }
            return singleFlight.run(
                    digestHash, () -> generateAndCache(digestHash, digest.get()), UnaryOperator.identity());
        } catch (RuntimeException failure) {
            logFailure(failure.getClass().getSimpleName() + " " + failure.getMessage());
            return createUnavailableResponse();
        }
    }

    private Optional<String> buildDigest() {
        return digestBuilder.build(
                operatorTodoService.findTodos(), operatorAreaService.findAreas(), operatorUpdateService.findUpdates(1));
    }

    // 캐시 재확인 > Claude 호출 > 검증 > 캐시 저장 (실패도 짧게 저장)
    private BriefingResponse generateAndCache(String digestHash, String digest) {
        Optional<BriefingResponse> cachedBriefing = briefingCache.find(digestHash);
        if (cachedBriefing.isPresent()) {
            return cachedBriefing.get();
        }
        BriefingResponse briefing = generate(digest);
        briefingCache.put(digestHash, briefing, briefing.isAvailable() ? SUCCESS_TIME_TO_LIVE : FAILURE_TIME_TO_LIVE);
        return briefing;
    }

    // Claude 호출 > 검증, 거절이면 사유를 덧붙여 1회 재시도 (호출 기록은 성공·실패 공통)
    private BriefingResponse generate(String digest) {
        CallTrace callTrace = new CallTrace();
        try {
            Set<String> digestNumbers = BriefingNumberChecker.extractNumberTokens(digest);
            boolean hasTrendingAreas = digestBuilder.hasTrendingAreas(digest);
            String userMessage = DIGEST_OPENING_TAG + "\n" + digest + "\n" + DIGEST_CLOSING_TAG;
            for (int attemptNumber = 1; attemptNumber <= MAXIMUM_ATTEMPT_COUNT; attemptNumber++) {
                OperatorBriefingDraft draft = claudeClient.requestStructuredOutput(
                        new LlmRequest<>(
                                LlmTask.REPORT_SUMMARY, PipelineStep.S7, OPERATION_NAME, systemPrompt,
                                userMessage, OperatorBriefingDraft.class, MAXIMUM_OUTPUT_TOKENS),
                        callTrace);
                ValidationOutcome outcome = validate(draft, digestNumbers, hasTrendingAreas);
                if (outcome.rejectionReason() == null) {
                    return outcome.briefing();
                }
                logFailure("output rejected : " + outcome.rejectionReason());
                if (attemptNumber < MAXIMUM_ATTEMPT_COUNT) {
                    log.info("[operator briefing] retrying : attempt {} rejected", attemptNumber);
                    userMessage = userMessage + RETRY_NOTICE_PREFIX + outcome.rejectionReason();
                }
            }
            return createUnavailableResponse();
        } catch (RuntimeException failure) {
            logFailure(failure.getClass().getSimpleName() + " " + failure.getMessage());
            return createUnavailableResponse();
        } finally {
            saveCallTrace(callTrace);
        }
    }

    // 호출 기록 저장 (성공·실패 공통, 저장 실패가 브리핑을 막지 않음)
    private void saveCallTrace(CallTrace callTrace) {
        try {
            callLogRecorder.saveTrace(callTrace, null);
        } catch (RuntimeException failure) {
            logFailure("call trace not saved " + failure.getClass().getSimpleName());
        }
    }

    // 검증 결과: 통과면 briefing, 거절이면 rejectionReason (둘 중 하나만 값 있음)
    private record ValidationOutcome(BriefingResponse briefing, String rejectionReason) {
    }

    // 출력 검증 (비어 있음, topic 값·중복, 섹션당 문장 수, 길이) > 숫자 근거: 문장은 근거 없는 것만 제외, 요약은 거절
    private ValidationOutcome validate(
            OperatorBriefingDraft draft, Set<String> digestNumbers, boolean hasTrendingAreas) {
        Optional<String> rejectionReason = findFormatRejectionReason(draft);
        if (rejectionReason.isPresent()) {
            return new ValidationOutcome(null, rejectionReason.get());
        }
        Set<String> unknownSummaryNumbers = BriefingNumberChecker.findUnknownNumbers(draft.summary(), digestNumbers);
        if (!unknownSummaryNumbers.isEmpty()) {
            return new ValidationOutcome(null, "number not in digest " + unknownSummaryNumbers);
        }
        // 뜨는 지역이 없으면 그 소제목 제거, 문장이 다 빠진 섹션도 제거, 표시 순서는 topic 정의 순서
        List<BriefingSection> sections = draft.sections().stream()
                .filter(section -> hasTrendingAreas || !BriefingTopic.TRENDING_AREA.name().equals(section.topic()))
                .sorted(Comparator.comparingInt(section -> BriefingTopic.valueOf(section.topic()).ordinal()))
                .map(section -> new BriefingSection(
                        section.topic(), dropSentencesWithUnknownNumbers(section.topic(), section.sentences(), digestNumbers)))
                .filter(section -> !section.sentences().isEmpty())
                .toList();
        if (sections.isEmpty()) {
            return new ValidationOutcome(null, "no sentence left after dropping numbers not in digest");
        }
        return new ValidationOutcome(new BriefingResponse(
                true,
                DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(SeoulTime.toOffsetDateTime(clock.instant())),
                cleanSentence(draft.summary()), sections), null);
    }

    // 근거 없는 숫자가 든 문장 제외 (로그에는 숫자만)
    private List<String> dropSentencesWithUnknownNumbers(
            String topic, List<String> sentences, Set<String> digestNumbers) {
        List<String> keptSentences = new ArrayList<>();
        for (String sentence : sentences) {
            Set<String> unknownNumbers = BriefingNumberChecker.findUnknownNumbers(sentence, digestNumbers);
            if (unknownNumbers.isEmpty()) {
                keptSentences.add(cleanSentence(sentence));
            } else {
                log.warn("[operator briefing] sentence dropped : topic {} numbers not in digest {}",
                        topic, LogTextSanitizer.sanitize(unknownNumbers.toString()));
            }
        }
        return keptSentences;
    }

    Optional<String> findFormatRejectionReason(OperatorBriefingDraft draft) {
        if (draft == null || draft.summary() == null || draft.sections() == null) {
            return Optional.of("missing field");
        }
        if (draft.sections().isEmpty() || draft.sections().size() > BriefingTopic.values().length) {
            return Optional.of("section count out of 1.." + BriefingTopic.values().length);
        }
        Set<String> seenTopics = new HashSet<>();
        for (OperatorBriefingDraft.Section section : draft.sections()) {
            if (section == null || section.topic() == null || section.sentences() == null) {
                return Optional.of("missing field");
            }
            if (!BriefingTopic.isKnown(section.topic())) {
                return Optional.of("unknown topic");
            }
            if (!seenTopics.add(section.topic())) {
                return Optional.of("duplicate topic");
            }
            if (section.sentences().size() < MINIMUM_SENTENCE_COUNT || section.sentences().size() > MAXIMUM_SENTENCE_COUNT) {
                return Optional.of("sentence count out of 1..2");
            }
        }
        List<String> sentences = Stream.concat(
                        Stream.of(draft.summary()), draft.sections().stream().flatMap(section -> section.sentences().stream()))
                .toList();
        if (sentences.stream().anyMatch(sentence -> sentence == null || cleanSentence(sentence).isEmpty())) {
            return Optional.of("blank sentence");
        }
        if (codePointLength(draft.summary()) > MAXIMUM_SUMMARY_LENGTH
                || sentences.stream().skip(1).anyMatch(sentence -> codePointLength(sentence) > MAXIMUM_SENTENCE_LENGTH)) {
            return Optional.of("sentence too long");
        }
        return Optional.empty();
    }

    private int codePointLength(String sentence) {
        String cleanedSentence = cleanSentence(sentence);
        return cleanedSentence.codePointCount(0, cleanedSentence.length());
    }

    private String cleanSentence(String sentence) {
        return OutputTextCleaner.clean(sentence, NO_TRUNCATION_LENGTH);
    }

    private BriefingResponse createUnavailableResponse() {
        return new BriefingResponse(false, DateTimeFormatter.ISO_OFFSET_DATE_TIME
                .format(SeoulTime.toOffsetDateTime(clock.instant())), "", List.of());
    }

    // 로그: 영어 한 줄, 외부 값 정리
    private void logFailure(String cause) {
        log.warn("[operator briefing] failed : {}", LogTextSanitizer.sanitize(cause));
    }

    private String hashDigest(String digest) {
        try {
            byte[] hashBytes = MessageDigest.getInstance("SHA-256").digest(digest.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashBytes);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }
}
