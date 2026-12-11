package kr.twinfang.seoulit.savedplace;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 눌려 있는 하트 1건 (saved_place): 브라우저 1개 + 장소 1곳당 1행, 해제하면 삭제
 * 이름·연락처·IP 열 없음, 주소·좌표 등 지도 값 없음. 보존 기간이 지나면 RetentionService 가 삭제
 */
@Entity
@Table(
        name = "saved_place",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_saved_place_client_place", columnNames = {"client_hash", "place_name"}),
        indexes = @Index(name = "idx_saved_place_created_at", columnList = "created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SavedPlace {

    static final int PLACE_NAME_MAX_LENGTH = 200;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 브라우저가 만든 무작위 값의 SHA-256 (원문은 저장하지 않음)
    @Column(name = "client_hash", nullable = false, length = 64)
    private String clientHash;

    @Column(name = "place_name", nullable = false, length = PLACE_NAME_MAX_LENGTH)
    private String placeName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SavedPlaceCategory category;

    // 하트를 누른 분석 결과의 공유 ID (어떤 영상인지), 모르면 null
    @Column(length = 32)
    private String shareId;

    // en, ko
    @Column(length = 5)
    private String uiLanguage;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static SavedPlace create(String clientHash, String placeName, SavedPlaceCategory category,
            String shareId, String uiLanguage, Instant createdAt) {
        SavedPlace savedPlace = new SavedPlace();
        savedPlace.clientHash = clientHash;
        savedPlace.placeName = placeName;
        savedPlace.category = category;
        savedPlace.shareId = shareId;
        savedPlace.uiLanguage = uiLanguage;
        savedPlace.createdAt = createdAt;
        return savedPlace;
    }
}
