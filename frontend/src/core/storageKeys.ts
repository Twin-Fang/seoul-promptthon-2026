/**
 * 브라우저 저장소 키 단일 지점 (첫 그리기 전 스크립트 prepaintScript.ts 도 이 값을 씀)
 */

// localStorage: 사용자가 고른 화면 모드 (light, dark)
export const THEME_STORAGE_KEY = "seoulit.theme";
// localStorage: 사용자가 고른 화면 언어 (en, ko)
export const UI_LANGUAGE_STORAGE_KEY = "seoulit.uiLanguage";
// sessionStorage: 마지막으로 성공한 분석 (새로고침 뒤 복원)
export const LAST_ANALYSIS_STORAGE_KEY = "seoulit.lastAnalysis";
// localStorage: 사용자가 입력한 내 정보 (국적, 연령대, 성별, 관심사, 여행 조건)
export const TRAVELER_PROFILE_STORAGE_KEY = "seoulit.travelerProfile";
// localStorage: 내 정보 창에 답했는지 (저장하기·건너뛰기, 1)
export const PROFILE_DIALOG_ANSWERED_STORAGE_KEY = "seoulit.travelerProfile.isAnswered";
// localStorage: 서버로 마지막에 보낸 내 정보 (같은 값 중복 전송 방지)
export const SENT_PROFILE_STORAGE_KEY = "seoulit.travelerProfile.lastSent";
// localStorage: 하트로 저장한 장소 이름 목록 (JSON 배열)
export const SAVED_PLACES_STORAGE_KEY = "seoulit.savedPlaces";
// localStorage: 저장한 장소의 카드 표시 값 (이름별 분류, 사진, 출처), 이름 목록과 별도라 예전 저장분과 호환
export const SAVED_PLACE_DETAILS_STORAGE_KEY = "seoulit.savedPlaces.details";
// localStorage: 그중 서버에 저장된 장소 이름 목록 (다르면 다시 전송)
export const SYNCED_SAVED_PLACES_STORAGE_KEY = "seoulit.savedPlaces.synced";
// localStorage: 하트의 익명 구분용 무작위 값 (서버에는 해시만 저장)
export const SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY = "seoulit.savedPlaces.clientToken";
// localStorage: 관리자 표별 한 쪽 건수 (키 뒤에 표 이름, 값 10·20·50)
export const TABLE_PAGE_SIZE_STORAGE_KEY_PREFIX = "seoulit.tablePageSize.";
