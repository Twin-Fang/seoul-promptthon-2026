package kr.twinfang.seoulit.extraction;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Base64;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.config.RestClientFactory;
import kr.twinfang.seoulit.llm.LlmImage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * 썸네일 이미지 준비: 허용 주소 확인 > URL 이미지, 필요 시 내려받아 base64 이미지
 * 허용 주소: https + YouTube 썸네일 호스트만 (임의 주소 내려받기 차단)
 */
@Slf4j
@Component
public class ThumbnailImageLoader {

    private static final String HTTPS_SCHEME = "https";
    private static final String YOUTUBE_THUMBNAIL_HOST_SUFFIX = ".ytimg.com";
    private static final int DOWNLOAD_TIMEOUT_SECONDS = 5;
    // 내려받는 이미지 최대 크기 (3MB)
    private static final int MAXIMUM_IMAGE_BYTES = 3 * 1024 * 1024;
    private static final Set<String> SUPPORTED_MEDIA_TYPES = Set.of("image/jpeg", "image/png", "image/webp", "image/gif");
    private static final String DEFAULT_MEDIA_TYPE = "image/jpeg";

    private final RestClient restClient = RestClientFactory.createRestClient(DOWNLOAD_TIMEOUT_SECONDS);

    /**
     * 썸네일 주소 > URL 이미지 (주소가 없거나 허용되지 않으면 빈 값)
     */
    public Optional<LlmImage> findUrlImage(String thumbnailUrl) {
        return isAllowedThumbnailUrl(thumbnailUrl) ? Optional.of(LlmImage.createFromUrl(thumbnailUrl)) : Optional.empty();
    }

    /**
     * 썸네일 내려받기 > base64 이미지 (실패·크기 초과·지원하지 않는 형식이면 빈 값)
     */
    public Optional<LlmImage> downloadAsBase64Image(String thumbnailUrl) {
        if (!isAllowedThumbnailUrl(thumbnailUrl)) {
            return Optional.empty();
        }
        try {
            ResponseEntity<byte[]> response =
                    restClient.get().uri(URI.create(thumbnailUrl)).retrieve().toEntity(byte[].class);
            byte[] imageBytes = response.getBody();
            MediaType contentType = response.getHeaders().getContentType();
            String mediaType = contentType == null
                    ? DEFAULT_MEDIA_TYPE
                    : contentType.getType() + "/" + contentType.getSubtype();
            if (imageBytes == null || imageBytes.length == 0 || imageBytes.length > MAXIMUM_IMAGE_BYTES
                    || !SUPPORTED_MEDIA_TYPES.contains(mediaType)) {
                log.warn("[thumbnail] rejected : unusable image type={} bytes={}",
                        mediaType, imageBytes == null ? 0 : imageBytes.length);
                return Optional.empty();
            }
            return Optional.of(LlmImage.createFromBase64(Base64.getEncoder().encodeToString(imageBytes), mediaType));
        } catch (RestClientException | IllegalArgumentException exception) {
            log.warn("[thumbnail] failed : download ({})", exception.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    boolean isAllowedThumbnailUrl(String thumbnailUrl) {
        if (thumbnailUrl == null || thumbnailUrl.isBlank()) {
            return false;
        }
        try {
            URI thumbnailUri = new URI(thumbnailUrl);
            String host = thumbnailUri.getHost();
            return HTTPS_SCHEME.equalsIgnoreCase(thumbnailUri.getScheme())
                    && host != null
                    && host.toLowerCase().endsWith(YOUTUBE_THUMBNAIL_HOST_SUFFIX);
        } catch (URISyntaxException exception) {
            return false;
        }
    }
}
