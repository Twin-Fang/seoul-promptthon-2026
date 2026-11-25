package kr.twinfang.seoulit.rag;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;
import kr.twinfang.seoulit.visitseoul.ContentIdParser;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * official_place_index 접근 (PostgreSQL + pgvector, JdbcTemplate 직접 SQL)
 * 테이블·HNSW 인덱스 생성, 넣기, 코사인 거리(<=>) 검색, 건수 조회
 */
@Repository
@RequiredArgsConstructor
public class PlaceIndexRepository {

    private static final String CREATE_TABLE_SQL = """
            create table if not exists official_place_index (
                content_id varchar(40) primary key,
                base_id varchar(40) not null,
                language varchar(8) not null,
                category_group varchar(30) not null,
                title varchar(500) not null,
                summary text,
                address varchar(700),
                latitude double precision,
                longitude double precision,
                embedding vector(%d) not null,
                indexed_at timestamptz not null)
            """.formatted(EmbeddingClient.VECTOR_DIMENSIONS);
    private static final String CREATE_VECTOR_INDEX_SQL = """
            create index if not exists idx_official_place_index_embedding
            on official_place_index using hnsw (embedding vector_cosine_ops)
            """;
    private static final String UPSERT_SQL = """
            insert into official_place_index
                (content_id, base_id, language, category_group, title, summary, address, latitude, longitude,
                 embedding, indexed_at)
            values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?::vector, ?)
            on conflict (content_id) do update set
                base_id = excluded.base_id, language = excluded.language, category_group = excluded.category_group,
                title = excluded.title, summary = excluded.summary, address = excluded.address,
                latitude = excluded.latitude, longitude = excluded.longitude, embedding = excluded.embedding,
                indexed_at = excluded.indexed_at
            """;
    // 유사도 = 1 - 코사인 거리
    private static final String SEARCH_SQL = """
            select content_id, language, category_group, title, summary, address, latitude, longitude,
                   1 - (embedding <=> ?::vector) as similarity
            from official_place_index
            order by embedding <=> ?::vector
            limit ?
            """;
    private static final int TITLE_MAX_LENGTH = 500;
    private static final int ADDRESS_MAX_LENGTH = 700;

    private final JdbcTemplate jdbcTemplate;

    public void createSchemaIfMissing() {
        jdbcTemplate.execute(CREATE_TABLE_SQL);
        jdbcTemplate.execute(CREATE_VECTOR_INDEX_SQL);
    }

    /**
     * 색인 행 묶음 넣기 (같은 content_id면 덮어씀, candidates와 embeddings는 같은 순서)
     */
    public void upsertAll(List<OfficialCandidate> candidates, List<float[]> embeddings) {
        Timestamp indexedAt = Timestamp.from(Instant.now());
        List<Integer> candidateIndexes = IntStream.range(0, candidates.size()).boxed().toList();
        jdbcTemplate.batchUpdate(UPSERT_SQL, candidateIndexes, candidateIndexes.size(), (statement, candidateIndex) -> {
            OfficialCandidate candidate = candidates.get(candidateIndex);
            statement.setString(1, candidate.contentId());
            statement.setString(2, ContentIdParser.toBaseId(candidate.contentId()));
            statement.setString(3, candidate.language());
            statement.setString(4, candidate.categoryGroup());
            statement.setString(5, truncate(candidate.title(), TITLE_MAX_LENGTH));
            statement.setString(6, candidate.summary());
            statement.setString(7, truncate(candidate.address(), ADDRESS_MAX_LENGTH));
            statement.setObject(8, candidate.latitude());
            statement.setObject(9, candidate.longitude());
            statement.setString(10, toVectorLiteral(embeddings.get(candidateIndex)));
            statement.setTimestamp(11, indexedAt);
        });
    }

    /**
     * 질의 벡터와 가까운 순 (코사인 거리 <=>, 유사도는 0~1로 맞춤)
     */
    public List<VectorSearchHit> searchNearest(float[] queryEmbedding, int maximumHitCount) {
        String vectorLiteral = toVectorLiteral(queryEmbedding);
        return jdbcTemplate.query(
                SEARCH_SQL,
                (resultSet, rowNumber) -> new VectorSearchHit(
                        new OfficialCandidate(
                                resultSet.getString("content_id"),
                                resultSet.getString("language"),
                                resultSet.getString("category_group"),
                                resultSet.getString("title"),
                                resultSet.getString("summary"),
                                resultSet.getString("address"),
                                (Double) resultSet.getObject("latitude"),
                                (Double) resultSet.getObject("longitude")),
                        Math.max(0.0, Math.min(1.0, resultSet.getDouble("similarity")))),
                vectorLiteral, vectorLiteral, maximumHitCount);
    }

    public Set<String> findAllContentIds() {
        return new HashSet<>(jdbcTemplate.queryForList("select content_id from official_place_index", String.class));
    }

    public long countAll() {
        Long rowCount = jdbcTemplate.queryForObject("select count(*) from official_place_index", Long.class);
        return rowCount == null ? 0 : rowCount;
    }

    public Instant findLastIndexedAt() {
        Timestamp lastIndexedAt =
                jdbcTemplate.queryForObject("select max(indexed_at) from official_place_index", Timestamp.class);
        return lastIndexedAt == null ? null : lastIndexedAt.toInstant();
    }

    /**
     * 언어 > 분류 > 색인 건수
     */
    public Map<String, Map<String, Long>> countByLanguageAndCategory() {
        Map<String, Map<String, Long>> countByLanguage = new TreeMap<>();
        jdbcTemplate.query(
                "select language, category_group, count(*) as row_count from official_place_index"
                        + " group by language, category_group order by language, category_group",
                resultSet -> {
                    countByLanguage
                            .computeIfAbsent(resultSet.getString("language"), language -> new LinkedHashMap<>())
                            .put(resultSet.getString("category_group"), resultSet.getLong("row_count"));
                });
        return countByLanguage;
    }

    public void deleteAll() {
        jdbcTemplate.update("delete from official_place_index");
    }

    // 실수 배열 > pgvector 문자열 표기: [0.1,0.2,...]
    static String toVectorLiteral(float[] embedding) {
        StringBuilder vectorLiteral = new StringBuilder("[");
        for (int dimensionIndex = 0; dimensionIndex < embedding.length; dimensionIndex++) {
            if (dimensionIndex > 0) {
                vectorLiteral.append(',');
            }
            vectorLiteral.append(embedding[dimensionIndex]);
        }
        return vectorLiteral.append(']').toString();
    }

    private String truncate(String text, int maximumLength) {
        if (text == null) {
            return "";
        }
        return text.length() <= maximumLength ? text : text.substring(0, maximumLength);
    }
}
