package kr.twinfang.seoulit.extraction;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ExtractedPlaceValidatorTest {

    private final ExtractedPlaceValidator extractedPlaceValidator = new ExtractedPlaceValidator();

    @Test
    void removesHtmlAndUrlsFromNames() {
        ExtractedPlace dirtyPlace = createPlace(
                "<script>alert(1)</script>Gamkkotdang https://evil.example/x", "감꽃당 <b>카페</b>", "egg tarts");

        List<ExtractedPlace> validPlaces = extractedPlaceValidator.validatePlaces(createList(dirtyPlace));

        assertThat(validPlaces).hasSize(1);
        assertThat(validPlaces.get(0).nameOriginal()).isEqualTo("alert(1) Gamkkotdang");
        assertThat(validPlaces.get(0).nameKo()).isEqualTo("감꽃당 카페");
    }

    @Test
    void limitsNameAndEvidenceLength() {
        ExtractedPlace longPlace = createPlace("가".repeat(100), "", "evidence ".repeat(20));

        ExtractedPlace validPlace = extractedPlaceValidator.validatePlaces(createList(longPlace)).get(0);

        assertThat(validPlace.nameOriginal()).hasSize(ExtractedPlaceValidator.MAXIMUM_NAME_LENGTH);
        assertThat(validPlace.evidence().length()).isLessThanOrEqualTo(ExtractedPlaceValidator.MAXIMUM_EVIDENCE_LENGTH);
    }

    @Test
    void cutsLongEvidenceAtWordBoundaryWithEllipsis() {
        String longEvidence = "We had the famous egg tarts at Gamkkotdang, a hanok cafe hidden in Ikseon-dong alley"
                + " near Jongno 3-ga station";

        String evidence = extractedPlaceValidator
                .validatePlaces(createList(createPlace("Gamkkotdang", "", longEvidence)))
                .get(0)
                .evidence();

        assertThat(evidence).isEqualTo(
                "We had the famous egg tarts at Gamkkotdang, a hanok cafe hidden in Ikseon-dong…");
        assertThat(evidence.length()).isLessThanOrEqualTo(ExtractedPlaceValidator.MAXIMUM_EVIDENCE_LENGTH);
    }

    @Test
    void keepsEvidenceWithinLimitUnchanged() {
        String shortEvidence = "amazing egg tarts at Gamkkotdang in Ikseon-dong";

        assertThat(extractedPlaceValidator
                        .validatePlaces(createList(createPlace("Gamkkotdang", "", shortEvidence)))
                        .get(0)
                        .evidence())
                .isEqualTo(shortEvidence);
    }

    @Test
    void cutsEvidenceWithoutSpacesByLength() {
        String evidence = extractedPlaceValidator
                .validatePlaces(createList(createPlace("감꽃당", "", "가".repeat(120))))
                .get(0)
                .evidence();

        assertThat(evidence).isEqualTo("가".repeat(79) + "…");
    }

    @Test
    void keepsAtMostEightPlaces() {
        List<ExtractedPlace> manyPlaces = new ArrayList<>();
        for (int placeNumber = 1; placeNumber <= 12; placeNumber++) {
            manyPlaces.add(createPlace("Place " + placeNumber, "", "evidence"));
        }

        List<ExtractedPlace> validPlaces = extractedPlaceValidator.validatePlaces(
                new ExtractedPlaceList(manyPlaces, false, "en"));

        assertThat(validPlaces).hasSize(ExtractedPlaceValidator.MAXIMUM_PLACE_COUNT);
    }

    @Test
    void dropsPlacesWithoutNameEvidenceOrCategory() {
        ExtractedPlace blankName = createPlace("https://only.url.example", "", "evidence");
        ExtractedPlace blankEvidence = createPlace("Gyeongbokgung", "", "  ");
        ExtractedPlace missingCategory =
                new ExtractedPlace("DDP", "", "", null, "", "evidence", ExtractionConfidence.HIGH);

        assertThat(extractedPlaceValidator.validatePlaces(
                        new ExtractedPlaceList(List.of(blankName, blankEvidence, missingCategory), false, "en")))
                .isEmpty();
    }

    @Test
    void removesDuplicateNamesIgnoringCase() {
        List<ExtractedPlace> validPlaces = extractedPlaceValidator.validatePlaces(new ExtractedPlaceList(
                List.of(createPlace("N Seoul Tower", "", "tower"), createPlace("n seoul tower", "", "tower again")),
                false,
                "en"));

        assertThat(validPlaces).hasSize(1);
    }

    @Test
    void dropsLowConfidencePlaces() {
        ExtractedPlace lowPlace = new ExtractedPlace(
                "that cafe", "", "", PlaceCategory.RESTAURANT, "", "that cafe", ExtractionConfidence.LOW);
        ExtractedPlace missingConfidence =
                new ExtractedPlace("some shop", "", "", PlaceCategory.SHOPPING, "", "some shop", null);

        assertThat(extractedPlaceValidator.validatePlaces(
                        new ExtractedPlaceList(List.of(lowPlace, missingConfidence), false, "en")))
                .isEmpty();
    }

    @Test
    void dropsNeighborhoodNamesButKeepsPlacesInTheNeighborhood() {
        List<ExtractedPlace> validPlaces = extractedPlaceValidator.validatePlaces(new ExtractedPlaceList(
                List.of(
                        createAreaPlace("Ikseon-dong", "익선동", "Ikseon-dong", "Ikseon", "익선"),
                        createAreaPlace("延南洞", "", "Yeonnam-dong", "Yeonnam", ""),
                        createAreaPlace("성수", "성수", "", "", "성수"),
                        createAreaPlace("북촌한옥마을", "북촌한옥마을", "Bukchon Hanok Village", "Bukchon", "북촌"),
                        createAreaPlace("명동성당", "명동성당", "Myeongdong Cathedral", "Myeongdong", "명동")),
                false,
                "ko"));

        assertThat(validPlaces).extracting(ExtractedPlace::nameOriginal).containsExactly("북촌한옥마을", "명동성당");
    }

    @Test
    void returnsEmptyListWhenStructureIsMissing() {
        assertThat(extractedPlaceValidator.validatePlaces(null)).isEmpty();
        assertThat(extractedPlaceValidator.validatePlaces(new ExtractedPlaceList(null, true, "en"))).isEmpty();
    }

    @Test
    void normalizesContentLanguage() {
        assertThat(extractedPlaceValidator.normalizeContentLanguage("zh-CN")).isEqualTo("zh");
        assertThat(extractedPlaceValidator.normalizeContentLanguage(" JA ")).isEqualTo("ja");
        assertThat(extractedPlaceValidator.normalizeContentLanguage("fr")).isEqualTo("other");
        assertThat(extractedPlaceValidator.normalizeContentLanguage(null)).isEqualTo("other");
    }

    private ExtractedPlace createAreaPlace(
            String nameOriginal, String nameKo, String nameEn, String areaHint, String areaHintKo) {
        return new ExtractedPlace(
                nameOriginal, nameKo, nameEn, PlaceCategory.ATTRACTION, areaHint, nameOriginal,
                ExtractionConfidence.HIGH, EvidenceSource.TEXT, areaHintKo);
    }

    private ExtractedPlaceList createList(ExtractedPlace extractedPlace) {
        return new ExtractedPlaceList(List.of(extractedPlace), false, "en");
    }

    private ExtractedPlace createPlace(String nameOriginal, String nameKo, String evidence) {
        return new ExtractedPlace(
                nameOriginal, nameKo, "", PlaceCategory.RESTAURANT, "Ikseon", evidence, ExtractionConfidence.HIGH);
    }
}
