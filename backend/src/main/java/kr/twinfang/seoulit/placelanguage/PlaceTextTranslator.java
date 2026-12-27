package kr.twinfang.seoulit.placelanguage;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 장소 글 번역: 저장된 번역 확인 > 하루 한도 확인 > Claude 호출(칸 묶음 1회) > 숫자·URL·한글·영어 본문 검사 > 저장
 * 시간 초과·실패·한도 초과면 빈 결과 (호출하는 쪽이 원문을 씀), 같은 묶음 동시 요청은 호출 1건으로 합침
 */
@Slf4j
@Service
public class PlaceTextTranslator {

    private static final String SYSTEM_PROMPT_FILE_NAME = "place-translation-system.txt";
    private static final String OPERATION_NAME = "translate_place_texts";
    private static final long MAXIMUM_OUTPUT_TOKENS = 4000;
    // 화면이 번역을 기다리는 최대 시간 (넘으면 원문, 호출은 계속되어 다음 요청에 저장값 사용)
    private static final long MAXIMUM_WAIT_SECONDS = 8;
    // 실패한 묶음을 다시 호출하지 않는 시간
    private static final Duration FAILURE_RETRY_DELAY = Duration.ofMinutes(2);
    // 검사에서 버려진 칸을 다시 요청할 때 덧붙이는 지시
    private static final String RETRY_INSTRUCTION = "Your previous answer for these fields was rejected. "
            + "Write every field only in the target language (no Korean characters, not English unless the target is English) "
            + "and keep every digit group exactly as digits (for example 12월 becomes 12 plus the month name).";
    // 일부 칸만 버려진 묶음을 다시 호출하지 않는 시간
    private static final Duration PARTIAL_FAILURE_RETRY_DELAY = Duration.ofMinutes(10);
    private static final String SOURCE_TEXTS_CLOSING_TAG = "</source_texts>";
    private static final String ESCAPED_CLOSING_TAG = "<\\/source_texts>";
    private static final TypeReference<Map<String, String>> TEXT_BY_FIELD_TYPE = new TypeReference<>() {
    };

    private final ClaudeClient claudeClient;
    private final PlaceTranslationRepository placeTranslationRepository;
    private final PlaceTranslationDailyCallLimiter dailyCallLimiter;
    private final AnalysisResultStore analysisResultStore;
    private final ObjectMapper objectMapper;
    private final String systemPrompt;
    private final ExecutorService executorService = Executors.newVirtualThreadPerTaskExecutor();
    private final Map<String, CompletableFuture<Map<String, String>>> runningByKey = new ConcurrentHashMap<>();
    private final Map<String, Instant> failedUntilByKey = new ConcurrentHashMap<>();

    public PlaceTextTranslator(
            ClaudeClient claudeClient,
            PlaceTranslationRepository placeTranslationRepository,
            PlaceTranslationDailyCallLimiter dailyCallLimiter,
            AnalysisResultStore analysisResultStore,
            ObjectMapper objectMapper,
            PromptTemplateLoader promptTemplateLoader) {
        this.claudeClient = claudeClient;
        this.placeTranslationRepository = placeTranslationRepository;
        this.dailyCallLimiter = dailyCallLimiter;
        this.analysisResultStore = analysisResultStore;
        this.objectMapper = objectMapper;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
    }

    /**
     * 칸 이름 > 원문 묶음을 화면 언어로 번역 (검사를 통과한 칸만 담김, 실패하면 빈 맵)
     * 저장된 번역에 빠진 칸(검사에서 버려졌던 칸)은 그 칸만 다시 번역해 저장본에 합침
     */
    public Map<String, String> translate(String placeId, String language, Map<String, String> sourceTextByField) {
        if (sourceTextByField.isEmpty() || VisitSeoulLanguages.findSupportedLanguage(language).isEmpty()) {
            return Map.of();
        }
        String storedKey = buildTranslationKey(placeId, language, sourceTextByField);
        Map<String, String> storedTextByField = findStored(storedKey).orElse(Map.of());
        Map<String, String> missingSourceByField = new LinkedHashMap<>(sourceTextByField);
        missingSourceByField.keySet().removeAll(storedTextByField.keySet());
        if (missingSourceByField.isEmpty()) {
            return storedTextByField;
        }
        String missingKey = buildTranslationKey(placeId, language, missingSourceByField);
        if (isRecentlyFailed(missingKey)) {
            return storedTextByField;
        }
        Map<String, String> newTextByField = waitForTranslation(
                missingKey, storedKey, placeId, language, sourceTextByField, missingSourceByField);
        if (newTextByField.isEmpty()) {
            return storedTextByField;
        }
        Map<String, String> mergedTextByField = new LinkedHashMap<>(storedTextByField);
        mergedTextByField.putAll(newTextByField);
        return mergedTextByField;
    }

