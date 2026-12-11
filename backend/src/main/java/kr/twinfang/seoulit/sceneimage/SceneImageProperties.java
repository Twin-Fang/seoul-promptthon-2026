package kr.twinfang.seoulit.sceneimage;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * 장면 캡처 저장소 (S3 호환): 주소·키가 하나라도 비면 저장하지 않음
 */
@ConfigurationProperties("seoulit.image-storage")
public record SceneImageProperties(
        @DefaultValue("") String endpoint,
        @DefaultValue("") String accessKey,
        @DefaultValue("") String secretKey,
        @DefaultValue("seoulit") String bucket) {

    boolean isConfigured() {
        return !endpoint.isBlank() && !accessKey.isBlank() && !secretKey.isBlank();
    }
}
