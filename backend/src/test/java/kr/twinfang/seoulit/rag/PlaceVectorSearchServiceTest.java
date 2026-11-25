package kr.twinfang.seoulit.rag;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;

class PlaceVectorSearchServiceTest {

    private final EmbeddingClient embeddingClient = mock(EmbeddingClient.class);
    private final PlaceIndexRepository placeIndexRepository = mock(PlaceIndexRepository.class);
    private final VectorDatabaseInitializer vectorDatabaseInitializer = mock(VectorDatabaseInitializer.class);
    private final PlaceVectorSearchService placeVectorSearchService =
            new PlaceVectorSearchService(embeddingClient, placeIndexRepository, vectorDatabaseInitializer);
    private final CallTrace callTrace = new CallTrace();

    @Test
    void returnsEmptyAndRecordsFallbackWhenEmbeddingServerFails() {
        enableRagWithIndexedRows(100);
        when(embeddingClient.embedQueries(any())).thenThrow(new EmbeddingException("embedding request failed"));

        Optional<List<List<VectorSearchHit>>> searchResult =
                placeVectorSearchService.searchByQueries(List.of("인사동 Insadong"), callTrace);

        assertThat(searchResult).isEmpty();
        assertThat(callTrace.findFallbacksByStep(PipelineStep.S3)).singleElement()
                .satisfies(fallbackRecord -> assertThat(fallbackRecord.operation())
                        .isEqualTo(FallbackKind.KEYWORD_ONLY_RETRIEVAL.getOperationName()));
    }

    @Test
    void returnsEmptyAndRecordsFallbackWhenVectorQueryFails() {
        enableRagWithIndexedRows(100);
        when(embeddingClient.embedQueries(any())).thenReturn(List.of(new float[EmbeddingClient.VECTOR_DIMENSIONS]));
        when(placeIndexRepository.searchNearest(any(), anyInt()))
                .thenThrow(new DataAccessResourceFailureException("connection lost"));

        assertThat(placeVectorSearchService.searchByQueries(List.of("인사동"), callTrace)).isEmpty();
        assertThat(callTrace.findFallbacksByStep(PipelineStep.S3)).hasSize(1);
    }

    @Test
    void returnsEmptyWithoutFallbackRecordWhenRagIsDisabledOrIndexIsEmpty() {
        when(embeddingClient.isConfigured()).thenReturn(false);
        assertThat(placeVectorSearchService.searchByQueries(List.of("인사동"), callTrace)).isEmpty();

        enableRagWithIndexedRows(0);
        assertThat(placeVectorSearchService.searchByQueries(List.of("인사동"), callTrace)).isEmpty();
        assertThat(callTrace.findFallbacksByStep(PipelineStep.S3)).isEmpty();
    }

    @Test
    void keepsOneLanguageVersionPerPlaceAndAtMostEightHits() {
        List<VectorSearchHit> hits = new java.util.ArrayList<>();
        hits.add(new VectorSearchHit(createCandidate("ENP000080"), 0.8));
        hits.add(new VectorSearchHit(createCandidate("KOP000080"), 0.7));
        for (int hitNumber = 0; hitNumber < 12; hitNumber++) {
            hits.add(new VectorSearchHit(createCandidate("KOP00010" + hitNumber), 0.6));
        }

        List<VectorSearchHit> uniqueHits = PlaceVectorSearchService.keepOneHitPerPlace(hits);

        assertThat(uniqueHits).hasSize(PlaceVectorSearchService.MAXIMUM_VECTOR_HIT_COUNT);
        assertThat(uniqueHits.get(0).candidate().contentId()).isEqualTo("ENP000080");
        assertThat(uniqueHits).noneMatch(hit -> hit.candidate().contentId().equals("KOP000080"));
    }

    @Test
    void buildsIndexTextAndVectorLiteral() {
        OfficialCandidate candidate = new OfficialCandidate(
                "KOP000072", "ko", "attraction", "경복궁", "조선의 법궁", "서울 종로구 사직로 161", 37.57, 126.97);

        assertThat(PlaceIndexService.buildIndexText(candidate))
                .isEqualTo("경복궁 | attraction | 조선의 법궁 | 서울 종로구 사직로 161");
        assertThat(PlaceIndexRepository.toVectorLiteral(new float[] {0.5f, -1.0f, 2.25f})).isEqualTo("[0.5,-1.0,2.25]");
    }

    private void enableRagWithIndexedRows(long indexedCount) {
        when(embeddingClient.isConfigured()).thenReturn(true);
        when(vectorDatabaseInitializer.isVectorDatabaseReady()).thenReturn(true);
        when(placeIndexRepository.countAll()).thenReturn(indexedCount);
    }

    private OfficialCandidate createCandidate(String contentId) {
        return new OfficialCandidate(contentId, "ko", "shopping", "인사동", "", "서울", 37.57, 126.98);
    }
}
