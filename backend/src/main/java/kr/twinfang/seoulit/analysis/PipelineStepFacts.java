package kr.twinfang.seoulit.analysis;

/**
 * 단계 요약 값(detailFacts)의 키: 화면이 자기 언어 문장으로 만드는 언어 중립 값 (DEV-SPEC 12.11)
 */
public final class PipelineStepFacts {

    // S1: 읽은 영상 글 글자 수, 썸네일 여부
    public static final String CHARACTER_COUNT = "characterCount";
    public static final String HAS_THUMBNAIL = "hasThumbnail";
    // S2: 찾은 장소 이름(앞 5개), S2·S4: 추출한 장소 수
    public static final String PLACE_NAMES = "placeNames";
    public static final String PLACE_COUNT = "placeCount";
    // S2: 지시문 의심을 낸 신호 (MODEL, PATTERN)
    public static final String IGNORED_INSTRUCTION_SIGNALS = "ignoredInstructionSignals";
    // S3: 공식 후보 수, 검색 방식 (HYBRID, KEYWORD_ONLY)
    public static final String CANDIDATE_COUNT = "candidateCount";
    public static final String RETRIEVAL_MODE = "retrievalMode";
    // S4: 대조된 장소 수
    public static final String MATCHED_COUNT = "matchedCount";
    // S5: 공식 상세를 받은 장소 수
    public static final String OFFICIAL_DETAIL_COUNT = "officialDetailCount";
    // S6: 실제 도시데이터 수, 예시 값 수
    public static final String LIVE_COUNT = "liveCount";
    public static final String SAMPLE_COUNT = "sampleCount";
    // 공통: 실행된 대체 동작(FallbackKind 이름), 시간 한도로 축소 실행했으면 true
    public static final String FALLBACKS = "fallbacks";
    public static final String IS_TIME_LIMITED = "isTimeLimited";

    private PipelineStepFacts() {
    }
}
