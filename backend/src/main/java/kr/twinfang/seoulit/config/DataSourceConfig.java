package kr.twinfang.seoulit.config;

import com.zaxxer.hikari.HikariDataSource;
import javax.sql.DataSource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 데이터소스 선택: DATABASE_URL 있으면 PostgreSQL(+pgvector), 없으면 H2 파일(RAG 색인 꺼짐)
 */
@Slf4j
@Configuration
public class DataSourceConfig {

    private static final String H2_FILE_URL = "jdbc:h2:file:./data/seoulit;AUTO_SERVER=TRUE";
    private static final String H2_USERNAME = "sa";
    private static final String POSTGRESQL_URL_PREFIX = "jdbc:postgresql:";
    // 색인 작업·분석이 함께 돌 때의 연결 수
    private static final int MAXIMUM_POOL_SIZE = 12;

    @Bean
    public DataSource dataSource(SeoulitExpansionProperties expansionProperties) {
        SeoulitExpansionProperties.Database database = expansionProperties.database();
        HikariDataSource dataSource = new HikariDataSource();
        dataSource.setMaximumPoolSize(MAXIMUM_POOL_SIZE);
        if (database.isConfigured()) {
            dataSource.setJdbcUrl(database.url().trim());
            dataSource.setUsername(database.username());
            dataSource.setPassword(database.password());
            log.info("[datasource] selected : postgresql");
        } else {
            dataSource.setJdbcUrl(H2_FILE_URL);
            dataSource.setUsername(H2_USERNAME);
            dataSource.setPassword("");
            log.info("[datasource] selected : h2 file (DATABASE_URL is not configured, rag index disabled)");
        }
        return dataSource;
    }

    /**
     * 벡터 검색을 쓸 수 있는 DB인지 (PostgreSQL 접속 주소일 때만)
     */
    public static boolean isPostgresqlUrl(String databaseUrl) {
        return databaseUrl != null && databaseUrl.trim().startsWith(POSTGRESQL_URL_PREFIX);
    }
}
