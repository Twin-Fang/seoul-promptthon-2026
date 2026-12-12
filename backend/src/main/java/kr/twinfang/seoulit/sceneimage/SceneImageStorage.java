package kr.twinfang.seoulit.sceneimage;

import io.minio.BucketExistsArgs;
import io.minio.GetObjectArgs;
import io.minio.ListObjectsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.Result;
import io.minio.messages.Item;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * 장면 캡처 저장·조회·삭제 (버킷은 비공개, 화면에는 백엔드 경로로 전달)
 * 저장소 장애는 분석을 실패시키지 않음
 */
@Slf4j
@Component
public class SceneImageStorage {

    // 화면이 부르는 경로 (SceneImageController 와 같은 값)
    static final String PUBLIC_PATH_PREFIX = "/api/scene-images/";
    // 객체 이름: scenes/{shareId}/{장면 순번}.jpg
    private static final String OBJECT_PREFIX = "scenes/";
    private static final String CONTENT_TYPE_JPEG = "image/jpeg";
    private static final long TIMEOUT_MILLISECONDS = 5_000;
    // 장면 1건당 저장 시도 횟수 (잠깐의 저장소 장애는 재시도로 넘김)
    private static final int SAVE_ATTEMPT_COUNT = 3;
    // 재시도 대기: 시도 횟수 x 이 값
    private static final long RETRY_DELAY_MILLISECONDS = 300;
    // 분석 1건의 저장 전체 상한 (장애가 길어도 분석 시간이 이 이상 늘지 않게)
    private static final long SAVE_BUDGET_MILLISECONDS = 30_000;

    private final String bucket;
    // 설정이 없으면 null
    private final MinioClient client;
    private final long saveBudgetMilliseconds;
    private final long retryDelayMilliseconds;
    private volatile boolean isBucketReady;

    @Autowired
    public SceneImageStorage(SceneImageProperties properties) {
        this(properties.bucket(), properties.isConfigured() ? createClient(properties) : null,
                SAVE_BUDGET_MILLISECONDS, RETRY_DELAY_MILLISECONDS);
    }

    // 테스트용: 저장소 클라이언트·시간 상한·재시도 대기 교체
    SceneImageStorage(String bucket, MinioClient client, long saveBudgetMilliseconds, long retryDelayMilliseconds) {
        this.bucket = bucket;
        this.client = client;
        this.saveBudgetMilliseconds = saveBudgetMilliseconds;
        this.retryDelayMilliseconds = retryDelayMilliseconds;
    }

    /**
     * 장면 순서대로 저장: 저장한 장면은 화면 경로, 이미지가 없거나 저장하지 못한 장면은 null
     * 장면마다 짧게 재시도하고 실패한 장면만 null, 전체 시간 상한을 넘으면 남은 장면은 건너뜀
     */
    public List<String> saveScenes(String shareId, List<String> imagesBase64) {
        List<String> imageUrls = new ArrayList<>(Collections.nCopies(imagesBase64.size(), null));
        if (client == null) {
            return imageUrls;
        }
        long deadlineNanos = System.nanoTime() + saveBudgetMilliseconds * 1_000_000;
        try {
            createBucketIfMissing();
        } catch (Exception exception) {
            log.warn("[scene image] save failed : bucket not ready : {}", exception.toString());
            return imageUrls;
        }
        int savedCount = 0;
        int failedCount = 0;
        String lastFailureReason = null;
        boolean hasStoppedEarly = false;
        for (int sceneIndex = 0; sceneIndex < imagesBase64.size(); sceneIndex++) {
            String imageBase64 = imagesBase64.get(sceneIndex);
            if (imageBase64 == null || imageBase64.isBlank()) {
                continue;
            }
            if (System.nanoTime() > deadlineNanos) {
                hasStoppedEarly = true;
                break;
            }
            try {
                byte[] image = Base64.getDecoder().decode(imageBase64);
                saveWithRetry(toObjectName(shareId, sceneIndex), image, deadlineNanos);
                imageUrls.set(sceneIndex, PUBLIC_PATH_PREFIX + shareId + "/" + sceneIndex);
                savedCount++;
            } catch (IllegalArgumentException invalidBase64) {
                lastFailureReason = "scene " + sceneIndex + " invalid base64";
                failedCount++;
            } catch (Exception storageFailure) {
                lastFailureReason = "scene " + sceneIndex + " " + storageFailure;
                failedCount++;
            }
        }
        log.info("[scene image] saved {}/{} : failed={} stoppedEarly={} lastFailure={}",
                savedCount, imagesBase64.size(), failedCount, hasStoppedEarly, lastFailureReason);
        return imageUrls;
    }

    // 저장 재시도 (시도 횟수 3, 대기는 시도 횟수에 비례, 시간 상한 안에서만)
    private void saveWithRetry(String objectName, byte[] image, long deadlineNanos) throws Exception {
        for (int attempt = 1; ; attempt++) {
            try {
                save(objectName, image);
                return;
            } catch (Exception storageFailure) {
                if (attempt >= SAVE_ATTEMPT_COUNT || System.nanoTime() > deadlineNanos) {
                    throw storageFailure;
                }
                Thread.sleep(retryDelayMilliseconds * attempt);
            }
        }
    }

    public Optional<byte[]> find(String shareId, int sceneIndex) {
        if (client == null) {
            return Optional.empty();
        }
        try (InputStream stream = client.getObject(GetObjectArgs.builder()
                .bucket(bucket)
                .object(toObjectName(shareId, sceneIndex))
                .build())) {
            return Optional.of(stream.readAllBytes());
        } catch (Exception exception) {
            log.warn("[scene image] read failed : {}", exception.toString());
            return Optional.empty();
        }
    }

    // 분석 1건의 장면 모두 삭제 (보존 기간 정리)
    public void deleteAll(String shareId) {
        if (client == null) {
            return;
        }
        try {
            for (Result<Item> item : client.listObjects(ListObjectsArgs.builder()
                    .bucket(bucket)
                    .prefix(OBJECT_PREFIX + shareId + "/")
                    .build())) {
                client.removeObject(RemoveObjectArgs.builder()
                        .bucket(bucket)
                        .object(item.get().objectName())
                        .build());
            }
        } catch (Exception exception) {
            log.warn("[scene image] delete failed : {}", exception.toString());
        }
    }

    private static MinioClient createClient(SceneImageProperties properties) {
        MinioClient minioClient = MinioClient.builder()
                .endpoint(properties.endpoint())
                .credentials(properties.accessKey(), properties.secretKey())
                .build();
        minioClient.setTimeout(TIMEOUT_MILLISECONDS, TIMEOUT_MILLISECONDS, TIMEOUT_MILLISECONDS);
        return minioClient;
    }

    private void createBucketIfMissing() throws Exception {
        if (isBucketReady) {
            return;
        }
        if (!client.bucketExists(BucketExistsArgs.builder().bucket(bucket).build())) {
            client.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
        }
        isBucketReady = true;
    }

    private void save(String objectName, byte[] image) throws Exception {
        client.putObject(PutObjectArgs.builder()
                .bucket(bucket)
                .object(objectName)
                .stream(new ByteArrayInputStream(image), image.length, -1)
                .contentType(CONTENT_TYPE_JPEG)
                .build());
    }

    private static String toObjectName(String shareId, int sceneIndex) {
        return OBJECT_PREFIX + shareId + "/" + sceneIndex + ".jpg";
    }
}
