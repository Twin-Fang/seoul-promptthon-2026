package kr.twinfang.seoulit.video;

import com.fasterxml.jackson.databind.JsonNode;
import java.net.URI;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.RestClientFactory;
import kr.twinfang.seoulit.config.SeoulitProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * YouTube 호출: videos.list(키 필요), search.list(키 필요), oEmbed(키 불필요)
 * 실패는 빈 결과로 반환하고 호출 기록에 남김
 */
@Slf4j
@Component
public class YouTubeClient {

    private static final String VIDEOS_ENDPOINT = "https://www.googleapis.com/youtube/v3/videos";
    private static final String SEARCH_ENDPOINT = "https://www.googleapis.com/youtube/v3/search";
    private static final String OEMBED_ENDPOINT = "https://www.youtube.com/oembed";
    private static final String OPERATION_VIDEOS_LIST = "videos.list";
    private static final String OPERATION_SEARCH_LIST = "search.list";
    private static final String OPERATION_OEMBED = "oembed";
    // 검색어 뒤에 붙여 쇼츠 위주로 받기 (검색어 자체는 설정: seoulit.collection.youtube.queries-by-language)
    private static final String SHORTS_KEYWORD_SUFFIX = " #shorts";
    // 일일 할당량 소진 응답(403)의 reason 값
    private static final String QUOTA_EXCEEDED_REASON = "quotaExceeded";
    private static final String FAILURE_QUOTA_EXCEEDED = "http 403 quotaExceeded";
    // videoDuration=short: 4분 미만 영상
    private static final String SHORT_VIDEO_DURATION = "short";
    private static final int LANGUAGE_CODE_LENGTH = 2;

    private final SeoulitProperties seoulitProperties;
    private final RestClient restClient;

    public YouTubeClient(SeoulitProperties seoulitProperties) {
        this.seoulitProperties = seoulitProperties;
        this.restClient = RestClientFactory.createRestClient(seoulitProperties.youtube().timeoutSeconds());
    }

    public boolean isConfigured() {
        return seoulitProperties.youtube().isConfigured();
    }

    /**
     * 영상 1건 메타데이터 조회 (snippet, statistics)
     */
    public Optional<YouTubeVideoMetadata> fetchVideoMetadata(String videoId, CallTrace callTrace) {
        String requestUrl = UriComponentsBuilder.fromUriString(VIDEOS_ENDPOINT)
                .queryParam("part", "snippet,statistics")
                .queryParam("id", videoId)
                .queryParam("key", seoulitProperties.youtube().apiKey())
                .toUriString();
        JsonNode responseBody = executeGet(OPERATION_VIDEOS_LIST, requestUrl, callTrace);
        JsonNode firstItem = responseBody == null ? null : responseBody.path("items").path(0);
        if (firstItem == null || firstItem.isMissingNode()) {
            return Optional.empty();
        }
        return Optional.of(toVideoMetadata(firstItem));
    }

    /**
     * 키 없이 제목·채널명·썸네일 조회
     */
    public Optional<YouTubeOEmbedMetadata> fetchOEmbedMetadata(String videoUrl, CallTrace callTrace) {
        String requestUrl = UriComponentsBuilder.fromUriString(OEMBED_ENDPOINT)
                .queryParam("url", "{videoUrl}")
                .queryParam("format", "json")
                .encode()
                .buildAndExpand(videoUrl)
                .toUriString();
        JsonNode responseBody = executeGet(OPERATION_OEMBED, requestUrl, callTrace);
        if (responseBody == null) {
            return Optional.empty();
        }
        return Optional.of(new YouTubeOEmbedMetadata(
                readText(responseBody, "title"),
                readText(responseBody, "author_name"),
                readText(responseBody, "thumbnail_url")));
    }

    /**
     * 검색어 1개로 최근 쇼츠 검색 > 영상 ID 목록 (조회수 순). 할당량 100 단위 사용
     */
    public YouTubeSearchResult searchRecentShortVideoIds(
            String searchQuery, String relevanceLanguage, Instant publishedAfter, int maximumResultCount,
            CallTrace callTrace) {
        String requestUrl = UriComponentsBuilder.fromUriString(SEARCH_ENDPOINT)
                .queryParam("part", "id")
                .queryParam("type", "video")
                .queryParam("q", "{keyword}")
                .queryParam("videoDuration", SHORT_VIDEO_DURATION)
                .queryParam("relevanceLanguage", relevanceLanguage)
                .queryParam("order", "viewCount")
                .queryParam("publishedAfter", publishedAfter.truncatedTo(ChronoUnit.SECONDS).toString())
                .queryParam("maxResults", maximumResultCount)
                .queryParam("key", seoulitProperties.youtube().apiKey())
                .encode()
                .buildAndExpand(searchQuery + SHORTS_KEYWORD_SUFFIX)
                .toUriString();
        int callCountBefore = callTrace.findAll().size();
        JsonNode responseBody = executeGet(OPERATION_SEARCH_LIST, requestUrl, callTrace);
        List<String> videoIds = new ArrayList<>();
        if (responseBody != null) {
            responseBody.path("items").forEach(item -> {
                String videoId = item.path("id").path("videoId").asText("");
                if (!videoId.isBlank()) {
                    videoIds.add(videoId);
                }
            });
        }
        boolean isQuotaExceeded = callTrace.findAll().stream()
                .skip(callCountBefore)
                .anyMatch(callRecord -> FAILURE_QUOTA_EXCEEDED.equals(callRecord.errorMessage()));
        return new YouTubeSearchResult(videoIds, isQuotaExceeded);
    }

