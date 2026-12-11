import assert from "node:assert/strict";
import { test } from "node:test";
import { toKoreanAreaName } from "../src/core/areaNames.ts";
import { toCountUpProgress, toEasedCountUpProgress } from "../src/core/countUpProgress.ts";
import { toLanguageColor } from "../src/core/languageColors.ts";
import { toYouTubeVideoId } from "../src/core/youtubeVideoId.ts";
import { toPlaceViewCountText } from "../src/features/operator/analysis/analysisData.ts";
import { FALLBACK_VIDEO_HEADING, toEvidenceVideoHeading } from "../src/features/operator/todo/evidenceVideoHeading.ts";
import { filterTodoItems } from "../src/features/operator/todo/todoFilter.ts";
import { hasNoViewCountData, toTodoViewCountText } from "../src/features/operator/todo/todoFormatters.ts";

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
  const place = (evidenceVideos) => ({ evidenceVideos });
  assert.equal(toPlaceViewCountText(place([{ viewCount: null, isMarkedMismatch: false }])), "-");
  assert.equal(toPlaceViewCountText(place([{ viewCount: 0, isMarkedMismatch: false }])), "0");
});

test("area names are Korean for display and unknown names stay as they are", () => {
  assert.equal(toKoreanAreaName("Myeongdong"), "명동");
  assert.equal(toKoreanAreaName("Seongsu-dong"), "성수동");
  assert.equal(toKoreanAreaName("YEONGDEUNGPO"), "영등포");
  assert.equal(toKoreanAreaName("Unknownville"), "Unknownville");
  assert.equal(toKoreanAreaName("망원동"), "망원동");
});

test("todo search finds an English area hint by its Korean display name", () => {
  const item = { displayName: "A", names: [], areaHint: "Seongsu", category: null, videoCountByLanguage: {} };
  const filter = { searchText: "성수", area: null, category: null, language: null, sortKey: "videoCount" };
  assert.equal(filterTodoItems([item], filter).length, 1);
  assert.equal(filterTodoItems([item], { ...filter, searchText: "", area: "Seongsu" }).length, 1);
});

test("language colors are shared by code with region suffixes folded", () => {
  assert.equal(toLanguageColor("zh-CN"), toLanguageColor("zh"));
  assert.notEqual(toLanguageColor("en").backgroundClassName, toLanguageColor("ja").backgroundClassName);
  assert.equal(toLanguageColor("xx").backgroundClassName, toLanguageColor("other").backgroundClassName);
});
