package kr.twinfang.seoulit.operator;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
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
import kr.twinfang.seoulit.operator.BriefingStore.StoredBriefing;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingSection;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 운영자 AI 브리핑: 할 일·뜨는 지역·새 소식 > digest > Claude(주간 요약과 같은 모델 설정) > 형식·숫자 검증 > DB 저장
 * 저장본이 있으면 바로 반환하고 digest 확인·재생성은 뒤에서(stale-while-revalidate), 실패는 예외 대신 isAvailable=false
 */
@Slf4j
@Service
public class OperatorBriefingService {

    private static final String SYSTEM_PROMPT_FILE_NAME = "operator-briefing-system.txt";
    private static final String OPERATION_NAME = "operator_briefing";
    private static final long MAXIMUM_OUTPUT_TOKENS = 1500;
    private static final String DIGEST_OPENING_TAG = "<digest>";
    private static final String DIGEST_CLOSING_TAG = "</digest>";
    // 저장본이 있을 때 digest 확인(데이터 서버 호출 포함)을 다시 시작하는 최소 간격
    private static final Duration REFRESH_CHECK_INTERVAL = Duration.ofMinutes(5);
    // 실패한 digest 를 다시 시도하지 않는 시간 (화면을 열 때마다 Claude 를 다시 부르지 않게)
    private static final Duration FAILURE_RETRY_DELAY = Duration.ofMinutes(5);
    private static final int MAXIMUM_FAILURE_MEMO_COUNT = 20;
    private static final int MAXIMUM_SUMMARY_LENGTH = 120;
    private static final int MAXIMUM_SENTENCE_LENGTH = 100;
    // 결론 목표 길이 (프롬프트는 40자 안팎): 넘으면 한 번 재시도, 마지막 시도는 MAXIMUM_SUMMARY_LENGTH 이내면 통과
    private static final int PREFERRED_MAXIMUM_SUMMARY_LENGTH = 50;
    // Claude 호출 최대 횟수 (최초 1회 + 거절 사유를 덧붙인 재시도 1회)
    private static final int MAXIMUM_ATTEMPT_COUNT = 2;
    private static final String SUMMARY_TOO_LONG_REASON = "summary longer than 50 characters";
    private static final String SUMMARY_TOO_LONG_RETRY_NOTICE =
            "\n\n이전 응답의 summary가 너무 길었다. 40자 안팎 1문장으로, 핵심 장소 1곳과 가장 큰 할 일 1개(숫자 포함)만 담아 다시 작성하라.";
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
    private final BriefingStore briefingStore;
    // 뒤에서 digest 를 확인·재생성하는 실행기
    private final Executor refreshExecutor;
    // 같은 digest 의 동시 요청은 Claude 를 한 번만 부름
    private final SingleFlight<BriefingResponse> singleFlight = new SingleFlight<>();
    // 뒤 갱신은 한 번에 1건, 시작 간격 제한
    private final AtomicBoolean isRefreshRunning = new AtomicBoolean();
    private volatile Instant lastRefreshStartedAt = Instant.MIN;
    // digest 해시 > 실패 후 재시도 가능 시각
    private final Map<String, Instant> retryAllowedAtByDigestHash = new ConcurrentHashMap<>();

    @Autowired
    public OperatorBriefingService(
            OperatorTodoService operatorTodoService,
            OperatorAreaService operatorAreaService,
            OperatorUpdateService operatorUpdateService,
            OperatorBriefingDigestBuilder digestBuilder,
            ClaudeClient claudeClient,
            CallLogRecorder callLogRecorder,
            PromptTemplateLoader promptTemplateLoader,
            BriefingStore briefingStore) {
        this(operatorTodoService, operatorAreaService, operatorUpdateService, digestBuilder, claudeClient,
                callLogRecorder, promptTemplateLoader, briefingStore, Clock.system(SeoulTime.ZONE_ID),
                Executors.newSingleThreadExecutor(runnable -> {
                    Thread thread = new Thread(runnable, "operator-briefing-refresh");
                    thread.setDaemon(true);
                    return thread;
                }));
    }

    // 테스트용: 시계·갱신 실행기 교체
    OperatorBriefingService(
            OperatorTodoService operatorTodoService,
            OperatorAreaService operatorAreaService,
            OperatorUpdateService operatorUpdateService,
            OperatorBriefingDigestBuilder digestBuilder,
            ClaudeClient claudeClient,
            CallLogRecorder callLogRecorder,
            PromptTemplateLoader promptTemplateLoader,
            BriefingStore briefingStore,
            Clock clock,
            Executor refreshExecutor) {
        this.operatorTodoService = operatorTodoService;
        this.operatorAreaService = operatorAreaService;
        this.operatorUpdateService = operatorUpdateService;
        this.digestBuilder = digestBuilder;
        this.claudeClient = claudeClient;
        this.callLogRecorder = callLogRecorder;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
        this.clock = clock;
        this.briefingStore = briefingStore;
        this.refreshExecutor = refreshExecutor;
    }

