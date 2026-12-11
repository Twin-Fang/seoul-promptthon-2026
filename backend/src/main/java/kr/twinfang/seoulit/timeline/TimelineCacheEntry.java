package kr.twinfang.seoulit.timeline;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 타임라인 화면의 저장 결과 1건 (timeline_cache): 입력 키 > 응답 JSON
 */
@Entity
@Table(name = "timeline_cache")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TimelineCacheEntry {

    // {영상 ID}:{화면 언어}
    @Id
    @Column(length = 120)
    private String inputKey;

    // 영상 화면 이미지·지도 값은 뺀 응답
    @Column(nullable = false, columnDefinition = "text")
    private String responseJson;

    @Column(nullable = false)
    private Instant createdAt;

    static TimelineCacheEntry create(String inputKey, String responseJson) {
        TimelineCacheEntry entry = new TimelineCacheEntry();
        entry.inputKey = inputKey;
        entry.responseJson = responseJson;
        entry.createdAt = Instant.now();
        return entry;
    }
}
