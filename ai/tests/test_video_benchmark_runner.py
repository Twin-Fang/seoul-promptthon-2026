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
