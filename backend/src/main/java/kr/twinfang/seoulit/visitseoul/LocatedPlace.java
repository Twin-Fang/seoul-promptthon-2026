package kr.twinfang.seoulit.visitseoul;

/**
 * 관광 데이터에는 없지만 위치가 확인된 가게 1곳
 * source 2개: publicData(음식점·카페 인허가), mapData(카카오 지도, 약관상 저장 금지)
 */
public record LocatedPlace(
        String source,
        String name,
        String businessType,
        String address,
        Double latitude,
        Double longitude,
        String phone,
        String mapUrl,
        // 영업 신고일 (publicData만)
        String licensedOn) {
}
