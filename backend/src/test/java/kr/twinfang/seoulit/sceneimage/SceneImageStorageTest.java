package kr.twinfang.seoulit.sceneimage;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

// 저장소 설정이 없거나 닿지 않아도 분석은 계속
class SceneImageStorageTest {

    @Test
    void savesNothingWhenStorageIsNotConfigured() {
        SceneImageStorage storage = new SceneImageStorage(new SceneImageProperties("", "", "", "seoulit"));

        assertThat(storage.saveScenes("abcdefgh12345678", List.of("aW1hZ2U="))).containsExactly((String) null);
        assertThat(storage.find("abcdefgh12345678", 0)).isEmpty();
    }

    @Test
    void returnsNoPathWhenStorageIsUnreachable() {
        SceneImageStorage storage =
                new SceneImageStorage(new SceneImageProperties("http://127.0.0.1:1", "key", "secret", "seoulit"));

        assertThat(storage.saveScenes("abcdefgh12345678", List.of("aW1hZ2U="))).containsExactly((String) null);
    }
}
