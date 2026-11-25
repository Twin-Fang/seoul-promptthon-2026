package kr.twinfang.seoulit.dashboard;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.List;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.VideoPlatform;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * 시연용 예시 영상 목록: sample/sample-videos.json 읽기, 엔진 입력 형태로 변환
 */
@Component
public class SampleVideoCatalog {

    private static final String SAMPLE_VIDEOS_RESOURCE_PATH = "sample/sample-videos.json";
    private static final String CAPTION_LABEL = "Caption: ";

    private final List<SampleVideo> sampleVideos;

    public SampleVideoCatalog(ObjectMapper objectMapper) {
        try (InputStream inputStream = new ClassPathResource(SAMPLE_VIDEOS_RESOURCE_PATH).getInputStream()) {
            this.sampleVideos =
                    List.copyOf(objectMapper.readValue(inputStream, new TypeReference<List<SampleVideo>>() {}));
        } catch (IOException exception) {
            throw new UncheckedIOException("Failed to read " + SAMPLE_VIDEOS_RESOURCE_PATH, exception);
        }
    }

    public List<SampleVideo> findAll() {
        return sampleVideos;
    }

    /**
     * 예시 영상 > S1 수집 결과 형태 (캡션 영상으로 취급, 링크·썸네일 없음)
     */
    public CollectedVideo toCollectedVideo(SampleVideo sampleVideo) {
        return new CollectedVideo(
                VideoPlatform.INSTAGRAM_CAPTION,
                sampleVideo.sampleId(),
                null,
                sampleVideo.title(),
                sampleVideo.channelTitle(),
                null,
                sampleVideo.language(),
                sampleVideo.viewCount(),
                sampleVideo.likeCount(),
                sampleVideo.commentCount(),
                null,
                false,
                CAPTION_LABEL + sampleVideo.caption());
    }
}
