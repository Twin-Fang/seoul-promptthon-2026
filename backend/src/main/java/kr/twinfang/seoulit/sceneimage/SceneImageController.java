package kr.twinfang.seoulit.sceneimage;

import java.time.Duration;
import kr.twinfang.seoulit.analysis.ShareIdGenerator;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * 장면 캡처 조회: 공유 ID를 아는 사람만 (공유 결과와 같은 범위)
 */
@RestController
@RequiredArgsConstructor
public class SceneImageController {

    private static final Duration BROWSER_CACHE_DURATION = Duration.ofDays(1);

    private final SceneImageStorage sceneImageStorage;

    @GetMapping(SceneImageStorage.PUBLIC_PATH_PREFIX + "{shareId}/{sceneIndex}")
    public ResponseEntity<byte[]> findSceneImage(@PathVariable String shareId, @PathVariable int sceneIndex) {
        if (!ShareIdGenerator.isValidShareId(shareId) || sceneIndex < 0) {
            throw new SeoulitException(ErrorCode.NOT_FOUND);
        }
        byte[] image = sceneImageStorage.find(shareId, sceneIndex)
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND));
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(BROWSER_CACHE_DURATION))
                .body(image);
    }
}
