package kr.twinfang.seoulit.video;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 분석 대상 영상 1건 (video): 공개 메타데이터와 지표만 보관
 * 설명란·캡션 원문은 저장하지 않음
 */
@Entity
@Table(name = "video")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Video {

    private static final int TEXT_COLUMN_MAX_LENGTH = 500;
    private static final int COLLECTION_QUERY_MAX_LENGTH = 120;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VideoPlatform platform;

    // YouTube 영상 ID 또는 캡션 해시
    @Column(nullable = false, unique = true, length = 80)
    private String externalVideoId;

    @Column(length = TEXT_COLUMN_MAX_LENGTH)
    private String url;

    @Column(length = TEXT_COLUMN_MAX_LENGTH)
    private String title;

    @Column(length = TEXT_COLUMN_MAX_LENGTH)
    private String channelTitle;

    @Column(length = TEXT_COLUMN_MAX_LENGTH)
    private String thumbnailUrl;

    // en, ja, zh 등 (언어 코드 앞 2자)
    @Column(length = 10)
    private String contentLanguage;

    private Long viewCount;

    private Long likeCount;

    private Long commentCount;

    private Instant publishedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VideoSource source;

    @Column(nullable = false)
    private Instant createdAt;

    // 이 영상을 찾은 YouTube 수집 검색어 (수집 영상만, 여행자 화면에는 내보내지 않음)
    @Column(length = COLLECTION_QUERY_MAX_LENGTH)
    private String collectionQuery;

    public static Video create(CollectedVideo collectedVideo, VideoSource source) {
        Video video = new Video();
        video.platform = collectedVideo.platform();
        video.externalVideoId = collectedVideo.externalVideoId();
        video.source = source;
        video.createdAt = Instant.now();
        video.updateMetadata(collectedVideo);
        return video;
    }

    /**
     * 다시 수집한 메타데이터 반영 (새 값이 없는 칸은 기존 값 유지)
     */
    public void updateMetadata(CollectedVideo collectedVideo) {
        url = keepExistingIfNull(truncate(collectedVideo.url()), url);
        title = keepExistingIfNull(truncate(collectedVideo.title()), title);
        channelTitle = keepExistingIfNull(truncate(collectedVideo.channelTitle()), channelTitle);
        thumbnailUrl = keepExistingIfNull(truncate(collectedVideo.thumbnailUrl()), thumbnailUrl);
        contentLanguage = keepExistingIfNull(collectedVideo.contentLanguage(), contentLanguage);
        viewCount = keepExistingIfNull(collectedVideo.viewCount(), viewCount);
        likeCount = keepExistingIfNull(collectedVideo.likeCount(), likeCount);
        commentCount = keepExistingIfNull(collectedVideo.commentCount(), commentCount);
        publishedAt = keepExistingIfNull(collectedVideo.publishedAt(), publishedAt);
    }

    /**
     * 추출 단계가 판별한 언어 반영 (수집 단계에서 못 얻은 경우만)
     */
    public void fillContentLanguageIfMissing(String detectedLanguage) {
        if (contentLanguage == null && detectedLanguage != null && !detectedLanguage.isBlank()) {
            contentLanguage = detectedLanguage;
        }
    }

    /**
     * 수집 검색어 기록 (처음 찾은 검색어 유지, 값이 없으면 그대로)
     */
    public void recordCollectionQuery(String foundByQuery) {
        if (collectionQuery == null && foundByQuery != null && !foundByQuery.isBlank()) {
            collectionQuery = foundByQuery.length() > COLLECTION_QUERY_MAX_LENGTH
                    ? foundByQuery.substring(0, COLLECTION_QUERY_MAX_LENGTH)
                    : foundByQuery;
        }
    }

    private static <T> T keepExistingIfNull(T newValue, T existingValue) {
        return newValue != null ? newValue : existingValue;
    }

    private static String truncate(String text) {
        if (text == null || text.length() <= TEXT_COLUMN_MAX_LENGTH) {
            return text;
        }
        return text.substring(0, TEXT_COLUMN_MAX_LENGTH);
    }
}