    /**
     * 칸 이름 > 원문 묶음의 저장된 번역만 바로 돌려줌 (응답을 늦추지 않음), 저장 안 된 칸은 뒤에서 번역해 다음 요청부터 사용
     * 같은 장소의 translate와 같은 저장소·키·검사·하루 한도를 씀
     */
    public Map<String, String> findStoredOrTranslateInBackground(
            String placeId, String language, Map<String, String> sourceTextByField) {
        if (sourceTextByField.isEmpty() || VisitSeoulLanguages.findSupportedLanguage(language).isEmpty()) {
            return Map.of();
        }
        String storedKey = buildTranslationKey(placeId, language, sourceTextByField);
        Map<String, String> storedTextByField = findStored(storedKey).orElse(Map.of());
        Map<String, String> missingSourceByField = new LinkedHashMap<>(sourceTextByField);
        missingSourceByField.keySet().removeAll(storedTextByField.keySet());
        String missingKey = buildTranslationKey(placeId, language, missingSourceByField);
        if (!missingSourceByField.isEmpty() && !isRecentlyFailed(missingKey)
                && runningByKey.putIfAbsent(missingKey, new CompletableFuture<>()) == null) {
            startTranslation(missingKey, storedKey, placeId, language, sourceTextByField, missingSourceByField);
        }
        return storedTextByField;
    }

    /**
     * 장소 이름 목록의 저장된 번역 (장소 ID > 번역한 이름, 저장된 것만)
     */
    public Map<String, String> findStoredNames(Map<String, String> koreanNameByPlaceId, String language) {
        Map<String, String> keyByPlaceId = new HashMap<>();
        koreanNameByPlaceId.forEach((placeId, koreanName) ->
                keyByPlaceId.put(placeId, buildTranslationKey(placeId, language, Map.of(NAME_FIELD, koreanName))));
        Map<String, String> translatedNameByPlaceId = new HashMap<>();
        placeTranslationRepository.findAllById(keyByPlaceId.values()).forEach(entry ->
                readJson(entry.getTranslatedJson()).map(texts -> texts.get(NAME_FIELD)).ifPresent(name ->
                        translatedNameByPlaceId.put(entry.getPlaceId(), name)));
        return translatedNameByPlaceId;
    }

    /**
     * 장소 이름 묶음을 뒤에서 번역해 저장 (기다리지 않음, 다음 요청부터 findStoredNames로 읽음)
     */
    public void translateNamesInBackground(Map<String, String> koreanNameByPlaceId, String language) {
        startNamesTranslation(koreanNameByPlaceId, language);
    }

    /**
     * 장소 이름 묶음의 번역 (장소 ID > 번역한 이름): 저장된 것 + 없는 것은 최대 대기 시간 안에 번역, 못 한 이름은 빠짐
     */
    public Map<String, String> translateNames(Map<String, String> koreanNameByPlaceId, String language) {
        if (koreanNameByPlaceId.isEmpty() || VisitSeoulLanguages.findSupportedLanguage(language).isEmpty()) {
            return Map.of();
        }
        Map<String, String> translatedNameByPlaceId = new HashMap<>(findStoredNames(koreanNameByPlaceId, language));
        Map<String, String> missingNameByPlaceId = new LinkedHashMap<>(koreanNameByPlaceId);
        missingNameByPlaceId.keySet().removeAll(translatedNameByPlaceId.keySet());
        CompletableFuture<Map<String, String>> runningFuture = startNamesTranslation(missingNameByPlaceId, language);
        if (runningFuture == null) {
            return translatedNameByPlaceId;
        }
        try {
            translatedNameByPlaceId.putAll(runningFuture.get(MAXIMUM_WAIT_SECONDS, TimeUnit.SECONDS));
        } catch (TimeoutException timeout) {
            log.warn("[place translation] slow : names answered with original after {}s", MAXIMUM_WAIT_SECONDS);
        } catch (InterruptedException interruption) {
            Thread.currentThread().interrupt();
        } catch (ExecutionException failure) {
            log.warn("[place translation] names failed : {}", failure.getClass().getSimpleName());
        }
        return translatedNameByPlaceId;
    }

