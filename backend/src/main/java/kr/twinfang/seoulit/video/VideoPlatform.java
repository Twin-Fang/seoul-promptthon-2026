package kr.twinfang.seoulit.video;

/**
 * 영상 출처 플랫폼: YOUTUBE 링크, INSTAGRAM_CAPTION 붙여 넣은 캡션
 */
public enum VideoPlatform {
    YOUTUBE,
    INSTAGRAM_CAPTION;

    // 관리자 집계 공통 조건 (JPQL, video 별칭 필요): 링크가 있는 실제 영상만, 붙여 넣은 글 입력 제외
    public static final String LINKED_VIDEO_CONDITION =
            "video.platform = kr.twinfang.seoulit.video.VideoPlatform.YOUTUBE";

    /**
     * 링크가 있는 실제 영상 여부 (붙여 넣은 글 입력이면 false)
     */
    public boolean isLinkedVideo() {
        return this == YOUTUBE;
    }
}
