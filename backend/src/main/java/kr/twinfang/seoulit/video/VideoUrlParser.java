package kr.twinfang.seoulit.video;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * YouTube 링크 해석: 영상 ID 추출, 표준 주소 생성
 * 지원 형태 5개: watch?v=, youtu.be/, /shorts/, /embed/, /live/
 */
@Component
public class VideoUrlParser {

    private static final Set<String> YOUTUBE_HOSTS =
            Set.of("youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com");
    private static final String SHORT_LINK_HOST = "youtu.be";
    // YouTube 영상 ID: 영문·숫자·-·_ 11자
    private static final String VIDEO_ID_REGEX = "[A-Za-z0-9_-]{11}";
    private static final Pattern VIDEO_ID_PATTERN = Pattern.compile(VIDEO_ID_REGEX);
    private static final Pattern PATH_VIDEO_ID_PATTERN =
            Pattern.compile("^/(shorts|embed|live)/(" + VIDEO_ID_REGEX + ")(?:[/?].*)?$");
    private static final Pattern SHORT_LINK_PATH_PATTERN = Pattern.compile("^/(" + VIDEO_ID_REGEX + ")(?:[/?].*)?$");
    private static final Pattern WATCH_QUERY_PATTERN = Pattern.compile("(?:^|&)v=(" + VIDEO_ID_REGEX + ")(?:&|$)");
    private static final String SHORTS_PATH_PREFIX = "/shorts/";
    private static final String SHORTS_URL_PREFIX = "https://www.youtube.com/shorts/";
    private static final String WATCH_URL_PREFIX = "https://www.youtube.com/watch?v=";
    private static final String THUMBNAIL_URL_FORMAT = "https://i.ytimg.com/vi/%s/hqdefault.jpg";

    /**
     * 링크 > 영상 ID (YouTube 링크가 아니거나 ID가 없으면 빈 값)
     */
    public Optional<String> parseVideoId(String url) {
        URI uri = parseHttpUri(url);
        if (uri == null) {
            return Optional.empty();
        }
        String host = uri.getHost().toLowerCase();
        String path = uri.getRawPath() == null ? "" : uri.getRawPath();
        if (SHORT_LINK_HOST.equals(host)) {
            return findFirstGroup(SHORT_LINK_PATH_PATTERN.matcher(path), 1);
        }
        if (!YOUTUBE_HOSTS.contains(host)) {
            return Optional.empty();
        }
        Optional<String> pathVideoId = findFirstGroup(PATH_VIDEO_ID_PATTERN.matcher(path), 2);
        if (pathVideoId.isPresent()) {
            return pathVideoId;
        }
        if ("/watch".equals(path) && uri.getRawQuery() != null) {
            return findFirstGroup(WATCH_QUERY_PATTERN.matcher(uri.getRawQuery()), 1);
        }
        return Optional.empty();
    }

    /**
     * 영상 ID > 표준 주소 (쇼츠 링크였으면 쇼츠 주소 유지, 추적 파라미터 제거)
     */
    public String buildCanonicalUrl(String originalUrl, String videoId) {
        requireValidVideoId(videoId);
        boolean isShortsUrl = originalUrl != null && originalUrl.contains(SHORTS_PATH_PREFIX);
        return (isShortsUrl ? SHORTS_URL_PREFIX : WATCH_URL_PREFIX) + videoId;
    }

    public String buildThumbnailUrl(String videoId) {
        requireValidVideoId(videoId);
        return THUMBNAIL_URL_FORMAT.formatted(videoId);
    }

    private void requireValidVideoId(String videoId) {
        if (videoId == null || !VIDEO_ID_PATTERN.matcher(videoId).matches()) {
            throw new IllegalArgumentException("Invalid YouTube video id");
        }
    }

    // http·https 주소만 허용, 그 외(javascript:, 상대 경로 등)는 null
    private URI parseHttpUri(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        try {
            URI uri = new URI(url.trim());
            boolean isHttpScheme = "http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme());
            return isHttpScheme && uri.getHost() != null ? uri : null;
        } catch (URISyntaxException exception) {
            return null;
        }
    }

    private Optional<String> findFirstGroup(Matcher matcher, int groupNumber) {
        return matcher.find() ? Optional.of(matcher.group(groupNumber)) : Optional.empty();
    }
}
