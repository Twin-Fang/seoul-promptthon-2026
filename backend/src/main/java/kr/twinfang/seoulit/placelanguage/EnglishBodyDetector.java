package kr.twinfang.seoulit.placelanguage;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * 번역문이 요청 언어 대신 영어 본문인지 판별: 영어 불용어 비율 <-> 요청 언어 불용어 비율 (es, fr, de만)
 * 짧은 글(이름 등)은 판단하지 않고, 불확실하면 거부 쪽
 */
public final class EnglishBodyDetector {

    // 이 단어 수 미만은 이름·짧은 표기로 보고 검사 안 함
    private static final int MINIMUM_WORD_COUNT = 6;
    // 이 단어 수 이상인데 요청 언어 불용어가 하나도 없으면 불확실 > 거부
    private static final int NO_TARGET_SIGNAL_WORD_COUNT = 12;
    // 영어 불용어 비율이 이 이상이고 요청 언어보다 높으면 영어 본문
    private static final double ENGLISH_RATIO_THRESHOLD = 0.12;

    private static final Pattern WORD_PATTERN = Pattern.compile("\\p{L}+(?:'\\p{L}+)?");

    // 다른 언어와 겹치는 단어(a, an, in, on, as, was, will, die)는 뺌
    private static final Set<String> ENGLISH_STOPWORDS = Set.of(
            "the", "and", "of", "to", "is", "are", "were", "with", "for", "that", "this", "from", "by", "at",
            "it", "its", "be", "been", "has", "have", "which", "their", "his", "you", "your", "not", "also");

    private static final Map<String, Set<String>> TARGET_STOPWORDS_BY_LANGUAGE = Map.of(
            "es", Set.of("el", "la", "los", "las", "de", "del", "que", "y", "en", "un", "una", "con", "para",
                    "por", "se", "es", "su", "al", "como", "más"),
            "fr", Set.of("le", "la", "les", "de", "des", "du", "et", "en", "un", "une", "que", "pour", "dans",
                    "est", "avec", "sur", "au", "aux", "qui", "sont"),
            "de", Set.of("der", "den", "dem", "das", "und", "ist", "nicht", "mit", "von", "zu", "ein", "eine",
                    "für", "auf", "im", "auch", "sich", "es", "sind", "zum"));

    private EnglishBodyDetector() {
    }

    /**
     * 번역문이 요청 언어(es, fr, de)가 아닌 영어 본문인지 (다른 언어는 항상 false)
     */
    public static boolean isEnglishBody(String text, String language) {
        Set<String> targetStopwords = TARGET_STOPWORDS_BY_LANGUAGE.get(language);
        if (text == null || targetStopwords == null) {
            return false;
        }
        List<String> words = WORD_PATTERN.matcher(text.toLowerCase(Locale.ROOT)).results()
                .map(match -> match.group()).toList();
        if (words.size() < MINIMUM_WORD_COUNT) {
            return false;
        }
        double englishRatio = countIn(words, ENGLISH_STOPWORDS) / (double) words.size();
        long targetCount = countIn(words, targetStopwords);
        double targetRatio = targetCount / (double) words.size();
        boolean isClearlyEnglish = englishRatio >= ENGLISH_RATIO_THRESHOLD && englishRatio > targetRatio;
        boolean hasNoTargetSignal = targetCount == 0 && words.size() >= NO_TARGET_SIGNAL_WORD_COUNT;
        return isClearlyEnglish || hasNoTargetSignal;
    }

    private static long countIn(List<String> words, Set<String> stopwords) {
        return words.stream().filter(stopwords::contains).count();
    }
}
