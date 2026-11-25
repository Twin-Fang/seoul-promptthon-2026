package kr.twinfang.seoulit.analysis;

import java.util.List;
import kr.twinfang.seoulit.video.Video;

/**
 * 저장을 마친 분석 1건: 영상, 분석, 장소 언급(추출 순서)
 */
public record StoredAnalysis(Video video, Analysis analysis, List<PlaceMention> placeMentions) {
}
