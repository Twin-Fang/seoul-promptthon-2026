import json

from tools.video_benchmark import runner


def test_existing_raw_response_is_not_called_again_and_call_cap_is_respected(tmp_path, monkeypatch):
    calls = []
    monkeypatch.setattr(runner, "call_timeline", lambda base, url, lang: calls.append(url) or
                        {"response": {"places": []}, "wallSeconds": 1.0, "error": None})
    videos = [{"videoId": f"v{i}", "url": f"https://youtu.be/v{i}"} for i in range(4)]
    (tmp_path / "v0.json").write_text(json.dumps({"response": None, "wallSeconds": 0, "error": "x"}))

    made = runner.collect_raw_responses(videos, tmp_path, "http://x", max_calls=2, refresh=False)

    assert made == 2
    assert calls == ["https://youtu.be/v1", "https://youtu.be/v2"]


def test_failed_call_is_scored_as_no_places(tmp_path):
    (tmp_path / "v1.json").write_text(json.dumps({"response": None, "wallSeconds": 3.0, "error": "timeout"}))
    videos = [{"videoId": "v1", "language": "ko", "kind": "x", "hasPlaces": True,
               "places": [{"name": "경복궁", "aliases": []}]}]

    scored = runner.score_all(videos, tmp_path)

    assert scored[0].places[0].extraction.value == "fn"


def test_summary_renders_timing(tmp_path):
    (tmp_path / "v1.json").write_text(json.dumps({"response": {"places": []}, "wallSeconds": 12.5, "error": None}))

    assert "p50 12.5" in runner.render_summary([], tmp_path)


def test_draft_and_rejected_videos_are_not_selected_for_scoring():
    videos = [{"videoId": "a", "labelStatus": "confirmed"}, {"videoId": "b", "labelStatus": "draft"},
              {"videoId": "c", "labelStatus": "rejected"}]

    assert [v["videoId"] for v in runner.select_scorable_videos(videos, include_draft=False)] == ["a"]


def test_include_draft_flag_adds_draft_videos_but_never_rejected():
    videos = [{"videoId": "a", "labelStatus": "confirmed"}, {"videoId": "b", "labelStatus": "draft"},
              {"videoId": "c", "labelStatus": "rejected"}]

    assert [v["videoId"] for v in runner.select_scorable_videos(videos, include_draft=True)] == ["a", "b"]


# --- 최종 검토 반영 ---
def test_runner_refuses_invalid_confirmed_videos_before_calling_the_server(tmp_path, monkeypatch):
    import pytest
    key = tmp_path / "key.json"
    key.write_text(json.dumps({"videos": [{"videoId": "v1", "url": "u", "language": "ko", "labelStatus": "confirmed",
                                          "hasPlaces": True, "places": []}]}), encoding="utf-8")
    monkeypatch.setattr(runner, "call_timeline", lambda *a: pytest.fail("서버를 부르면 안 됨"))
    monkeypatch.setattr("sys.argv", ["runner", str(key), str(tmp_path / "out"), "--base-url", "http://x"])

    with pytest.raises(SystemExit):
        runner.main()


def _raw_with_steps(durations_by_step, wall_seconds=10.0):
    steps = [{"step": step, "label": f"label {step}", "durationMilliseconds": ms, "callCount": 2, "resultCount": 1,
              "inputTokens": 100, "outputTokens": 10, "isSuccess": True}
             for step, ms in durations_by_step.items()]
    return {"response": {"places": [], "pipelineSteps": steps}, "wallSeconds": wall_seconds, "error": None}


def test_summary_has_per_step_percentiles_from_pipeline_steps(tmp_path):
    for index, (analyzer_ms, reading_ms) in enumerate([(1000, 4000), (2000, 6000), (9000, 8000)]):
        (tmp_path / f"v{index}.json").write_text(json.dumps(_raw_with_steps({"S1": analyzer_ms, "S2": reading_ms})))

    summary = runner.render_summary([], tmp_path)

    assert "## 단계별 시간 (ms, 서버 기록)" in summary
    assert "| S1 | label S1 | 2000 | 9000 | 9000 | 3 |" in summary
    assert "| S2 | label S2 | 6000 | 8000 | 8000 | 3 |" in summary


def test_summary_skips_raw_responses_without_pipeline_steps(tmp_path):
    (tmp_path / "old.json").write_text(json.dumps({"response": {"places": []}, "wallSeconds": 2.0, "error": None}))
    (tmp_path / "failed.json").write_text(json.dumps({"response": None, "wallSeconds": 1.0, "error": "timeout"}))
    (tmp_path / "new.json").write_text(json.dumps(_raw_with_steps({"S1": 500})))

    summary = runner.render_summary([], tmp_path)

    assert "| S1 | label S1 | 500 | 500 | 500 | 1 |" in summary


def test_summary_says_so_when_no_response_has_pipeline_steps(tmp_path):
    (tmp_path / "old.json").write_text(json.dumps({"response": {"places": []}, "wallSeconds": 2.0, "error": None}))

    assert "단계별 시간 기록 없음" in runner.render_summary([], tmp_path)


# --- 분석 서버가 바쁠 때(429 → 백엔드 502)는 나중에 다시 시도한다 ---
def _failure(status):
    return {"response": None, "wallSeconds": 1.0, "error": f"HTTP Error {status}", "httpStatus": status}


def _success():
    return {"response": {"places": []}, "wallSeconds": 2.0, "error": None}


def test_busy_server_responses_are_retried_after_waiting():
    answers = iter([_failure(502), _failure(429), _success()])
    waits = []

    result = runner.call_with_retry("http://x", "https://youtu.be/a", "en", call=lambda *args: next(answers),
                                    sleep=waits.append, attempts=3, wait_seconds=7)

    assert result["error"] is None and result["attempts"] == 3
    assert waits == [7, 7]


def test_non_retryable_errors_are_not_retried():
    calls = []

    def call(*args):
        calls.append(1)
        return _failure(400)

    result = runner.call_with_retry("http://x", "u", "en", call=call, sleep=lambda s: None, attempts=3, wait_seconds=1)

    assert result["error"] == "HTTP Error 400" and len(calls) == 1 and result["attempts"] == 1


def test_gives_up_after_the_attempt_limit_and_keeps_the_last_error():
    result = runner.call_with_retry("http://x", "u", "en", call=lambda *a: _failure(502), sleep=lambda s: None,
                                    attempts=2, wait_seconds=1)

    assert result["error"] == "HTTP Error 502" and result["attempts"] == 2
