package kr.twinfang.seoulit.visitseoul;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 재단 MCP 상세 결과 캐시 (official_place): 장소의 사실 정보 원천
 * missing_languages가 언어 공백 목록의 원천
 */
@Entity
@Table(name = "official_place")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OfficialPlace {

    private static final String LANGUAGE_DELIMITER = ",";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 재단 데이터 공통 ID (언어판과 무관)
    @Column(nullable = false, unique = true, length = 40)
    private String baseId;

    @Column(length = 30)
    private String categoryGroup;

    @Column(length = 300)
    private String titleKo;

    @Column(length = 300)
    private String titleEn;

    @Column(length = 500)
    private String address;

    private Double latitude;

    private Double longitude;

    // 쉼표 구분: ko,en,ja
    @Column(length = 60)
    private String availableLanguages;

    @Column(length = 60)
    private String missingLanguages;

    // 언어별 상세 원문: {"en": {...}, "ko": {...}}
    // text: H2·PostgreSQL 공통 긴 문자열 타입
    @Column(columnDefinition = "text")
    private String detailJsonByLanguage;

    // 재단 동기화 시각
    private Instant sourceFetchedAt;

    // 24시간 캐시 기준 시각
    private Instant cachedAt;

    public static OfficialPlace create(String baseId) {
        OfficialPlace officialPlace = new OfficialPlace();
        officialPlace.baseId = baseId;
        return officialPlace;
    }

    /**
     * 새로 받은 상세 반영 (null로 넘긴 제목은 기존 값 유지)
     */
    public void applyDetail(OfficialPlaceView officialPlaceView, String categoryGroup, String titleKo, String titleEn,
            String detailJsonByLanguage) {
        this.categoryGroup = categoryGroup;
        this.titleKo = titleKo != null ? titleKo : this.titleKo;
        this.titleEn = titleEn != null ? titleEn : this.titleEn;
        this.address = officialPlaceView.address();
        this.latitude = officialPlaceView.latitude();
        this.longitude = officialPlaceView.longitude();
        this.availableLanguages = String.join(LANGUAGE_DELIMITER, officialPlaceView.availableLanguages());
        this.missingLanguages = String.join(LANGUAGE_DELIMITER, officialPlaceView.missingLanguages());
        this.detailJsonByLanguage = detailJsonByLanguage;
        this.sourceFetchedAt =
                officialPlaceView.sourceFetchedAt() == null ? null : officialPlaceView.sourceFetchedAt().toInstant();
        this.cachedAt = Instant.now();
    }

    /**
     * 검색 색인의 값만 반영 (cachedAt을 비워 두어 다음 요청에서 상세를 다시 조회)
     */
    public void applyIndexedCandidate(OfficialCandidate candidate) {
        this.categoryGroup = candidate.categoryGroup();
        this.titleKo = VisitSeoulLanguages.KOREAN.equals(candidate.language()) ? candidate.title() : null;
        this.titleEn = VisitSeoulLanguages.ENGLISH.equals(candidate.language()) ? candidate.title() : null;
        this.address = candidate.address();
        this.latitude = candidate.latitude();
        this.longitude = candidate.longitude();
    }

    public List<String> findMissingLanguageList() {
        return splitLanguages(missingLanguages);
    }

    public boolean hasCoordinates() {
        return latitude != null && longitude != null;
    }

    private static List<String> splitLanguages(String joinedLanguages) {
        if (joinedLanguages == null || joinedLanguages.isBlank()) {
            return List.of();
        }
        return Arrays.asList(joinedLanguages.split(LANGUAGE_DELIMITER));
    }
}
