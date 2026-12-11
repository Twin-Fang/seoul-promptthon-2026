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
    // 저장소 오류가 이만큼 연속되면 장애로 보고 남은 장면을 건너뜀 (장면마다 시간 초과를 기다리지 않게)
    private static final int STORAGE_FAILURE_STOP_COUNT = 3;

    private final String bucket;
    // 설정이 없으면 null
    private final MinioClient client;
    private volatile boolean isBucketReady;

    @Autowired
    public SceneImageStorage(SceneImageProperties properties) {
        this(properties.bucket(), properties.isConfigured() ? createClient(properties) : null);
    }

    // 테스트용: 저장소 클라이언트 교체
    SceneImageStorage(String bucket, MinioClient client) {
        this.bucket = bucket;
        this.client = client;
    }

    /**
     * 장면 순서대로 저장: 저장한 장면은 화면 경로, 이미지가 없거나 저장하지 못한 장면은 null
     * 한 장면의 실패는 그 장면만 null 로 두고 계속, 저장소 오류가 연속 3번이면 중단
     */
    public List<String> saveScenes(String shareId, List<String> imagesBase64) {
        List<String> imageUrls = new ArrayList<>(Collections.nCopies(imagesBase64.size(), null));
        if (client == null) {
            return imageUrls;
        }
        try {
            createBucketIfMissing();
        } catch (Exception exception) {
            log.warn("[scene image] save failed : bucket not ready : {}", exception.toString());
            return imageUrls;
        }
        int savedCount = 0;
        int consecutiveStorageFailureCount = 0;
        String lastFailureReason = null;
        boolean hasStoppedEarly = false;
        for (int sceneIndex = 0; sceneIndex < imagesBase64.size(); sceneIndex++) {
            String imageBase64 = imagesBase64.get(sceneIndex);
            if (imageBase64 == null || imageBase64.isBlank()) {
                continue;
            }
            try {
                byte[] image = Base64.getDecoder().decode(imageBase64);
                save(toObjectName(shareId, sceneIndex), image);
                imageUrls.set(sceneIndex, PUBLIC_PATH_PREFIX + shareId + "/" + sceneIndex);
                savedCount++;
                consecutiveStorageFailureCount = 0;
            } catch (IllegalArgumentException invalidBase64) {
                // 잘못된 base64 는 저장소 장애가 아니므로 연속 실패에 세지 않음
                lastFailureReason = "scene " + sceneIndex + " invalid base64";
            } catch (Exception storageFailure) {
                lastFailureReason = "scene " + sceneIndex + " " + storageFailure;
                consecutiveStorageFailureCount++;
                if (consecutiveStorageFailureCount >= STORAGE_FAILURE_STOP_COUNT) {
                    hasStoppedEarly = true;
                    break;
                }
            }
        }
        log.info("[scene image] saved {}/{} : stoppedEarly={} lastFailure={}",
                savedCount, imagesBase64.size(), hasStoppedEarly, lastFailureReason);
        return imageUrls;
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
