package kr.twinfang.seoulit.config;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 병렬 실행기 5개: 장소별 외부 호출(S3·S5·S6), 수집 영상 동시 처리, 단계 시간 한도 감시, SSE 분석, 평가 실행
 * 풀을 분리 > 한 작업이 다른 풀의 작업을 기다려도 교착 없음
 */
@Configuration
public class ExecutorConfig {

    public static final String PLACE_CALL_EXECUTOR = "placeCallExecutor";
    public static final String VIDEO_COLLECTION_EXECUTOR = "videoCollectionExecutor";
    public static final String STEP_DEADLINE_EXECUTOR = "stepDeadlineExecutor";
    public static final String ANALYSIS_STREAM_EXECUTOR = "analysisStreamExecutor";
    public static final String EVALUATION_EXECUTOR = "evaluationExecutor";

    // 장소별 외부 호출 동시 실행 수
    private static final int PLACE_CALL_THREAD_COUNT = 12;
    // 대기열 한도 (넘으면 호출한 스레드가 직접 실행)
    private static final int PLACE_CALL_QUEUE_CAPACITY = 200;
    // 수집 영상 동시 처리 수 (DEV-SPEC 6.3)
    private static final int VIDEO_COLLECTION_THREAD_COUNT = 3;
    // 평가: 실행 관리 1 + 캡션 동시 처리 4
    private static final int EVALUATION_THREAD_COUNT = 5;
    private static final long IDLE_THREAD_KEEP_ALIVE_SECONDS = 60;

    @Bean(name = PLACE_CALL_EXECUTOR, destroyMethod = "shutdown")
    public ExecutorService placeCallExecutor() {
        ThreadPoolExecutor executor = new ThreadPoolExecutor(
                PLACE_CALL_THREAD_COUNT,
                PLACE_CALL_THREAD_COUNT,
                IDLE_THREAD_KEEP_ALIVE_SECONDS,
                TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(PLACE_CALL_QUEUE_CAPACITY),
                new ThreadPoolExecutor.CallerRunsPolicy());
        executor.allowCoreThreadTimeOut(true);
        return executor;
    }

    // 단계 시간 한도 감시용·SSE 분석용 (요청 수만큼 늘고 쉬면 줄어듦)
    @Bean(name = STEP_DEADLINE_EXECUTOR, destroyMethod = "shutdown")
    public ExecutorService stepDeadlineExecutor() {
        return Executors.newCachedThreadPool();
    }

    @Bean(name = ANALYSIS_STREAM_EXECUTOR, destroyMethod = "shutdown")
    public ExecutorService analysisStreamExecutor() {
        return Executors.newCachedThreadPool();
    }

    @Bean(name = VIDEO_COLLECTION_EXECUTOR, destroyMethod = "shutdown")
    public ExecutorService videoCollectionExecutor() {
        return Executors.newFixedThreadPool(VIDEO_COLLECTION_THREAD_COUNT);
    }

    @Bean(name = EVALUATION_EXECUTOR, destroyMethod = "shutdown")
    public ExecutorService evaluationExecutor() {
        return Executors.newFixedThreadPool(EVALUATION_THREAD_COUNT);
    }
}
