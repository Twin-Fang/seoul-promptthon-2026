package kr.twinfang.seoulit.placelanguage;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 저장된 장소 번역 1건 (place_translation): 장소 + 언어 + 원문 해시 > 번역 JSON
 */
@Entity
@Table(name = "place_translation")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PlaceTranslationEntry {

    // {장소 ID}:{화면 언어}:{원문 해시}
    @Id
    @Column(length = 200)
    private String translationKey;

    @Column(nullable = false, length = 100)
    private String placeId;

    @Column(nullable = false, length = 10)
    private String language;

    // 번역한 원문 묶음의 SHA-256 (원문이 바뀌면 새로 번역)
    @Column(nullable = false, length = 64)
    private String sourceHash;

    // {칸 이름: 번역문}
    @Column(nullable = false, columnDefinition = "text")
    private String translatedJson;

    @Column(nullable = false)
    private Instant createdAt;

    static PlaceTranslationEntry create(
            String translationKey, String placeId, String language, String sourceHash, String translatedJson) {
        PlaceTranslationEntry entry = new PlaceTranslationEntry();
        entry.translationKey = translationKey;
        entry.placeId = placeId;
        entry.language = language;
        entry.sourceHash = sourceHash;
        entry.translatedJson = translatedJson;
        entry.createdAt = Instant.now();
        return entry;
    }
}
