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

// 잠깐의 저장 실패로 남은 장면이 통째로 빠지지 않는지 (#124)
class SceneImageStorageFailureTest {

    private static final String SHARE_ID = "abcdefgh12345678";
    private static final String IMAGE = "aW1hZ2U=";
    private static final long NO_RETRY_DELAY_MILLISECONDS = 0;
    private static final long LONG_BUDGET_MILLISECONDS = 60_000;

    private final MinioClient client = mock(MinioClient.class);
    private final SceneImageStorage storage =
            new SceneImageStorage("seoulit", client, LONG_BUDGET_MILLISECONDS, NO_RETRY_DELAY_MILLISECONDS);

    // 지정한 번째 putObject 호출만 실패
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
    void recoversSceneByRetryAfterTransientFailure() throws Exception {
        failPutObjectOnCalls(1);

        List<String> imageUrls = storage.saveScenes(SHARE_ID, List.of(IMAGE, IMAGE));

        assertThat(imageUrls).containsExactly("/api/scene-images/" + SHARE_ID + "/0",
                "/api/scene-images/" + SHARE_ID + "/1");
        verify(client, times(3)).putObject(any(PutObjectArgs.class));
    }

    @Test
    void keepsSavingRemainingScenesAfterConsecutiveSceneFailures() throws Exception {
        // 장면 1~3 이 각각 재시도 3번 모두 실패해도 장면 4 이후는 저장 (#124: 연속 실패 중단 제거)
        failPutObjectOnCalls(2, 3, 4, 5, 6, 7, 8, 9, 10);

        List<String> imageUrls = storage.saveScenes(SHARE_ID, Collections.nCopies(6, IMAGE));

        assertThat(imageUrls.get(0)).isNotNull();
        assertThat(imageUrls.subList(1, 4)).containsOnlyNulls();
        assertThat(imageUrls.get(4)).isNotNull();
        assertThat(imageUrls.get(5)).isNotNull();
    }

    @Test
    void skipsOnlySceneWithInvalidBase64() throws Exception {
        failPutObjectOnCalls();

        List<String> imageUrls = storage.saveScenes(SHARE_ID, List.of("not base64!!", IMAGE));

        assertThat(imageUrls).containsExactly(null, "/api/scene-images/" + SHARE_ID + "/1");
    }

    @Test
    void stopsAtTimeBudgetWhenStorageStaysDown() throws Exception {
        failPutObjectOnCalls(java.util.stream.IntStream.rangeClosed(1, 1000).toArray());
        SceneImageStorage shortBudgetStorage = new SceneImageStorage("seoulit", client, 50, 40);

        long startNanos = System.nanoTime();
        List<String> imageUrls = shortBudgetStorage.saveScenes(SHARE_ID, Collections.nCopies(100, IMAGE));
        long elapsedMilliseconds = (System.nanoTime() - startNanos) / 1_000_000;

        assertThat(imageUrls).containsOnlyNulls();
        assertThat(elapsedMilliseconds).isLessThan(2_000);
    }
}
