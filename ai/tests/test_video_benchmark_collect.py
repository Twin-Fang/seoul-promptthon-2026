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
    candidates = collect({"q1": [result("a", "abc"), result("b", "abc")],
                          "q2": [result("c", "abc", title="Seoul shorts"), result("d", "abc", title="Seoul shorts")]},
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


# --- 최종 검토 반영 ---
def test_channel_cap_counts_candidates_from_earlier_runs():
    earlier = [{"videoId": "x", "language": "ko", "channel": "ABC"}, {"videoId": "y", "language": "ko", "channel": "abc"}]

    candidates = collect_candidates(fake_search({"q1": [result("a", "abc"), result("b", "other")]}), {"ko": ["q1"]}, 5,
                                    {"x", "y"}, "2026-12-12", existing_candidates=earlier)

    assert [c["videoId"] for c in candidates] == ["b"]


def test_default_output_path_is_per_language_set():
    from pathlib import Path

    from tools.video_benchmark.collect import default_output_path
    assert default_output_path(["ko"]).name == "candidates-ko.json"
    assert default_output_path(["ko", "en"]).name == "candidates-ko+en.json"
    assert isinstance(default_output_path(["ko"]), Path)


def test_remaining_queries_are_not_searched_after_the_language_limit_is_reached():
    searched = []

    def search(query, limit):
        searched.append(query)
        return [result(f"{query}-{i}", f"c{query}{i}") for i in range(5)]

    collect_candidates(search, {"ko": ["q1", "q2", "q3"]}, 3, set(), "2026-12-12")

    assert searched == ["q1"]


# --- 실제 수집 결과 반영: 검색어 언어가 아니라 제목 문자로 언어를 거른다 ---
import pytest

from tools.video_benchmark.collect import load_existing_candidates, title_matches_language


@pytest.mark.parametrize("title,language,expected", [
    ("연희동 VLOG쇼츠 | 핫플레이스", "ko", True),
    ("Introducing Hanboknam Gyeongbokgung Branch", "ko", False),
    ("Introducing Hanboknam Gyeongbokgung Branch", "en", True),
    ("クルミ韓服レンタル店(景福宮店)への行き方", "ja", True),
    ("クルミ韓服レンタル店(景福宮店)への行き方", "zh-Hant", False),
    ("韓国ソウル夜景", "en", False),
    ("碳烤猪皮#美食", "zh-Hans", True),
    ("碳烤猪皮#美食", "zh-Hant", False),
    ("首爾咖啡廳推薦", "zh-Hant", True),
    ("首爾咖啡廳推薦", "zh-Hans", False),
    ("首尔咖啡厅推荐", "zh-Hans", True),
    ("咖啡推荐", "zh-Hant", True),  # 간체·번체 표지가 없으면 둘 다 가능 (확정자가 가른다)
    ("咖啡推荐", "zh-Hans", True),
    ("ไก่ทอดเกาหลี Seoulmind", "th", True),
    ("TM tại cung điện Gyeongbokgung - Hàn Quốc", "vi", True),
    ("Wearing hanbok at Gyeongbokgung Palace", "vi", False),
    ("", "en", False),
    ("🔥🔥🔥", "en", False),
])
def test_title_matches_language_by_script(title, language, expected):
    assert title_matches_language(title, language) is expected


def test_candidates_whose_title_does_not_match_the_search_language_are_skipped():
    candidates = collect({"q1": [result("a", title="Hanbok at Gyeongbokgung"), result("b", "c2", title="경복궁 한복")]})

    assert [c["videoId"] for c in candidates] == ["b"]


def test_same_video_is_kept_once_across_languages_when_existing_candidates_are_passed():
    earlier = [{"videoId": "a", "language": "zh-Hans", "channel": "x"}]

    candidates = collect_candidates(fake_search({"q1": [result("a", title="咖啡推荐")]}), {"zh-Hant": ["q1"]}, 5,
                                    {"a"}, "2026-12-12", existing_candidates=earlier)

    assert candidates == []


def test_load_existing_candidates_reads_every_language_file(tmp_path):
    import json
    (tmp_path / "candidates-ko.json").write_text(json.dumps([{"videoId": "k"}]), encoding="utf-8")
    (tmp_path / "candidates-en.json").write_text(json.dumps([{"videoId": "e"}]), encoding="utf-8")
    (tmp_path / "drafts-ko.json").write_text("{}", encoding="utf-8")

    assert sorted(c["videoId"] for c in load_existing_candidates(tmp_path)) == ["e", "k"]


# --- 독립 검토(t5) 반영 ---
@pytest.mark.parametrize("title,language,expected", [
    ("Café in Seoul", "en", True),
    ("Pokémon Seoul", "en", True),
    ("Crème brûlée Seoul", "en", True),
    ("Quán cà phê ở Seoul rất đẹp", "vi", True),
    ("Café in Seoul", "vi", False),
    ("Myeongdong 명동 street food", "en", True),
    ("Myeongdong 명동 street food", "ko", False),
    ("서울 명동 길거리 음식 후기 Seoul", "ko", True),
    ("서울 명동 길거리 음식 후기 Seoul", "en", False),
])
def test_accented_english_and_mixed_korean_titles(title, language, expected):
    assert title_matches_language(title, language) is expected


def test_ids_from_the_output_file_are_excluded_even_outside_the_data_directory(tmp_path, monkeypatch):
    import json
    from tools.video_benchmark import collect as collect_module

    output = tmp_path / "elsewhere.json"
    output.write_text(json.dumps([{"videoId": "a", "language": "ko", "channel": "x"}]), encoding="utf-8")
    (tmp_path / "queries.json").write_text(json.dumps({"ko": ["q1"]}), encoding="utf-8")
    monkeypatch.setattr(collect_module, "DATA_DIRECTORY", tmp_path)
    monkeypatch.setattr(collect_module, "yt_dlp_search", lambda query, limit: [result("a"), result("b", "c2")])
    monkeypatch.setattr("sys.argv", ["collect", "--languages", "ko", "--per-language", "5", "--output", str(output)])

    collect_module.main()

    assert [c["videoId"] for c in json.loads(output.read_text(encoding="utf-8"))] == ["a", "b"]
