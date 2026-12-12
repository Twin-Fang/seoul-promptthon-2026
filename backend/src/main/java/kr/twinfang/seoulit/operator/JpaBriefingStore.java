package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * DB 브리핑 저장소: 저장 시 최신 5건만 남김, 읽지 못하는 값은 없는 것으로 취급
 */
@Slf4j
@Component
public class JpaBriefingStore implements BriefingStore {

    // 보관 건수 (digest 가 바뀔 때마다 1건씩 늘어나므로 상한)
    private static final int RETAINED_ENTRY_COUNT = 5;

    private final OperatorBriefingRepository repository;
    private final ObjectMapper objectMapper;

    public JpaBriefingStore(OperatorBriefingRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Override
    public Optional<StoredBriefing> findLatest() {
        return repository.findFirstByOrderByGeneratedAtDesc().flatMap(entry -> {
            try {
                return Optional.of(new StoredBriefing(
                        entry.getDigestHash(), objectMapper.readValue(entry.getResponseJson(), BriefingResponse.class)));
            } catch (JsonProcessingException exception) {
                log.warn("[operator briefing] saved briefing not readable");
                return Optional.empty();
            }
        });
    }

    @Override
    public void save(String digestHash, BriefingResponse response) {
        try {
            Instant generatedAt = OffsetDateTime.parse(response.generatedAt()).toInstant();
            repository.save(OperatorBriefingEntry.create(digestHash, objectMapper.writeValueAsString(response), generatedAt));
            List<OperatorBriefingEntry> entries = repository.findAllByOrderByGeneratedAtDesc();
            if (entries.size() > RETAINED_ENTRY_COUNT) {
                repository.deleteAll(entries.subList(RETAINED_ENTRY_COUNT, entries.size()));
            }
        } catch (JsonProcessingException | RuntimeException failure) {
            // 저장 실패가 브리핑 응답을 막지 않음
            log.warn("[operator briefing] not saved : {}", failure.getClass().getSimpleName());
        }
    }
}