    // 이름 묶음 호출 시작 (같은 묶음이 진행 중이면 그 호출에 합류, 최근 실패·한도 초과·빈 묶음이면 null)
    private CompletableFuture<Map<String, String>> startNamesTranslation(
            Map<String, String> koreanNameByPlaceId, String language) {
        if (koreanNameByPlaceId.isEmpty()) {
            return null;
        }
        String batchKey = "names:" + language + ":" + hash(new TreeMap<>(koreanNameByPlaceId));
        if (isRecentlyFailed(batchKey)) {
            return null;
        }
        CompletableFuture<Map<String, String>> ownFuture = new CompletableFuture<>();
        CompletableFuture<Map<String, String>> runningFuture = runningByKey.putIfAbsent(batchKey, ownFuture);
        if (runningFuture != null) {
            return runningFuture;
        }
        if (!dailyCallLimiter.tryAcquire()) {
            log.warn("[place translation] rejected : daily call limit reached");
            finishFailed(batchKey);
            return null;
        }
        executorService.execute(() -> {
            Map<String, String> translatedNameByPlaceId =
                    callAndValidate(language, new LinkedHashMap<>(koreanNameByPlaceId), true);
            translatedNameByPlaceId.forEach((placeId, name) -> save(
                    buildTranslationKey(placeId, language, Map.of(NAME_FIELD, koreanNameByPlaceId.get(placeId))),
                    placeId, language, hash(new TreeMap<>(Map.of(NAME_FIELD, koreanNameByPlaceId.get(placeId)))),
                    Map.of(NAME_FIELD, name)));
            finishWith(batchKey, translatedNameByPlaceId);
        });
        return ownFuture;
    }

    // 영어 표기를 허용하는 이름 칸
    private static final Set<String> NAME_FIELDS = Set.of("title", "name", "venue");
    // 이름으로 보는 칸 이름 접두어 (지하철 역 이름: subwayStation.0, subwayStation.1)
    private static final String STATION_NAME_FIELD_PREFIX = "subwayStation";

    /** 이름 1건의 칸 이름 (이름 묶음 저장과 읽기 공통) */
    public static final String NAME_FIELD = "name";

