package kr.twinfang.seoulit.placelanguage;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.function.Function;
import java.util.regex.Pattern;

/**
 * 운영시간·휴무 문구의 정해진 낱말 번역표 (AI 대신): 평일, 주말, 연중무휴, 요일, 마지막 주문 등
 * 시각·숫자는 그대로, 표에 없는 한글이 남으면 호출하는 쪽이 AI 번역으로 넘김
 */
public final class OpeningHoursTermTranslations {

    // 번역표 언어 순서 (한국어 제외 8개)
    private static final List<String> TABLE_LANGUAGES = List.of("en", "ja", "zh-CN", "zh-TW", "ru", "es", "fr", "de");
    // 한국어 낱말 > 언어 순서대로 번역 (긴 낱말이 먼저: "휴무일"이 "휴무"보다 먼저 바뀜)
    private static final Map<Pattern, List<String>> TERM_TRANSLATIONS = new LinkedHashMap<>();
    // 요일 이름 7개 (월~일): 언어 > 전체 이름, 줄임 이름
    private static final String WEEKDAY_CHARACTERS = "월화수목금토일";
    private static final Map<String, List<String>> WEEKDAY_NAMES = Map.of(
            "en", List.of("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"),
            "ja", List.of("月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"),
            "zh-CN", List.of("星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"),
            "zh-TW", List.of("星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"),
            "ru", List.of("понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"),
            "es", List.of("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"),
            "fr", List.of("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"),
            "de", List.of("Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"));
    private static final Map<String, List<String>> WEEKDAY_ABBREVIATIONS = Map.of(
            "en", List.of("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"),
            "ja", List.of("月", "火", "水", "木", "金", "土", "日"),
            "zh-CN", List.of("周一", "周二", "周三", "周四", "周五", "周六", "周日"),
            "zh-TW", List.of("週一", "週二", "週三", "週四", "週五", "週六", "週日"),
            "ru", List.of("Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"),
            "es", List.of("lun.", "mar.", "mié.", "jue.", "vie.", "sáb.", "dom."),
            "fr", List.of("lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."),
            "de", List.of("Mo.", "Di.", "Mi.", "Do.", "Fr.", "Sa.", "So."));
    // 한글·숫자에 붙지 않은 요일 한 글자 ("월~금", "토·일", "(월)"): 앞이 한글·숫자면 "12월"·"일반" 같은 낱말이라 제외
    private static final Pattern SINGLE_WEEKDAY_PATTERN = Pattern.compile("(?<![가-힣\\d])([" + WEEKDAY_CHARACTERS + "])(?![가-힣])");
    private static final Pattern FULL_WEEKDAY_PATTERN = Pattern.compile("([" + WEEKDAY_CHARACTERS + "])요일");

