package kr.twinfang.seoulit.placelanguage;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * place_translation 접근
 */
public interface PlaceTranslationRepository extends JpaRepository<PlaceTranslationEntry, String> {
}
