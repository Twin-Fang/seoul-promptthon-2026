package kr.twinfang.seoulit.sceneimage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import io.minio.BucketExistsArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import java.io.IOException;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

// 장면 하나의 저장 실패는 그 장면만 null, 연속 3번이면 중단
class SceneImageStorageFailureTest {

    private static final String SHARE_ID = "abcdefgh12345678";
    private static final String IMAGE = "aW1hZ2U=";

    private final MinioClient client = mock(MinioClient.class);
    private final SceneImageStorage storage = new SceneImageStorage("seoulit", client);

    private void failPutObjectOnCalls(int... failingCallNumbers) throws Exception {
        when(client.bucketExists(any(BucketExistsArgs.class))).thenReturn(true);
        int[] callCounter = {0};
        when(client.putObject(any(PutObjectArgs.class))).thenAnswer(invocation -> {
            callCounter[0]++;
            for (int failingCallNumber : failingCallNumbers) {
                if (failingCallNumber == callCounter[0]) {
                    throw new IOException("timeout");
                }
            }
            return null;
        });
    }

    @Test
    void continuesAfterOneSceneFails() throws Exception {
        failPutObjectOnCalls(1);

        List<String> imageUrls = storage.saveScenes(SHARE_ID, List.of(IMAGE, IMAGE, IMAGE));

        assertThat(imageUrls).containsExactly(null, "/api/scene-images/" + SHARE_ID + "/1",
                "/api/scene-images/" + SHARE_ID + "/2");
        verify(client, times(3)).putObject(any(PutObjectArgs.class));
    }

    @Test
    void skipsOnlySceneWithInvalidBase64() throws Exception {
        failPutObjectOnCalls();

        List<String> imageUrls = storage.saveScenes(SHARE_ID, List.of("not base64!!", IMAGE));

        assertThat(imageUrls).containsExactly(null, "/api/scene-images/" + SHARE_ID + "/1");
    }

    @Test
    void stopsAfterThreeConsecutiveFailures() throws Exception {
        failPutObjectOnCalls(1, 2, 3, 4, 5, 6);

        List<String> imageUrls = storage.saveScenes(SHARE_ID, Collections.nCopies(6, IMAGE));

        assertThat(imageUrls).containsOnlyNulls();
        verify(client, times(3)).putObject(any(PutObjectArgs.class));
    }
}
