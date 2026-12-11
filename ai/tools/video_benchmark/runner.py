"""실서버 실측 실행기: python -m tools.video_benchmark.runner <정답지.json> <결과 폴더> --base-url URL [--max-calls N]

정답지의 영상마다 POST /api/timeline 을 부르고 원본 응답을 <결과 폴더>/raw/<영상 ID>.json 에 저장한다.
이미 저장된 영상은 다시 부르지 않고(--refresh 로만 재호출), 한 번 실행에 부르는 횟수는 --max-calls 로 막는다.
채점 결과는 <결과 폴더>/scores.json 과 summary.md 에 쓴다. 실서버의 Claude 호출은 서비스 설정을 따른다.
"""
import argparse
import json
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Callable

from tools.video_benchmark.validation import assert_valid_for_scoring
from tools.video_benchmark.scoring import STAGES, VideoScore, score_video, summarize

REQUEST_TIMEOUT_SECONDS = 240
RETRYABLE_HTTP_STATUSES = (429, 502, 503, 504)
DEFAULT_ATTEMPTS = 3
DEFAULT_RETRY_WAIT_SECONDS = 30
DEFAULT_MAX_CALLS = 30
SUMMARY_GROUPS = ("language", "kind", "confidence")


def call_timeline(base_url: str, video_url: str, ui_language: str) -> dict[str, Any]:
    """POST /api/timeline: 응답 본문과 호출 시간(초). 실패는 error 에 사유를 담는다."""
    request = urllib.request.Request(
        f"{base_url.rstrip('/')}/api/timeline",
        data=json.dumps({"url": video_url, "uiLanguage": ui_language}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    started_at = time.monotonic()
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            body = json.load(response)
        return {"response": body, "wallSeconds": round(time.monotonic() - started_at, 1), "error": None}
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
        failure = {"response": None, "wallSeconds": round(time.monotonic() - started_at, 1), "error": str(error)}
        if isinstance(error, urllib.error.HTTPError):
            failure["httpStatus"] = error.code
        return failure


def call_with_retry(
        base_url: str, video_url: str, ui_language: str, call: Callable[..., dict[str, Any]] | None = None,
        sleep: Callable[[float], None] = time.sleep, attempts: int = DEFAULT_ATTEMPTS,
        wait_seconds: float = DEFAULT_RETRY_WAIT_SECONDS) -> dict[str, Any]:
    """분석 서버가 바쁠 때(429 > 백엔드 502 등)만 기다렸다 다시 부른다. 다른 오류는 그대로 돌려준다."""
    call = call or call_timeline
    for attempt in range(1, attempts + 1):
        result = call(base_url, video_url, ui_language)
        result["attempts"] = attempt
        if result["error"] is None or result.get("httpStatus") not in RETRYABLE_HTTP_STATUSES:
            return result
        if attempt < attempts:
            sleep(wait_seconds)
    return result


def select_scorable_videos(videos: list[dict[str, Any]], include_draft: bool) -> list[dict[str, Any]]:
    """채점 대상: confirmed 만 (점검용 include_draft 일 때만 draft 추가, rejected 는 항상 제외)"""
    allowed = ("confirmed", "draft") if include_draft else ("confirmed",)
    return [video for video in videos if video.get("labelStatus") in allowed]


def collect_raw_responses(
        videos: list[dict[str, Any]], raw_directory: Path, base_url: str, max_calls: int, refresh: bool
) -> int:
    raw_directory.mkdir(parents=True, exist_ok=True)
    calls = 0
    for video in videos:
        raw_path = raw_directory / f"{video['videoId']}.json"
        if raw_path.exists() and not refresh:
            continue
        if calls >= max_calls:
            print(f"호출 상한({max_calls})에 도달해 나머지는 건너뜀")
            break
        result = call_with_retry(base_url, video["url"], video.get("uiLanguage", "en"))
        raw_path.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
        calls += 1
        print(f"{video['videoId']}: {result['error'] or 'ok'} ({result['wallSeconds']}s)")
    return calls


def score_all(videos: list[dict[str, Any]], raw_directory: Path) -> list[VideoScore]:
    """저장된 응답이 있는 영상만 채점. 호출이 실패한 영상은 장소 0개로 채점한다(놓침으로 셈)."""
    scored = []
    for video in videos:
        raw_path = raw_directory / f"{video['videoId']}.json"
        if not raw_path.exists():
            continue
        result = json.loads(raw_path.read_text(encoding="utf-8"))
        places = (result["response"] or {}).get("places", [])
        scored.append(score_video(video, places))
    return scored


def render_summary(scored: list[VideoScore], raw_directory: Path) -> str:
    lines = [f"# 벤치마크 결과 ({len(scored)}개 영상)", ""]
    for group_by in SUMMARY_GROUPS:
        lines += [f"## {group_by}별", "", "| 그룹 | 단계 | 정탐 | 오탐 | 놓침 | 정밀도 | 재현율 |",
                  "|---|---|---|---|---|---|---|"]
        for group, stages in sorted(summarize(scored, group_by).items()):
            for stage in STAGES:
                s = stages[stage]
                lines.append(f"| {group} | {stage} | {s['tp']} | {s['fp']} | {s['fn']} | {s['precision']} | {s['recall']} |")
        lines.append("")
    lines += ["## 호출 시간 (초, 클라이언트 기준)", "", _timing_line(raw_directory), ""]
    lines += ["## 단계별 시간 (ms, 서버 기록)", ""] + _step_timing_table(raw_directory)
    return "\n".join(lines) + "\n"


def _timing_line(raw_directory: Path) -> str:
    seconds = sorted(
        json.loads(path.read_text(encoding="utf-8"))["wallSeconds"] for path in raw_directory.glob("*.json"))
    if not seconds:
        return "기록 없음"
    return f"p50 {_percentile(seconds, 0.5)} / p90 {_percentile(seconds, 0.9)} / 최대 {seconds[-1]} (n={len(seconds)})"


def _percentile(sorted_values: list[float], fraction: float) -> float:
    return sorted_values[min(len(sorted_values) - 1, int(len(sorted_values) * fraction))]


def _step_timing_table(raw_directory: Path) -> list[str]:
    """응답의 pipelineSteps(S1~S6)를 단계별로 모아 p50, p90, 최대를 낸다. 예전 응답·실패 응답은 건너뛴다."""
    durations_by_step: dict[str, list[float]] = {}
    labels: dict[str, str] = {}
    for path in raw_directory.glob("*.json"):
        steps = ((json.loads(path.read_text(encoding="utf-8"))["response"] or {}).get("pipelineSteps")) or []
        for step in steps:
            durations_by_step.setdefault(step["step"], []).append(step["durationMilliseconds"])
            labels[step["step"]] = step["label"]
    if not durations_by_step:
        return ["단계별 시간 기록 없음 (서버가 pipelineSteps를 주지 않는 응답)"]
    rows = ["| 단계 | 이름 | p50 | p90 | 최대 | 영상 수 |", "|---|---|---|---|---|---|"]
    for step in sorted(durations_by_step):
        values = sorted(durations_by_step[step])
        rows.append(f"| {step} | {labels[step]} | {_percentile(values, 0.5)} | {_percentile(values, 0.9)} "
                    f"| {values[-1]} | {len(values)} |")
    return rows


def _to_json(video_score: VideoScore) -> dict[str, Any]:
    return {
        "videoId": video_score.video_id, "language": video_score.language, "kind": video_score.kind,
        "places": [{
            "expected": place.expected_name, "found": place.found_name, "confidence": place.confidence,
            "extraction": place.extraction.value, "match": place.match.value, "timeline": place.timeline.value,
            "reason": place.reason,
        } for place in video_score.places],
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("answer_key", type=Path)
    parser.add_argument("output_directory", type=Path)
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--max-calls", type=int, default=DEFAULT_MAX_CALLS)
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--include-draft", action="store_true", help="점검용: draft 영상도 호출·채점")
    arguments = parser.parse_args()

    all_videos = json.loads(arguments.answer_key.read_text(encoding="utf-8"))["videos"]
    videos = select_scorable_videos(all_videos, arguments.include_draft)
    try:
        assert_valid_for_scoring(videos)
    except ValueError as error:
        raise SystemExit(str(error)) from error
    raw_directory = arguments.output_directory / "raw"
    collect_raw_responses(videos, raw_directory, arguments.base_url, arguments.max_calls, arguments.refresh)
    scored = score_all(videos, raw_directory)
    (arguments.output_directory / "scores.json").write_text(
        json.dumps([_to_json(video_score) for video_score in scored], ensure_ascii=False, indent=1), encoding="utf-8")
    (arguments.output_directory / "summary.md").write_text(render_summary(scored, raw_directory), encoding="utf-8")


if __name__ == "__main__":
    main()
