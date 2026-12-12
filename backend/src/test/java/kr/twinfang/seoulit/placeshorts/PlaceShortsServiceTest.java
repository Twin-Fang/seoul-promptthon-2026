package kr.twinfang.seoulit.placeshorts;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.Optional;
import java.util.List;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.InspirationCandidate;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.inspiration.Inspiration;
import kr.twinfang.seoulit.inspiration.InspirationService;
import kr.twinfang.seoulit.liveinfo.LiveInfoCache;
import kr.twinfang.seoulit.nearby.NearbyNameLocalizer;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class PlaceShortsServiceTest {

    private static final String PLACE_KEY = "official:abc";

    private final PlaceMentionRepository placeMentionRepository = mock(PlaceMentionRepository.class);
    private final PlaceShortsService service =
            new PlaceShortsService(placeMentionRepository, new AppearanceSecondsReader(new ObjectMapper()));

    private PlaceMention mention(long mentionId, long videoId, String externalVideoId, String responseJson) {
        PlaceMention placeMention = mock(PlaceMention.class, RETURNS_DEEP_STUBS);
        when(placeMention.getId()).thenReturn(mentionId);
        when(placeMention.getAnalysis().getResponseJson()).thenReturn(responseJson);
        when(placeMention.getAnalysis().getVideo().getId()).thenReturn(videoId);
        when(placeMention.getAnalysis().getVideo().getExternalVideoId()).thenReturn(externalVideoId);
        when(placeMention.getAnalysis().getVideo().getTitle()).thenReturn("title " + externalVideoId);
        when(placeMention.getAnalysis().getVideo().getChannelTitle()).thenReturn("channel");
        when(placeMention.getAnalysis().getVideo().getContentLanguage()).thenReturn("ko");
        when(placeMention.getAnalysis().getVideo().getViewCount()).thenReturn(1200L);
        return placeMention;
    }

    private static String timelineJson(long mentionId, double startSeconds) {
        return "{\"timeline\":{\"places\":[{\"placeMentionId\":" + mentionId
                + ",\"appearances\":[{\"startSeconds\":" + startSeconds + ",\"endSeconds\":99}]}]}}";
    }

    private void givenCandidates(List<PlaceMention> candidates) {
        when(placeMentionRepository.findShortsCandidatesByPlaceKey(eq(PLACE_KEY), any(), any()))
                .thenReturn(candidates);
    }

    // 링크에 등장 시점(t=초) 포함, 시점 없는 영상과 같은 영상 중복은 제외
    @Test
    void buildsLinkWithAppearanceSecondsAndSkipsUnknownOrDuplicateVideos() {
        givenCandidates(List.of(
                mention(1, 10, "videoA", timelineJson(1, 42.7)),
                mention(2, 11, "videoB", "{\"places\":[]}"),
                mention(3, 10, "videoA", timelineJson(3, 5)),
                mention(4, 12, "videoC", timelineJson(4, 7))));

        List<PlaceShort> placeShorts = service.findPlaceShorts(PLACE_KEY, "current");

        assertThat(placeShorts).extracting(PlaceShort::videoId).containsExactly("videoA", "videoC");
        assertThat(placeShorts.get(0).videoUrl()).isEqualTo("https://www.youtube.com/watch?v=videoA&t=42s");
        assertThat(placeShorts.get(0).appearanceSeconds()).isEqualTo(42);
        assertThat(placeShorts.get(0).viewCount()).isEqualTo(1200L);
    }

    @Test
    void limitsResultToSixShorts() {
        List<PlaceMention> candidates = new ArrayList<>();
        for (long index = 1; index <= 9; index++) {
            candidates.add(mention(index, index, "video" + index, timelineJson(index, 1)));
        }
        givenCandidates(candidates);

        assertThat(service.findPlaceShorts(PLACE_KEY, null)).hasSize(PlaceShortsService.MAXIMUM_SHORT_COUNT);
    }

    @Test
    void passesCurrentVideoIdAsExclusionAndReturnsEmptyWhenNoCandidates() {
        givenCandidates(List.of());

        assertThat(service.findPlaceShorts(PLACE_KEY, " current ")).isEmpty();
        verify(placeMentionRepository).findShortsCandidatesByPlaceKey(eq(PLACE_KEY), eq("current"), any());
    }

    @Test
    void rejectsBlankOrTooLongPlaceKey() {
        assertThatThrownBy(() -> service.findPlaceShorts(" ", null)).isInstanceOf(SeoulitException.class);
        assertThatThrownBy(() -> service.findPlaceShorts("x".repeat(121), null))
                .isInstanceOf(SeoulitException.class);
        verifyNoInteractions(placeMentionRepository);
    }

    
    @Test
    void countsShortsOfManyPlaceKeysInOneQueryAndFillsMissingKeysWithZero() {
        when(placeMentionRepository.countShortsByPlaceKeys(any()))
                .thenReturn(java.util.Collections.singletonList(new Object[] {"official:abc", 54L}));

        assertThat(service.countPlaceShorts(List.of("official:abc", "name:none", "official:abc")))
                .containsEntry("official:abc", 54).containsEntry("name:none", 0).hasSize(2);
        verify(placeMentionRepository, org.mockito.Mockito.times(1)).countShortsByPlaceKeys(any());
    }

    @Test
    void rejectsEmptyOrTooManyOrBlankPlaceKeysForCount() {
        assertThatThrownBy(() -> service.countPlaceShorts(List.of())).isInstanceOf(SeoulitException.class);
        assertThatThrownBy(() -> service.countPlaceShorts(List.of(" "))).isInstanceOf(SeoulitException.class);
        assertThatThrownBy(() -> service.countPlaceShorts(
                java.util.Collections.nCopies(PlaceShortsService.MAXIMUM_COUNT_PLACE_KEY_COUNT + 1, "name:a")))
                .isInstanceOf(SeoulitException.class);
    }

    @Nested
    class AppearanceSecondsReaderTest {

    private final AppearanceSecondsReader reader = new AppearanceSecondsReader(new ObjectMapper());

    // 같은 장소의 등장 구간 중 가장 이른 시작 초 (소수점 버림)
    @Test
    void readsEarliestStartSecondsOfRequestedPlace() {
        String responseJson = """
                {"timeline":{"places":[
                  {"placeMentionId":1,"appearances":[{"startSeconds":30.9,"endSeconds":40},{"startSeconds":12.5,"endSeconds":20}]},
                  {"placeMentionId":2,"appearances":[{"startSeconds":3,"endSeconds":8}]}]}}
                """;

        assertThat(reader.readFirstAppearanceSeconds(responseJson, 1L)).hasValue(12);
    }

    @Test
    void returnsEmptyWhenTimelineOrAppearanceIsMissing() {
        assertThat(reader.readFirstAppearanceSeconds("{\"places\":[]}", 1L)).isEmpty();
        assertThat(reader.readFirstAppearanceSeconds(
                "{\"timeline\":{\"places\":[{\"placeMentionId\":1,\"appearances\":[]}]}}", 1L)).isEmpty();
        assertThat(reader.readFirstAppearanceSeconds(
                "{\"timeline\":{\"places\":[{\"placeMentionId\":2,\"appearances\":[{\"startSeconds\":5}]}]}}", 1L))
                .isEmpty();
    }

    @Test
    void returnsEmptyForBrokenJson() {
        assertThat(reader.readFirstAppearanceSeconds("not json", 1L)).isEmpty();
    }
}

    // 홈 추천 선택: 영상·채널 중복 제외, 공식 확인 장소 이름 먼저, 최대 3건, 5분 보관
    @Nested
    class InspirationServiceTest {

        private final AnalysisRepository analysisRepository = mock(AnalysisRepository.class);
        private final NearbyNameLocalizer nearbyNameLocalizer = mock(NearbyNameLocalizer.class);
        private final InspirationService inspirationService = new InspirationService(
                analysisRepository, new LiveInfoCache(), new ObjectMapper(), nearbyNameLocalizer);

        private InspirationCandidate candidate(long analysisId, long videoId, String channelTitle) {
            return new InspirationCandidate(
                    analysisId, "share" + analysisId, videoId, channelTitle, "http://img/" + analysisId, 100L, 3, 2);
        }

        private void givenResponse(long analysisId, String responseJson) {
            Analysis analysis = mock(Analysis.class);
            when(analysis.getResponseJson()).thenReturn(responseJson);
            when(analysisRepository.findById(analysisId)).thenReturn(Optional.of(analysis));
        }

        private String placesJson(String... nameAndStatusPairs) {
            StringBuilder places = new StringBuilder();
            for (int index = 0; index < nameAndStatusPairs.length; index += 2) {
                places.append(index == 0 ? "" : ",").append("{\"displayName\":\"").append(nameAndStatusPairs[index])
                        .append("\",\"matchStatus\":\"").append(nameAndStatusPairs[index + 1]).append("\"}");
            }
            return "{\"places\":[" + places + "]}";
        }

        private void givenCandidates(String language, InspirationCandidate... candidates) {
            when(analysisRepository.findInspirationCandidates(eq(language), eq(2L), any()))
                    .thenReturn(List.of(candidates));
        }

        @Test
        void skipsSameVideoAndSameChannelAndKeepsThree() {
            givenCandidates("ko",
                    candidate(1, 10, "채널A"), candidate(2, 10, "채널B"), candidate(3, 11, " 채널a "),
                    candidate(4, 12, "채널C"), candidate(5, 13, "채널D"), candidate(6, 14, "채널E"));
            for (long analysisId = 1; analysisId <= 6; analysisId++) {
                givenResponse(analysisId, placesJson("가게" + analysisId, "UNVERIFIED", "궁" + analysisId, "MATCHED"));
            }

            List<Inspiration> inspirations = inspirationService.findInspirations("ko");

            assertThat(inspirations).extracting(Inspiration::shareId).containsExactly("share1", "share4", "share5");
        }

        @Test
        void listsOfficialPlaceNamesFirstAndHidesInternalIds() {
            givenCandidates("ko", candidate(1, 10, "채널A"));
            givenResponse(1, placesJson("카페", "UNVERIFIED", "창덕궁", "MATCHED", "창덕궁", "MATCHED", "광장시장", "MATCHED"));

            Inspiration inspiration = inspirationService.findInspirations("ko").get(0);

            assertThat(inspiration.placeNames()).containsExactly("창덕궁", "광장시장", "카페");
            assertThat(inspiration.placeCount()).isEqualTo(3);
            assertThat(inspiration.thumbnailUrl()).isEqualTo("https://img/1");
        }

        @Test
        void skipsAnalysesWhoseStoredPlacesAreFewerThanTwoOrUnreadable() {
            givenCandidates("ko", candidate(1, 10, "채널A"), candidate(2, 11, "채널B"), candidate(3, 12, "채널C"));
            givenResponse(1, placesJson("창덕궁", "MATCHED", "창덕궁", "MATCHED"));
            givenResponse(2, "not json");
            givenResponse(3, placesJson("창덕궁", "MATCHED", "광장시장", "MATCHED"));

            assertThat(inspirationService.findInspirations("ko")).extracting(Inspiration::shareId)
                    .containsExactly("share3");
        }

        @Test
        void usesEnglishWhenLanguageMissingAndRejectsUnsupportedLanguage() {
            givenCandidates("en");

            assertThat(inspirationService.findInspirations(" ")).isEmpty();
            verify(analysisRepository).findInspirationCandidates(eq("en"), eq(2L), any());
            assertThatThrownBy(() -> inspirationService.findInspirations("xx")).isInstanceOf(SeoulitException.class);
        }

        @Test
        void servesRepeatedRequestFromCacheIncludingEmptyList() {
            givenCandidates("ko");

            inspirationService.findInspirations("ko");
            inspirationService.findInspirations("KO");

            verify(analysisRepository, org.mockito.Mockito.times(1)).findInspirationCandidates(any(), eq(2L), any());
        }

        // 이름 선택 규칙 하나: 화면 언어 공식 이름 > 번역 > 영어 > 한국어 (칩마다 같음)
        @Test
        void picksNamesWithOneRuleAcrossChips() {
            givenCandidates("zh-TW", candidate(1, 10, "채널A"));
            givenResponse(1, "{\"places\":["
                    + "{\"displayName\":\"景福宮\",\"matchStatus\":\"MATCHED\",\"nameOriginal\":\"경복궁\","
                    + "\"official\":{\"availableLanguages\":[\"zh-TW\"]}},"
                    + "{\"displayName\":\"Seongsu Cloud Bridge\",\"matchStatus\":\"MATCHED\",\"nameOriginal\":\"성수 구름다리\","
                    + "\"official\":{\"availableLanguages\":[\"en\"],\"extras\":{\"titles\":[{\"language\":\"ko\",\"title\":\"성수구름다리\"}]}}},"
                    + "{\"displayName\":\"반포대교 달빛무지개분수\",\"matchStatus\":\"UNVERIFIED\"}]}");
            when(nearbyNameLocalizer.findStoredNamesOrQueue(any(), eq("zh-TW")))
                    .thenReturn(java.util.Map.of("성수구름다리", "聖水雲橋", "반포대교 달빛무지개분수", "半浦大橋月光彩虹噴泉"));

            Inspiration inspiration = inspirationService.findInspirations("zh-TW").get(0);

            assertThat(inspiration.placeNames()).containsExactly("景福宮", "聖水雲橋", "半浦大橋月光彩虹噴泉");
        }

        // 번역이 아직 없으면 영어 이름, 영어도 없으면 한국어 이름 (한 칩 안에서도 같은 규칙)
        @Test
        void fallsBackToEnglishThenKoreanWhileTranslationIsPending() {
            givenCandidates("ja", candidate(1, 10, "채널A"));
            givenResponse(1, "{\"places\":["
                    + "{\"displayName\":\"Myeongdong\",\"matchStatus\":\"MATCHED\",\"nameOriginal\":\"명동\","
                    + "\"official\":{\"extras\":{\"titles\":[{\"language\":\"ko\",\"title\":\"명동\"}]}}},"
                    + "{\"displayName\":\"호텔 스카이파크 센트럴 명동점\",\"matchStatus\":\"MATCHED\"}]}");
            when(nearbyNameLocalizer.findStoredNamesOrQueue(any(), eq("ja"))).thenReturn(java.util.Map.of());

            assertThat(inspirationService.findInspirations("ja").get(0).placeNames())
                    .containsExactly("Myeongdong", "호텔 스카이파크 센트럴 명동점");
        }

        // 한국어 화면은 이름 번역 조회를 하지 않음
        @Test
        void doesNotTranslateNamesForKoreanScreen() {
            givenCandidates("ko", candidate(1, 10, "채널A"));
            givenResponse(1, placesJson("창덕궁", "MATCHED", "광장시장", "MATCHED"));

            inspirationService.findInspirations("ko");

            verifyNoInteractions(nearbyNameLocalizer);
        }
    }
}
