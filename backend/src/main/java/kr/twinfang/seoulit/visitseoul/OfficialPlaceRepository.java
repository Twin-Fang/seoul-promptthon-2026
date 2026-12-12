package kr.twinfang.seoulit.visitseoul;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * official_place 접근: base_id로 조회
 */
public interface OfficialPlaceRepository extends JpaRepository<OfficialPlace, Long> {

    Optional<OfficialPlace> findByBaseId(String baseId);

    List<OfficialPlace> findAllByBaseIdIn(Collection<String> baseIds);
}
