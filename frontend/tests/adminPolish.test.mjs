import assert from "node:assert/strict";
import { test } from "node:test";
import { toCountUpProgress, toEasedCountUpProgress } from "../src/core/countUpProgress.ts";
import { toLanguageColor } from "../src/core/languageColors.ts";
import { toYouTubeVideoId } from "../src/core/youtubeVideoId.ts";
import { FALLBACK_VIDEO_HEADING, toEvidenceVideoHeading } from "../src/features/operator/todo/evidenceVideoHeading.ts";
import { filterTodoItems } from "../src/features/operator/todo/todoFilter.ts";
import { hasNoViewCountData, toTodoViewCountText } from "../src/features/operator/todo/todoFormatters.ts";
import {
  formatPromptTimestamp,
  PROMPT_VALUE_MAXIMUM_LENGTH,
  splitPromptDescription,
  toHistoryValueText,
  toPromptDraftStatus,
} from "../src/features/dashboard/promptSettingRules.ts";

// 관리자 화면 정리: 숫자 올라가기 진행도, 영상 id 추출, 근거 영상 제목, 조회수 -, 지역·언어 표시

test("count-up progress is clamped to 0..1 even when the frame time precedes the start", () => {
  assert.equal(toCountUpProgress(900, 1000, 500), 0);
  assert.equal(toCountUpProgress(1250, 1000, 500), 0.5);
  assert.equal(toCountUpProgress(5000, 1000, 500), 1);
  assert.equal(toCountUpProgress(0, 1000, 0), 1);
});

test("eased count-up progress never leaves 0..1 for clamped input", () => {
  assert.equal(toEasedCountUpProgress(toCountUpProgress(900, 1000, 500)), 0);
  assert.equal(toEasedCountUpProgress(1), 1);
  assert.ok(toEasedCountUpProgress(0.5) > 0.5);
});

test("YouTube video id is taken only from safe YouTube addresses", () => {
  const videoId = "dQw4w9WgXcQ";
  assert.equal(toYouTubeVideoId(`https://www.youtube.com/watch?v=${videoId}&t=3`), videoId);
  assert.equal(toYouTubeVideoId(`https://youtube.com/shorts/${videoId}?feature=share`), videoId);
  assert.equal(toYouTubeVideoId(`https://youtu.be/${videoId}`), videoId);
  assert.equal(toYouTubeVideoId(`https://m.youtube.com/embed/${videoId}`), videoId);
  assert.equal(toYouTubeVideoId(null), null);
  assert.equal(toYouTubeVideoId("not a url"), null);
  assert.equal(toYouTubeVideoId(`https://evil.example.com/watch?v=${videoId}`), null);
  assert.equal(toYouTubeVideoId(`javascript:alert(1)//youtu.be/${videoId}`), null);
  assert.equal(toYouTubeVideoId("https://www.youtube.com/watch?v=../../x"), null);
  assert.equal(toYouTubeVideoId("https://www.youtube.com/@channel"), null);
});

test("evidence video heading falls back from title to evidence to channel to a fixed name", () => {
  assert.deepEqual(toEvidenceVideoHeading({ title: "T", evidence: "E", channelTitle: "C" }), {
    headingText: "T",
    isEvidenceShownAsHeading: false,
    isChannelShownAsHeading: false,
  });
  const fromEvidence = toEvidenceVideoHeading({ title: null, evidence: "E", channelTitle: "C" });
  assert.equal(fromEvidence.headingText, "E");
  assert.equal(fromEvidence.isEvidenceShownAsHeading, true);
  const fromChannel = toEvidenceVideoHeading({ title: " ", evidence: null, channelTitle: "C" });
  assert.equal(fromChannel.headingText, "C");
  assert.equal(fromChannel.isChannelShownAsHeading, true);
  assert.equal(toEvidenceVideoHeading({ title: null, evidence: null, channelTitle: null }).headingText, FALLBACK_VIDEO_HEADING);
});

