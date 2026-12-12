package kr.twinfang.seoulit.placeshorts;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalInt;
import java.util.Set;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.ContentLanguageCodes;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.video.Video;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 장소별 다른 쇼츠 조회: 장소 키 검증 > 후보 언급 조회 > 영상별 첫 등장 초 확인 > 최대 6건
 * 등장 초를 알 수 없는 영상, 같은 영상의 중복 분석은 제외
 */
@Service
@RequiredArgsConstructor
public class PlaceShortsService {

    // 응답 최대 건수
    static final int MAXIMUM_SHORT_COUNT = 6;
    // 후보 언급 조회 상한 (영상 중복·시점 없음으로 줄어드는 몫 포함)
    static final int CANDIDATE_FETCH_LIMIT = 30;
    // 한 번에 묻는 장소 키 최대 수 (좋아요 목록 1화면)
    static final int MAXIMUM_COUNT_PLACE_KEY_COUNT = 50;
    private static final int MAXIMUM_PLACE_KEY_LENGTH = 120;
    private static final String YOUTUBE_WATCH_URL_PREFIX = "https://www.youtube.com/watch?v=";

    private final PlaceMentionRepository placeMentionRepository;
    private final AppearanceSecondsReader appearanceSecondsReader;

    /**
     * excludedExternalVideoId: 지금 보고 있는 영상 (없으면 제외 없음)
     */
    @Transactional(readOnly = true)
    public List<PlaceShort> findPlaceShorts(String placeKey, String excludedExternalVideoId) {
        if (placeKey == null || placeKey.isBlank() || placeKey.length() > MAXIMUM_PLACE_KEY_LENGTH) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT);
        }
        String excludedVideoId = excludedExternalVideoId == null ? "" : excludedExternalVideoId.trim();
        List<PlaceMention> candidates = placeMentionRepository.findShortsCandidatesByPlaceKey(
                placeKey, excludedVideoId, PageRequest.of(0, CANDIDATE_FETCH_LIMIT));

        List<PlaceShort> placeShorts = new ArrayList<>();
        Set<Long> seenVideoIds = new HashSet<>();
        for (PlaceMention candidate : candidates) {
            if (placeShorts.size() >= MAXIMUM_SHORT_COUNT) {
                break;
            }
            Video video = candidate.getAnalysis().getVideo();
            if (seenVideoIds.contains(video.getId())) {
                continue;
            }
            OptionalInt appearanceSeconds = appearanceSecondsReader.readFirstAppearanceSeconds(
                    candidate.getAnalysis().getResponseJson(), candidate.getId());
            if (appearanceSeconds.isEmpty()) {
                continue;
            }
            seenVideoIds.add(video.getId());
            placeShorts.add(toPlaceShort(video, appearanceSeconds.getAsInt()));
        }
        return placeShorts;
    }

    /**
     * 장소 키 여러 개의 쇼츠 수 한 번에 조회: 키 검증 > 한 번의 집계 > 없는 키는 0
     */
    @Transactional(readOnly = true)
    public Map<String, Integer> countPlaceShorts(List<String> placeKeys) {
        if (placeKeys == null || placeKeys.isEmpty() || placeKeys.size() > MAXIMUM_COUNT_PLACE_KEY_COUNT
                || placeKeys.stream().anyMatch(placeKey -> placeKey == null || placeKey.isBlank()
                        || placeKey.length() > MAXIMUM_PLACE_KEY_LENGTH)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT);
        }
        Map<String, Integer> shortCountByPlaceKey = new LinkedHashMap<>();
        placeKeys.forEach(placeKey -> shortCountByPlaceKey.put(placeKey, 0));
        for (Object[] row : placeMentionRepository.countShortsByPlaceKeys(shortCountByPlaceKey.keySet())) {
            shortCountByPlaceKey.put((String) row[0], ((Number) row[1]).intValue());
        }
        return shortCountByPlaceKey;
    }

    private PlaceShort toPlaceShort(Video video, int appearanceSeconds) {
        String videoId = video.getExternalVideoId();
        return new PlaceShort(
                videoId, YOUTUBE_WATCH_URL_PREFIX + videoId + "&t=" + appearanceSeconds + "s",
                ContentLanguageCodes.toGroupingCode(video.getContentLanguage()), video.getTitle(), video.getChannelTitle(), video.getViewCount(),
                appearanceSeconds);
    }
}
