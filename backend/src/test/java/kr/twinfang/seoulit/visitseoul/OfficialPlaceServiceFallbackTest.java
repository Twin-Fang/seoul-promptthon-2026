package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallTrace;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class OfficialPlaceServiceFallbackTest {

    private static final String KOREAN_DETAIL_JSON = """
            {"id":"KOP000072","baseId":"000072","title":"경복궁","categoryGroup":"attraction",
             "location":{"address":"서울 종로구 사직로 161","lat":37.5796,"lng":126.977},
             "langCids":{"ko":"KOP000072","en":"ENP000072"}}""";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);
    private final OfficialPlaceRepository officialPlaceRepository = mock(OfficialPlaceRepository.class);
    private final OfficialPlaceService officialPlaceService =
            new OfficialPlaceService(visitSeoulMcpClient, officialPlaceRepository, objectMapper);

    // 상세 조회 실패 시 기한(24시간) 지난 캐시라도 사용
    @Test
    void usesStaleCacheWhenDetailFetchFails() throws Exception {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.of(createStalePlace()));

        Optional<ResolvedOfficialPlace> resolvedPlace =
                officialPlaceService.resolveOfficialPlace("ENP000072", "en", new CallTrace());

        assertThat(resolvedPlace).isPresent();
        assertThat(resolvedPlace.get().officialPlaceView().title()).isEqualTo("경복궁");
    }

    @Test
    void returnsEmptyWhenDetailFetchFailsAndNoCacheExists() {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.empty());

        assertThat(officialPlaceService.resolveOfficialPlace("ENP000072", "en", new CallTrace())).isEmpty();
    }

    // 상세도 저장값도 없으면 검색 색인의 공식 정보로 표시 (#65)
    @Test
    void usesIndexedCandidateWhenDetailFetchFailsAndNoCacheExists() {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.empty());
        when(officialPlaceRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Optional<ResolvedOfficialPlace> resolvedPlace =
                officialPlaceService.resolveOfficialPlace(createKoreanCandidate(), "ko", new CallTrace());

        assertThat(resolvedPlace).isPresent();
        OfficialPlaceView view = resolvedPlace.get().officialPlaceView();
        assertThat(view.title()).isEqualTo("경복궁");
        assertThat(view.address()).isEqualTo("서울 종로구 사직로 161");
        assertThat(view.latitude()).isEqualTo(37.5796);
        assertThat(view.availableLanguages()).containsExactly("ko");
        // 색인에 없는 값은 지어내지 않음
        assertThat(view.operatingHours()).isNull();
        assertThat(view.missingLanguages()).isEmpty();
        assertThat(view.sourceFetchedAt()).isNull();
        assertThat(resolvedPlace.get().officialPlace().getTitleKo()).isEqualTo("경복궁");
    }

    // 저장값이 있으면 색인보다 저장값 우선
    @Test
    void prefersStaleCacheOverIndexedCandidate() throws Exception {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.of(createStalePlace()));

        Optional<ResolvedOfficialPlace> resolvedPlace =
                officialPlaceService.resolveOfficialPlace(createKoreanCandidate(), "ko", new CallTrace());

        assertThat(resolvedPlace.orElseThrow().officialPlaceView().availableLanguages()).containsExactly("ko", "en");
    }

    private OfficialCandidate createKoreanCandidate() {
        return new OfficialCandidate(
                "KOP000072", "ko", "attraction", "경복궁", "조선의 법궁", "서울 종로구 사직로 161", 37.5796, 126.977);
    }

    // 3일 전에 저장된 한국어판 캐시
    private OfficialPlace createStalePlace() throws Exception {
        JsonNode koreanDetail = objectMapper.readTree(KOREAN_DETAIL_JSON);
        OfficialPlace officialPlace = OfficialPlace.create("000072");
        officialPlace.applyDetail(
                OfficialPlaceView.fromDetail(koreanDetail), "attraction", "경복궁", null,
                objectMapper.writeValueAsString(objectMapper.createObjectNode().set("ko", koreanDetail)));
        ReflectionTestUtils.setField(officialPlace, "cachedAt", Instant.now().minusSeconds(3 * 24 * 3600));
        return officialPlace;
    }
}
