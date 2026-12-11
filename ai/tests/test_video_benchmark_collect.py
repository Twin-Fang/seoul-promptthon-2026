from tools.video_benchmark.collect import collect_candidates, view_count_band


def result(video_id, channel="ch", duration=30, views=500, title="서울 쇼츠"):
    return {"id": video_id, "title": title, "channel": channel, "duration": duration, "view_count": views}


def fake_search(results_by_query):
    return lambda query, limit: results_by_query.get(query, [])[:limit]


def collect(results_by_query, queries=None, per_language=5, existing=frozenset()):
    return collect_candidates(
        fake_search(results_by_query), queries or {"ko": ["q1"]}, per_language, set(existing), "2026-12-12")


def test_videos_longer_than_60_seconds_are_dropped():
    candidates = collect({"q1": [result("a", duration=61), result("b", duration=60)]})

    assert [c["videoId"] for c in candidates] == ["b"]


def test_duration_none_is_dropped():
    assert collect({"q1": [result("a", duration=None)]}) == []


def test_same_channel_is_capped_at_two_per_language_ignoring_case_and_spaces():
    candidates = collect({"q1": [result("a", "ABC "), result("b", "abc"), result("c", " Abc"), result("d", "xyz")]})

    assert [c["videoId"] for c in candidates] == ["a", "b", "d"]


def test_same_channel_cap_is_per_language():
    candidates = collect({"q1": [result("a", "abc"), result("b", "abc")], "q2": [result("c", "abc"), result("d", "abc")]},
                         queries={"ko": ["q1"], "en": ["q2"]})

    assert [c["videoId"] for c in candidates] == ["a", "b", "c", "d"]


def test_existing_ids_are_skipped():
    assert [c["videoId"] for c in collect({"q1": [result("a"), result("b")]}, existing={"a"})] == ["b"]


def test_stops_at_per_language_limit():
    candidates = collect({"q1": [result(f"v{i}", f"c{i}") for i in range(10)]}, per_language=3)

    assert len(candidates) == 3


def test_duplicate_video_across_queries_is_kept_once():
    candidates = collect({"q1": [result("a")], "q2": [result("a")]}, queries={"ko": ["q1", "q2"]})

    assert [c["videoId"] for c in candidates] == ["a"]


def test_each_candidate_records_query_language_and_status():
    candidate = collect({"q1": [result("a", views=15000)]})[0]

    assert candidate["searchQuery"] == "q1"
    assert candidate["language"] == "ko"
    assert candidate["url"] == "https://www.youtube.com/shorts/a"
    assert candidate["viewCountBand"] == "10k-100k"
    assert candidate["collectedAt"] == "2026-12-12"
    assert candidate["status"] == "available"


def test_view_count_band_boundaries():
    assert [view_count_band(n) for n in (None, 0, 999, 1000, 9999, 10000, 99999, 100000, 999999, 1000000)] == [
        "unknown", "<1k", "<1k", "1k-10k", "1k-10k", "10k-100k", "10k-100k", "100k-1m", "100k-1m", ">=1m"]