    static {
        addTerm("연중무휴", "Open year-round", "年中無休", "全年无休", "全年無休", "Без выходных",
                "Abierto todo el año", "Ouvert toute l'année", "Ganzjährig geöffnet");
        addTerm("정기휴무", "Regular closing day", "定休日", "定期休息", "定期休息", "Регулярный выходной",
                "Cierre regular", "Fermeture régulière", "Regelmäßiger Ruhetag");
        addTerm("마지막 주문", "Last order", "ラストオーダー", "最后点单", "最後點餐", "Последний заказ",
                "Último pedido", "Dernière commande", "Letzte Bestellung");
        addTerm("라스트 오더", "Last order", "ラストオーダー", "最后点单", "最後點餐", "Последний заказ",
                "Último pedido", "Dernière commande", "Letzte Bestellung");
        addTerm("라스트오더", "Last order", "ラストオーダー", "最后点单", "最後點餐", "Последний заказ",
                "Último pedido", "Dernière commande", "Letzte Bestellung");
        addTerm("브레이크 타임", "Break time", "休憩時間", "休息时间", "休息時間", "Перерыв",
                "Descanso", "Pause", "Pause");
        addTerm("브레이크타임", "Break time", "休憩時間", "休息时间", "休息時間", "Перерыв",
                "Descanso", "Pause", "Pause");
        addTerm("휴게시간", "Break time", "休憩時間", "休息时间", "休息時間", "Перерыв",
                "Descanso", "Pause", "Pause");
        addTerm("준비시간", "Preparation time", "準備時間", "准备时间", "準備時間", "Время подготовки",
                "Tiempo de preparación", "Temps de préparation", "Vorbereitungszeit");
        addTerm("공휴일", "Public holidays", "祝日", "公共假日", "國定假日", "Праздничные дни",
                "Festivos", "Jours fériés", "Feiertage");
        addTerm("휴무일", "Closed days", "休業日", "休息日", "休息日", "Выходные дни",
                "Días de cierre", "Jours de fermeture", "Ruhetage");
        addTerm("휴관일", "Closed days", "休館日", "休馆日", "休館日", "Выходные дни",
                "Días de cierre", "Jours de fermeture", "Ruhetage");
        addTerm("평일", "Weekdays", "平日", "工作日", "平日", "Будни",
                "Días laborables", "Jours de semaine", "Werktags");
        addTerm("주말", "Weekends", "週末", "周末", "週末", "Выходные",
                "Fines de semana", "Week-ends", "Wochenende");
        addTerm("매일", "Daily", "毎日", "每天", "每天", "Ежедневно",
                "Todos los días", "Tous les jours", "Täglich");
        addTerm("휴무", "Closed", "休み", "休息", "休息", "Закрыто",
                "Cerrado", "Fermé", "Geschlossen");
        addTerm("휴관", "Closed", "休館", "休馆", "休館", "Закрыто",
                "Cerrado", "Fermé", "Geschlossen");
        addTerm("휴업", "Closed", "休業", "休业", "休業", "Закрыто",
                "Cerrado", "Fermé", "Geschlossen");
    }

    private OpeningHoursTermTranslations() {
    }

    /**
     * 운영시간·휴무 문구 > 표의 낱말만 화면 언어로 (시각·숫자·표에 없는 글은 그대로, 한국어 화면은 원문)
     */
    public static String translate(String koreanText, String language) {
        int languageIndex = TABLE_LANGUAGES.indexOf(language);
        if (koreanText == null || languageIndex < 0 || !ScreenLanguageText.containsHangul(koreanText)) {
            return koreanText;
        }
        String translatedText = koreanText;
        // 전체 요일("월요일") 먼저, 한 글자 요일은 그 뒤
        translatedText = replaceWithNextSpacing(translatedText, FULL_WEEKDAY_PATTERN,
                matcher -> WEEKDAY_NAMES.get(language).get(WEEKDAY_CHARACTERS.indexOf(matcher.group(1))));
        for (Map.Entry<Pattern, List<String>> term : TERM_TRANSLATIONS.entrySet()) {
            translatedText = replaceWithNextSpacing(translatedText, term.getKey(),
                    matcher -> term.getValue().get(languageIndex));
        }
        return replaceWithNextSpacing(translatedText, SINGLE_WEEKDAY_PATTERN,
                matcher -> WEEKDAY_ABBREVIATIONS.get(language).get(WEEKDAY_CHARACTERS.indexOf(matcher.group(1))));
    }

    /**
     * 글 > 낱말 표만으로 화면 언어가 됐는지 (한글이 안 남음)
     */
    public static boolean isFullyTranslated(String translatedText) {
        return !ScreenLanguageText.containsHangul(translatedText);
    }

    // 바뀐 낱말 바로 뒤에 글자·숫자가 붙으면 한 칸 띄움 ("평일09:00" > "Weekdays 09:00")
    private static String replaceWithNextSpacing(
            String text, Pattern pattern, Function<Matcher, String> toReplacement) {
        Matcher matcher = pattern.matcher(text);
        StringBuilder replacedText = new StringBuilder();
        while (matcher.find()) {
            String replacement = toReplacement.apply(matcher);
            boolean isFollowedByLetterOrDigit = matcher.end() < text.length() && Character.isLetterOrDigit(text.charAt(matcher.end()));
            matcher.appendReplacement(replacedText, Matcher.quoteReplacement(replacement + (isFollowedByLetterOrDigit ? " " : "")));
        }
        matcher.appendTail(replacedText);
        return replacedText.toString();
    }

    private static void addTerm(String korean, String... translations) {
        TERM_TRANSLATIONS.put(Pattern.compile(Pattern.quote(korean)), List.of(translations));
    }
}