test("view count shows a dash only when no video view count was received", () => {
  const video = (viewCount) => ({ viewCount });
  assert.equal(hasNoViewCountData({ viewCount: 0, videos: [video(null), video(null)] }), true);
  assert.equal(toTodoViewCountText({ viewCount: 0, videos: [video(null)] }), "-");
  assert.equal(toTodoViewCountText({ viewCount: 0, videos: [video(0)] }), "0");
  assert.equal(toTodoViewCountText({ viewCount: 12000, videos: [video(12000), video(null)] }), "1.2만");
});

test("todo search and area filter use the Korean area name the server sends", () => {
  const item = { displayName: "A", names: [], areaHint: "성수동", category: null, videoCountByLanguage: {} };
  const filter = { searchText: "성수", area: null, category: null, language: null, sortKey: "videoCount" };
  assert.equal(filterTodoItems([item], filter).length, 1);
  assert.equal(filterTodoItems([item], { ...filter, searchText: "", area: "성수동" }).length, 1);
});

test("language colors are shared by code with region suffixes folded", () => {
  assert.equal(toLanguageColor("zh-CN"), toLanguageColor("zh"));
  assert.notEqual(toLanguageColor("en").backgroundClassName, toLanguageColor("ja").backgroundClassName);
  assert.equal(toLanguageColor("xx").backgroundClassName, toLanguageColor("other").backgroundClassName);
});

// AI 판정 프롬프트 구역 (#202): 설명 나누기, 편집 상태, 서울 시각, 이력 값

test("prompt description splits into a title and what the code attaches", () => {
  assert.deepEqual(
    splitPromptDescription("지역 판정 프롬프트. 지역 목록은 코드가 지시문 뒤에 붙이고 장소 자료는 따로 보낸다"),
    { title: "지역 판정 프롬프트", note: "지역 목록은 코드가 지시문 뒤에 붙이고 장소 자료는 따로 보낸다" },
  );
  assert.deepEqual(splitPromptDescription("  새 설정  "), { title: "새 설정", note: null });
  assert.deepEqual(splitPromptDescription("제목. "), { title: "제목.", note: null });
});

test("prompt draft: blank means reset to default, unchanged or over-limit drafts cannot be saved", () => {
  const defaultSetting = { value: "기본", isOverridden: false };
  const overriddenSetting = { value: "바꾼 값", isOverridden: true };
  assert.equal(toPromptDraftStatus(defaultSetting, "기본").hasChanged, false);
  assert.equal(toPromptDraftStatus(defaultSetting, "새 값").hasChanged, true);
  // 기본값 상태에서 비우면 바뀔 것이 없음, 바꾼 값을 비우면 기본값 복귀
  assert.deepEqual(toPromptDraftStatus(defaultSetting, "   \n"), {
    characterCount: 4,
    isOverLimit: false,
    hasChanged: false,
    willResetToDefault: true,
  });
  assert.equal(toPromptDraftStatus(overriddenSetting, "").hasChanged, true);
  assert.equal(toPromptDraftStatus(overriddenSetting, "").willResetToDefault, true);
  // 앞뒤 공백도 값의 일부 (데이터 서버가 그대로 저장)
  assert.equal(toPromptDraftStatus(overriddenSetting, "바꾼 값\n").hasChanged, true);
  const longDraft = "가".repeat(PROMPT_VALUE_MAXIMUM_LENGTH + 1);
  assert.equal(toPromptDraftStatus(defaultSetting, longDraft).isOverLimit, true);
  assert.equal(toPromptDraftStatus(defaultSetting, longDraft.slice(1)).isOverLimit, false);
});

test("prompt timestamps are shown in Seoul time and history null values read as the default", () => {
  assert.equal(formatPromptTimestamp("2026-12-20T15:12:00.000Z"), "2026-12-21 00:12");
  assert.equal(formatPromptTimestamp(null), "-");
  assert.equal(formatPromptTimestamp("not a time"), "-");
  assert.equal(toHistoryValueText(null), "기본값");
  assert.equal(toHistoryValueText("값"), "값");
});