    /**
     * 브리핑 조회: 저장본 있음 > 즉시 반환 + 뒤에서 갱신 확인 / 저장본 없음 > digest 구성 > 생성 (실패하면 isAvailable=false)
     */
    public BriefingResponse findBriefing() {
        try {
            Optional<StoredBriefing> latestBriefing = briefingStore.findLatest();
            if (latestBriefing.isPresent()) {
                startRefreshInBackground(latestBriefing.get().digestHash());
                return latestBriefing.get().response();
            }
            return generateFirstBriefing();
        } catch (RuntimeException failure) {
            logFailure(failure.getClass().getSimpleName() + " " + failure.getMessage());
            return createUnavailableResponse();
        }
    }

    // 저장본이 전혀 없을 때만 기다림: digest 구성 > (같은 digest 동시 요청은 1회) 생성
    private BriefingResponse generateFirstBriefing() {
        Optional<String> digest = buildDigest();
        if (digest.isEmpty()) {
            return createUnavailableResponse();
        }
        String digestHash = hashDigest(digest.get());
        if (isRetryBlocked(digestHash)) {
            return createUnavailableResponse();
        }
        return singleFlight.run(
                digestHash, () -> generateAndSave(digestHash, digest.get()), UnaryOperator.identity());
    }

    // 뒤 갱신 시작: 이미 실행 중이거나 최근에 시작했으면 건너뜀
    private void startRefreshInBackground(String storedDigestHash) {
        Instant now = clock.instant();
        if (now.isBefore(lastRefreshStartedAt.plus(REFRESH_CHECK_INTERVAL))
                || !isRefreshRunning.compareAndSet(false, true)) {
            return;
        }
        lastRefreshStartedAt = now;
        try {
            refreshExecutor.execute(() -> {
                try {
                    refreshIfDigestChanged(storedDigestHash);
                } catch (RuntimeException failure) {
                    logFailure("refresh " + failure.getClass().getSimpleName() + " " + failure.getMessage());
                } finally {
                    isRefreshRunning.set(false);
                }
            });
        } catch (RuntimeException failure) {
            isRefreshRunning.set(false);
            throw failure;
        }
    }

    // digest 해시가 저장본과 같으면 끝, 다르면 새로 생성해 저장
    private void refreshIfDigestChanged(String storedDigestHash) {
        Optional<String> digest = buildDigest();
        if (digest.isEmpty()) {
            return;
        }
        String digestHash = hashDigest(digest.get());
        if (digestHash.equals(storedDigestHash) || isRetryBlocked(digestHash)) {
            return;
        }
        singleFlight.run(digestHash, () -> generateAndSave(digestHash, digest.get()), UnaryOperator.identity());
    }

    private Optional<String> buildDigest() {
        return digestBuilder.build(
                operatorTodoService.findTodos(), operatorAreaService.findAreas(), operatorUpdateService.findUpdates(1));
    }

    private boolean isRetryBlocked(String digestHash) {
        Instant retryAllowedAt = retryAllowedAtByDigestHash.get(digestHash);
        return retryAllowedAt != null && clock.instant().isBefore(retryAllowedAt);
    }

    // 저장 재확인 > Claude 호출 > 검증 > 성공만 DB 저장 (실패는 재시도 시각만 메모리에 기록)
    private BriefingResponse generateAndSave(String digestHash, String digest) {
        Optional<StoredBriefing> latestBriefing = briefingStore.findLatest();
        if (latestBriefing.isPresent() && latestBriefing.get().digestHash().equals(digestHash)) {
            return latestBriefing.get().response();
        }
        BriefingResponse briefing = generate(digest);
        if (briefing.isAvailable()) {
            briefingStore.save(digestHash, briefing);
        } else {
            if (retryAllowedAtByDigestHash.size() >= MAXIMUM_FAILURE_MEMO_COUNT) {
                retryAllowedAtByDigestHash.clear();
            }
            retryAllowedAtByDigestHash.put(digestHash, clock.instant().plus(FAILURE_RETRY_DELAY));
        }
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
                    // 결론이 너무 길면 한 번 재시도 (마지막 시도는 그대로 통과)
                    if (attemptNumber < MAXIMUM_ATTEMPT_COUNT
                            && codePointLength(outcome.briefing().summary()) > PREFERRED_MAXIMUM_SUMMARY_LENGTH) {
                        logFailure("output rejected : " + SUMMARY_TOO_LONG_REASON);
                        userMessage = userMessage + SUMMARY_TOO_LONG_RETRY_NOTICE;
                        continue;
                    }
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

    // 프롬프트 본문 + digest 해시: 프롬프트가 바뀌면 저장본과 달라져 다시 생성됨
    private String hashDigest(String digest) {
        try {
            byte[] hashBytes = MessageDigest.getInstance("SHA-256")
                    .digest((systemPrompt + "\n" + digest).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashBytes);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }
}