    // 진행 중인 호출에 합류 > 최대 대기 후 빈 결과 (새로 번역한 칸만 돌려줌)
    private Map<String, String> waitForTranslation(
            String missingKey, String storedKey, String placeId, String language,
            Map<String, String> fullSourceByField, Map<String, String> missingSourceByField) {
        CompletableFuture<Map<String, String>> ownFuture = new CompletableFuture<>();
        CompletableFuture<Map<String, String>> runningFuture = runningByKey.putIfAbsent(missingKey, ownFuture);
        if (runningFuture == null) {
            startTranslation(missingKey, storedKey, placeId, language, fullSourceByField, missingSourceByField);
        }
        try {
            return (runningFuture != null ? runningFuture : ownFuture).get(MAXIMUM_WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (TimeoutException timeout) {
            log.warn("[place translation] slow : answered with original text after {}s", MAXIMUM_WAIT_SECONDS);
            return Map.of();
        } catch (InterruptedException interruption) {
            Thread.currentThread().interrupt();
            return Map.of();
        } catch (ExecutionException failure) {
            return Map.of();
        }
    }

    // 한도 확인 > 비동기 호출 > 저장본에 합쳐 저장 (성공·실패 공통으로 진행 목록에서 제거)
    private void startTranslation(
            String missingKey, String storedKey, String placeId, String language,
            Map<String, String> fullSourceByField, Map<String, String> missingSourceByField) {
        if (!dailyCallLimiter.tryAcquire()) {
            log.warn("[place translation] rejected : daily call limit reached");
            finishFailed(missingKey);
            return;
        }
        executorService.execute(() -> {
            Map<String, String> translatedTextByField = callAndValidate(language, missingSourceByField, false);
            if (!translatedTextByField.isEmpty()) {
                Map<String, String> mergedTextByField =
                        new LinkedHashMap<>(findStored(storedKey).orElse(Map.of()));
                mergedTextByField.putAll(translatedTextByField);
                save(storedKey, placeId, language, hash(new TreeMap<>(fullSourceByField)), mergedTextByField);
            }
            markStillMissingAsFailed(placeId, language, missingSourceByField, translatedTextByField);
            finishWith(missingKey, translatedTextByField);
        });
    }

    // 재시도 후에도 버려진 칸은 한동안 다시 호출하지 않음 (같은 칸을 조회마다 반복 호출하지 않기 위함)
    private void markStillMissingAsFailed(
            String placeId, String language, Map<String, String> missingSourceByField,
            Map<String, String> translatedTextByField) {
        Map<String, String> stillMissingSourceByField = new LinkedHashMap<>(missingSourceByField);
        stillMissingSourceByField.keySet().removeAll(translatedTextByField.keySet());
        if (!stillMissingSourceByField.isEmpty() && !translatedTextByField.isEmpty()) {
            failedUntilByKey.put(
                    buildTranslationKey(placeId, language, stillMissingSourceByField),
                    Instant.now().plus(PARTIAL_FAILURE_RETRY_DELAY));
        }
    }

    private void finishWith(String key, Map<String, String> translatedTextByField) {
        if (translatedTextByField.isEmpty()) {
            failedUntilByKey.put(key, Instant.now().plus(FAILURE_RETRY_DELAY));
        }
        CompletableFuture<Map<String, String>> future = runningByKey.remove(key);
        if (future != null) {
            future.complete(translatedTextByField);
        }
    }

    private void finishFailed(String key) {
        finishWith(key, Map.of());
    }

    // Claude 호출 > 칸별 검사 > 버려진 칸만 1회 재호출 (실패는 빈 결과, 호출 기록 저장은 성공·실패 공통)
    private Map<String, String> callAndValidate(
            String language, Map<String, String> sourceTextByField, boolean isNameBatch) {
        CallTrace callTrace = new CallTrace();
        try {
            Map<String, String> rejectionReasonByField = new LinkedHashMap<>();
            Map<String, String> validTextByField = requestAndValidate(
                    language, sourceTextByField, isNameBatch, callTrace, null, rejectionReasonByField);
            Map<String, String> rejectedSourceByField = new LinkedHashMap<>(sourceTextByField);
            rejectedSourceByField.keySet().removeAll(validTextByField.keySet());
            if (!rejectedSourceByField.isEmpty() && dailyCallLimiter.tryAcquire()) {
                Map<String, String> retriedTextByField = requestAndValidate(
                        language, rejectedSourceByField, isNameBatch, callTrace,
                        buildRetryInstruction(rejectionReasonByField), new LinkedHashMap<>());
                Map<String, String> mergedTextByField = new LinkedHashMap<>(validTextByField);
                mergedTextByField.putAll(retriedTextByField);
                return mergedTextByField;
            }
            return validTextByField;
        } catch (RuntimeException failure) {
            log.warn("[place translation] failed : {}", failure.getClass().getSimpleName());
            return Map.of();
        } finally {
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    private Map<String, String> requestAndValidate(
            String language, Map<String, String> sourceTextByField, boolean isNameBatch, CallTrace callTrace,
            String extraInstruction, Map<String, String> rejectionReasonByField) {
        TranslatedTextList output = claudeClient.requestStructuredOutput(
                new LlmRequest<>(
                        LlmTask.PLACE_TRANSLATION, PipelineStep.S5, OPERATION_NAME, systemPrompt,
                        buildUserMessage(language, sourceTextByField, extraInstruction), TranslatedTextList.class,
                        MAXIMUM_OUTPUT_TOKENS),
                callTrace);
        return keepValidTranslations(sourceTextByField, output, language, isNameBatch, rejectionReasonByField);
    }

    // 버려진 칸 > 재요청 지시 (칸마다 버려진 이유)
    private static String buildRetryInstruction(Map<String, String> rejectionReasonByField) {
        StringBuilder instruction = new StringBuilder(RETRY_INSTRUCTION);
        rejectionReasonByField.forEach((field, reason) ->
                instruction.append(" Field ").append(field).append(": ").append(reason).append('.'));
        return instruction.toString();
    }

    /**
     * 칸별 검사: 원래 있던 칸, 비어 있지 않음, 숫자·URL 같음, 한글 안 남음(화면이 ko가 아닐 때), 긴 글이 영어 본문 아님(es·fr·de) (하나라도 어기면 그 칸은 버림)
     */
    static Map<String, String> keepValidTranslations(
            Map<String, String> sourceTextByField, TranslatedTextList output, String language) {
        return keepValidTranslations(sourceTextByField, output, language, false);
    }

    // isNameBatch: 모든 칸이 이름 (영어 표기 허용)
    static Map<String, String> keepValidTranslations(
            Map<String, String> sourceTextByField, TranslatedTextList output, String language, boolean isNameBatch) {
        return keepValidTranslations(sourceTextByField, output, language, isNameBatch, new LinkedHashMap<>());
    }

    // rejectionReasonByField: 버려진 칸 > 이유 (재요청 지시에 씀)
    static Map<String, String> keepValidTranslations(
            Map<String, String> sourceTextByField, TranslatedTextList output, String language, boolean isNameBatch,
            Map<String, String> rejectionReasonByField) {
        Map<String, String> validTextByField = new LinkedHashMap<>();
        if (output == null || output.entries() == null) {
            return validTextByField;
        }
        for (TranslatedTextList.Entry entry : output.entries()) {
            String sourceText = entry == null || entry.field() == null ? null : sourceTextByField.get(entry.field());
            String translatedText = entry == null || entry.text() == null ? "" : entry.text().strip();
            String rejectionReason = sourceText == null ? "unknown field"
                    : findRejectionReason(sourceText, translatedText, language, isNameBatch || isNameField(entry.field()));
            if (rejectionReason == null) {
                validTextByField.put(entry.field(), translatedText);
            } else {
                log.warn("[place translation] rejected : field={} language={} reason={}",
                        entry == null ? null : entry.field(), language, rejectionReason);
                if (sourceText != null) {
                    rejectionReasonByField.put(entry.field(), rejectionReason);
                }
            }
        }
        return validTextByField;
    }

    // 검사에 걸리면 이유(영어 문구, 재요청 지시에 그대로 씀), 통과면 null
    private static String findRejectionReason(String sourceText, String translatedText, String language, boolean isName) {
        if (translatedText.isEmpty()) {
            return "the answer was empty";
        }
        if (!TranslationNumberGuard.hasSameNumbersAndUrls(sourceText, translatedText)) {
            return "numbers or URLs differ from the source; keep every digit group exactly as in the source";
        }
        if (!VisitSeoulLanguages.KOREAN.equals(language) && ScreenLanguageText.containsHangul(translatedText)) {
            return "the answer still contains Korean characters; transliterate names with the target script or Latin letters";
        }
        if (!isName && EnglishBodyDetector.isEnglishBody(translatedText, language)) {
            return "the answer is English, not the target language";
        }
        return null;
    }

    private static boolean isNameField(String field) {
        return NAME_FIELDS.contains(field) || field.startsWith(STATION_NAME_FIELD_PREFIX);
    }

    // 원문은 JSON 문자열로만 넣고 닫는 태그는 무력화 (원문은 지시가 아님)
    private String buildUserMessage(String language, Map<String, String> sourceTextByField, String extraInstruction) {
        try {
            String sourceJson = objectMapper.writeValueAsString(sourceTextByField)
                    .replace(SOURCE_TEXTS_CLOSING_TAG, ESCAPED_CLOSING_TAG);
            return "Target language: " + VisitSeoulLanguages.toEnglishName(language) + " (" + language + ")\n"
                    + (extraInstruction == null ? "" : extraInstruction + "\n")
                    + "<source_texts>\n" + sourceJson + "\n" + SOURCE_TEXTS_CLOSING_TAG;
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize source texts", exception);
        }
    }

    private Optional<Map<String, String>> findStored(String translationKey) {
        return placeTranslationRepository.findById(translationKey)
                .flatMap(entry -> readJson(entry.getTranslatedJson()))
                .filter(texts -> !texts.isEmpty());
    }

    private void save(String translationKey, String placeId, String language, String sourceHash,
            Map<String, String> translatedTextByField) {
        try {
            placeTranslationRepository.save(PlaceTranslationEntry.create(
                    translationKey, placeId, language, sourceHash, objectMapper.writeValueAsString(translatedTextByField)));
        } catch (JsonProcessingException | RuntimeException failure) {
            // 저장 실패는 이번 응답에 영향 없음 (다음에 다시 번역)
            log.warn("[place translation] save failed : {}", failure.getClass().getSimpleName());
        }
    }

    private Optional<Map<String, String>> readJson(String json) {
        try {
            return Optional.of(objectMapper.readValue(json, TEXT_BY_FIELD_TYPE));
        } catch (JsonProcessingException exception) {
            return Optional.empty();
        }
    }

    private boolean isRecentlyFailed(String key) {
        Instant failedUntil = failedUntilByKey.get(key);
        if (failedUntil == null) {
            return false;
        }
        if (Instant.now().isAfter(failedUntil)) {
            failedUntilByKey.remove(key);
            return false;
        }
        return true;
    }

    private String buildTranslationKey(String placeId, String language, Map<String, String> sourceTextByField) {
        return placeId + ":" + language + ":" + hash(new TreeMap<>(sourceTextByField));
    }

    // 칸 이름 순서로 정렬한 원문 묶음 > SHA-256 16진수
    private static String hash(Map<String, String> sortedSourceTextByField) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            sortedSourceTextByField.forEach((field, text) ->
                    digest.update((field + "\u0000" + text + "\u0000").getBytes(StandardCharsets.UTF_8)));
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }
}
