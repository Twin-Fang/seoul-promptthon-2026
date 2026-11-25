package kr.twinfang.seoulit.rag;

import jakarta.annotation.PostConstruct;
import kr.twinfang.seoulit.config.DataSourceConfig;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;

/**
 * 기동 시 벡터 테이블 준비: PostgreSQL일 때만 official_place_index·HNSW 인덱스 생성
 * 실패해도 기동은 계속 (RAG만 꺼짐, 키워드 검색으로 진행)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class VectorDatabaseInitializer {

    private final SeoulitExpansionProperties expansionProperties;
    private final PlaceIndexRepository placeIndexRepository;
    private volatile boolean isVectorDatabaseReady;

    @PostConstruct
    public void prepareVectorTable() {
        if (!DataSourceConfig.isPostgresqlUrl(expansionProperties.database().url())) {
            log.info("[place index] skipped : vector table (postgresql is not configured)");
            return;
        }
        try {
            placeIndexRepository.createSchemaIfMissing();
            isVectorDatabaseReady = true;
            log.info("[place index] ready : vector table and hnsw index");
        } catch (DataAccessException exception) {
            log.warn("[place index] failed : vector table setup ({})", exception.getClass().getSimpleName());
        }
    }

    public boolean isVectorDatabaseReady() {
        return isVectorDatabaseReady;
    }
}
