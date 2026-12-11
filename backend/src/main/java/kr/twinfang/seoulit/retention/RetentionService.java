package kr.twinfang.seoulit.retention;

import java.time.Instant;
import java.util.List;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.calllog.CallLogRepository;
import kr.twinfang.seoulit.config.SeoulitOperationsProperties;
import kr.twinfang.seoulit.profile.AnonymousProfileRepository;
import kr.twinfang.seoulit.savedplace.SavedPlaceRepository;
import kr.twinfang.seoulit.sceneimage.SceneImageStorage;
import kr.twinfang.seoulit.retention.RetentionCutoffCalculator.RetentionCutoff;
import kr.twinfang.seoulit.video.VideoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 보존 기간 정리(매일 1회): 기한 지난 분석과 그 장소 언급·호출 기록·장면 캡처 삭제 > 분석이 남지 않은 오래된 영상 삭제 > 익명 프로필·하트 삭제(분석과 같은 기한)
 * seoulit.retention.is-enabled가 꺼져 있으면 아무것도 하지 않음. 공식 장소 캐시·색인은 대상 아님
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RetentionService {

    // 한 번에 지우는 분석 수 (IN 절 크기 제한)
    private static final int DELETE_BATCH_SIZE = 500;

    private final SeoulitOperationsProperties operationsProperties;
    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final CallLogRepository callLogRepository;
    private final VideoRepository videoRepository;
    private final AnonymousProfileRepository anonymousProfileRepository;
    private final SceneImageStorage sceneImageStorage;
    private final SavedPlaceRepository savedPlaceRepository;

    // 매일 04:30 (서울 시각)
    @Scheduled(cron = "${seoulit.retention.cron:0 30 4 * * *}", zone = "Asia/Seoul")
    @Transactional
    public void deleteExpiredRecords() {
        SeoulitOperationsProperties.Retention retentionProperties = operationsProperties.retention();
        if (!retentionProperties.isEnabled()) {
            return;
        }
        RetentionCutoff retentionCutoff = RetentionCutoffCalculator.calculate(
                Instant.now(),
                retentionProperties.analysisRetentionDays(),
                retentionProperties.orphanVideoRetentionMonths());
        int deletedAnalysisCount = deleteExpiredAnalyses(retentionCutoff.analysisCutoff());
        int deletedVideoCount = videoRepository.deleteOrphanVideosCreatedBefore(retentionCutoff.orphanVideoCutoff());
        int deletedProfileCount =
                anonymousProfileRepository.deleteCreatedBefore(retentionCutoff.analysisCutoff());
        int deletedSavedPlaceCount = savedPlaceRepository.deleteCreatedBefore(retentionCutoff.analysisCutoff());
        log.info("[retention] finished : analyses={} videos={} profiles={} saved_places={} analysis_cutoff={} video_cutoff={}",
                deletedAnalysisCount, deletedVideoCount, deletedProfileCount, deletedSavedPlaceCount,
                retentionCutoff.analysisCutoff(),
                retentionCutoff.orphanVideoCutoff());
    }

    // 자식 먼저: 호출 기록 > 장소 언급 > 분석
    private int deleteExpiredAnalyses(Instant analysisCutoff) {
        List<Long> expiredAnalysisIds = analysisRepository.findIdsCreatedBefore(analysisCutoff);
        for (int batchStart = 0; batchStart < expiredAnalysisIds.size(); batchStart += DELETE_BATCH_SIZE) {
            List<Long> batchIds = expiredAnalysisIds.subList(
                    batchStart, Math.min(batchStart + DELETE_BATCH_SIZE, expiredAnalysisIds.size()));
            analysisRepository.findShareIdsByIds(batchIds).stream()
                    .filter(shareId -> shareId != null)
                    .forEach(sceneImageStorage::deleteAll);
            callLogRepository.deleteByAnalysisIds(batchIds);
            placeMentionRepository.deleteByAnalysisIds(batchIds);
            analysisRepository.deleteAllByIdInBatch(batchIds);
        }
        return expiredAnalysisIds.size();
    }
}
