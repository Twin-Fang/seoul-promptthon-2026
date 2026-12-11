package kr.twinfang.seoulit.savedplace;

/**
 * 하트 누름·해제 요청
 * clientToken: 브라우저가 만든 무작위 값, isSaved: 누름 true 해제 false
 * category 는 누를 때 필수, shareId·uiLanguage 는 선택
 */
public record SavedPlaceRequest(
        String clientToken,
        String placeName,
        String category,
        String shareId,
        String uiLanguage,
        Boolean isSaved) {
}
