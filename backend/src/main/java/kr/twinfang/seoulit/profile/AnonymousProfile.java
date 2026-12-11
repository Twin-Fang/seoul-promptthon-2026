package kr.twinfang.seoulit.profile;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 동의한 여행자의 익명 프로필 1건 (anonymous_profile)
 * 이름, 연락처, 식별자, IP 열 없음. 보존 기간이 지나면 RetentionService 가 삭제
 */
@Entity
@Table(name = "anonymous_profile", indexes = @Index(name = "idx_anonymous_profile_created_at", columnList = "created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AnonymousProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String countryCode;

    private String ageGroup;

    private String gender;

    // 여러 값은 쉼표 구분
    private String interests;

    private String conditions;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static AnonymousProfile create(String countryCode, String ageGroup, String gender,
            String interests, String conditions) {
        AnonymousProfile anonymousProfile = new AnonymousProfile();
        anonymousProfile.countryCode = countryCode;
        anonymousProfile.ageGroup = ageGroup;
        anonymousProfile.gender = gender;
        anonymousProfile.interests = interests;
        anonymousProfile.conditions = conditions;
        anonymousProfile.createdAt = Instant.now();
        return anonymousProfile;
    }
}