    // GET 1회: 성공·실패 모두 호출 기록 (주소에 키가 있어 예외 문구는 로그에 넣지 않음)
    private JsonNode executeGet(String operation, String requestUrl, CallTrace callTrace) {
        Stopwatch stopwatch = Stopwatch.start();
        try {
            JsonNode responseBody = restClient.get().uri(URI.create(requestUrl)).retrieve().body(JsonNode.class);
            int resultCount = countResults(responseBody);
            callTrace.add(CallRecord.createSucceeded(
                    PipelineStep.S1, CallTarget.YOUTUBE, operation, stopwatch.measureElapsedMilliseconds(), resultCount));
            log.info("[youtube] succeeded : {} {}ms results={}", operation, stopwatch.measureElapsedMilliseconds(), resultCount);
            return responseBody;
        } catch (RestClientResponseException exception) {
            boolean isQuotaExceeded = exception.getStatusCode().value() == HttpStatus.FORBIDDEN.value()
                    && exception.getResponseBodyAsString().contains(QUOTA_EXCEEDED_REASON);
            return recordFailure(operation, callTrace, stopwatch,
                    isQuotaExceeded ? FAILURE_QUOTA_EXCEEDED : "http " + exception.getStatusCode().value());
        } catch (RestClientException exception) {
            return recordFailure(operation, callTrace, stopwatch, exception.getClass().getSimpleName());
        }
    }

    private JsonNode recordFailure(String operation, CallTrace callTrace, Stopwatch stopwatch, String reason) {
        callTrace.add(CallRecord.createFailed(
                PipelineStep.S1, CallTarget.YOUTUBE, operation, stopwatch.measureElapsedMilliseconds(), reason));
        log.warn("[youtube] failed : {} {}ms ({})", operation, stopwatch.measureElapsedMilliseconds(), reason);
        return null;
    }

    private int countResults(JsonNode responseBody) {
        if (responseBody == null) {
            return 0;
        }
        return responseBody.has("items") ? responseBody.path("items").size() : 1;
    }

    private YouTubeVideoMetadata toVideoMetadata(JsonNode videoItem) {
        JsonNode snippet = videoItem.path("snippet");
        JsonNode statistics = videoItem.path("statistics");
        List<String> tags = new ArrayList<>();
        snippet.path("tags").forEach(tag -> tags.add(tag.asText()));
        return new YouTubeVideoMetadata(
                readText(snippet, "title"),
                readText(snippet, "description"),
                tags,
                readText(snippet, "channelTitle"),
                readThumbnailUrl(snippet),
                readLanguage(snippet),
                readCount(statistics, "viewCount"),
                readCount(statistics, "likeCount"),
                readCount(statistics, "commentCount"),
                readInstant(snippet, "publishedAt"));
    }

    private String readThumbnailUrl(JsonNode snippet) {
        JsonNode thumbnails = snippet.path("thumbnails");
        String highQualityUrl = thumbnails.path("high").path("url").asText("");
        return highQualityUrl.isBlank() ? readText(thumbnails.path("default"), "url") : highQualityUrl;
    }

    // 음성 언어 우선, 없으면 기본 언어 (지역 뗀 2자 코드만: en-US > en, zxx·fil 같은 3자 코드는 null > 추출 단계가 판별)
    private String readLanguage(JsonNode snippet) {
        String language = snippet.path("defaultAudioLanguage").asText(snippet.path("defaultLanguage").asText(""));
        String primaryLanguage = language.split("[-_]")[0].toLowerCase();
        return primaryLanguage.length() == LANGUAGE_CODE_LENGTH ? primaryLanguage : null;
    }

    private String readText(JsonNode node, String fieldName) {
        String text = node.path(fieldName).asText("");
        return text.isBlank() ? null : text;
    }

    // 통계 값은 문자열 숫자로 옴 (비공개면 필드 없음 > null)
    private Long readCount(JsonNode statistics, String fieldName) {
        String countText = statistics.path(fieldName).asText("");
        try {
            return countText.isBlank() ? null : Long.valueOf(countText);
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private Instant readInstant(JsonNode node, String fieldName) {
        String instantText = node.path(fieldName).asText("");
        try {
            return instantText.isBlank() ? null : Instant.parse(instantText);
        } catch (DateTimeParseException exception) {
            return null;
        }
    }
}
