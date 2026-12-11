import {
  LAST_ANALYSIS_STORAGE_KEY,
  THEME_STORAGE_KEY,
  UI_LANGUAGE_STORAGE_KEY,
} from "./storageKeys.ts";
import { DEFAULT_UI_LANGUAGE, UI_LANGUAGES } from "./uiLanguages.ts";

// html 속성: 첫 그리기 보류 표시 (값 pending, base.css 가 이 동안 화면 본문을 숨김)
export const PREPAINT_ATTRIBUTE_NAME = "data-prepaint";
export const PREPAINT_PENDING_VALUE = "pending";

/**
 * 첫 그리기 전 실행 스크립트 원문 (문서 head 에 인라인): 저장된 화면 모드 적용 > 여행자·공유 화면이면 보류 표시
 * 보류 조건: 화면 언어(저장값 또는 브라우저 언어)가 기본(en)이 아님(여행자·공유 화면), 주소에 공유 입력 있음(첫 화면), 이 탭에 보관한 결과 있음(결과 주소)
 */
export const prepaintScript = `(function(){try{var root=document.documentElement;var theme=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(theme==="light"||theme==="dark"){root.setAttribute("data-theme",theme);}var path=location.pathname;var isTraveler=path==="/";if(isTraveler||path.indexOf("/r/")===0){var codes=${JSON.stringify(UI_LANGUAGES)};var language=localStorage.getItem(${JSON.stringify(UI_LANGUAGE_STORAGE_KEY)});if(codes.indexOf(language)<0){language=${JSON.stringify(DEFAULT_UI_LANGUAGE)};var tags=navigator.languages||[navigator.language];for(var index=0;index<tags.length;index++){var tag=String(tags[index]).toLowerCase().replace("_","-");var found=tag.indexOf("zh")===0?(/^zh-(tw|hk|mo|hant)/.test(tag)?"zh-TW":"zh-CN"):codes.filter(function(code){return code.toLowerCase()===tag.split("-")[0];})[0];if(found){language=found;break;}}}var isNotDefault=language!==${JSON.stringify(DEFAULT_UI_LANGUAGE)};var hasResult=isTraveler?location.search.length>1:sessionStorage.getItem(${JSON.stringify(LAST_ANALYSIS_STORAGE_KEY)})!==null;if(isNotDefault||hasResult){root.setAttribute(${JSON.stringify(PREPAINT_ATTRIBUTE_NAME)},${JSON.stringify(PREPAINT_PENDING_VALUE)});}}}catch(error){}})();`;

/** 보류 해제: 브라우저에서 올바른 화면을 그린 직후 호출 */
export function releasePrepaintHold(): void {
  document.documentElement.removeAttribute(PREPAINT_ATTRIBUTE_NAME);
}
