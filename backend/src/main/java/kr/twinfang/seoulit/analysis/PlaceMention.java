package kr.twinfang.seoulit.analysis;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 한 번의 분석에서 뽑힌 장소 1건 (place_mention)
 * 주소 같은 사실 정보는 두지 않음 (사실은 official_place에만)
 */
@Entity
@Table(name = "place_mention", indexes = @Index(name = "idx_place_mention_place_key", columnList = "place_key"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PlaceMention {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "analysis_id", nullable = false)
    private Analysis analysis;

    // 미확인이면 null
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "official_place_id")
    private OfficialPlace officialPlace;

    @Column(nullable = false, length = 150)
    private String nameOriginal;

    @Column(length = 150)
    private String nameKo;

    @Column(length = 150)
    private String nameEn;

    // attraction, restaurant, shopping, festival, accommodation
    @Column(nullable = false, length = 20)
    private String category;

    @Column(length = 150)
    private String areaHint;

    // 추출 단계가 같이 준 한국어 동네 이름 (없으면 null, 예: 성수)
    @Column(length = 150)
    private String areaHintKo;

    // 근거 구절 80자 (ExtractedPlaceValidator.MAXIMUM_EVIDENCE_LENGTH)
    @Column(nullable = false, length = 100)
    private String evidence;

    // high, mid, low
    @Column(nullable = false, length = 10)
    private String confidence;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MatchStatus matchStatus;

    // 집계 키: official:{base_id} 또는 name:{정규화한 이름}
    @Column(nullable = false, length = 120)
    private String placeKey;

    // 실무자 오매칭 표시 (true면 집계에서 제외)
    private boolean isMarkedMismatch;

    public static PlaceMention create(Analysis analysis, ExtractedPlace extractedPlace, OfficialPlace officialPlace) {
        PlaceMention placeMention = new PlaceMention();
        placeMention.analysis = analysis;
        placeMention.officialPlace = officialPlace;
        placeMention.nameOriginal = extractedPlace.nameOriginal();
        placeMention.nameKo = blankToNull(extractedPlace.nameKo());
        placeMention.nameEn = blankToNull(extractedPlace.nameEn());
        // 공식 장소가 있으면 공식 분류 우선 (AI 추정은 향수 매장을 음식점으로 볼 수 있음)
        placeMention.category = PlaceCategory.resolveCategoryGroup(
                extractedPlace.category().toCategoryGroup(),
                officialPlace == null ? null : officialPlace.getCategoryGroup());
        placeMention.areaHint = blankToNull(extractedPlace.areaHint());
        placeMention.areaHintKo = blankToNull(extractedPlace.areaHintKo());
        placeMention.evidence = extractedPlace.evidence();
        placeMention.confidence = extractedPlace.confidence().toApiValue();
        placeMention.matchStatus = officialPlace == null ? MatchStatus.UNVERIFIED : MatchStatus.MATCHED;
        placeMention.placeKey = officialPlace == null
                ? PlaceKeyBuilder.buildNameKey(extractedPlace.nameEn(), extractedPlace.nameKo(),
                        extractedPlace.nameOriginal())
                : PlaceKeyBuilder.buildOfficialKey(officialPlace.getBaseId());
        return placeMention;
    }

    public void markMismatch(boolean isMismatch) {
        this.isMarkedMismatch = isMismatch;
    }

    private static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text;
    }
}
