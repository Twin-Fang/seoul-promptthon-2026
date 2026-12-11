"""후보 쇼츠 수집: python -m tools.video_benchmark.collect --languages ko,en --per-language 5

yt-dlp 검색(키 없음)으로 언어별 후보를 모아 data/candidates.json 에 병합 저장한다. 영상 파일은 받지 않는다.
필터: 길이 60초 이하, 같은 채널은 언어별 2개까지, 이미 있는 영상 ID 제외.
"""
import argparse
import json
import re
from datetime import date
from pathlib import Path
from typing import Any, Callable

DATA_DIRECTORY = Path(__file__).resolve().parent / "data"
MAX_DURATION_SECONDS = 60
MAX_PER_CHANNEL_PER_LANGUAGE = 2
SEARCH_RESULTS_PER_QUERY = 15
HANGUL = re.compile(r"[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]")
KANA = re.compile(r"[\u3040-\u30ff]")
HAN = re.compile(r"[\u4e00-\u9fff]")
THAI = re.compile(r"[\u0e00-\u0e7f]")
LATIN = re.compile(r"[A-Za-z]")
VIETNAMESE_MARKS = re.compile(
    "[ăđơưạảắằẳẵặấầẩẫậẹẻẽếềểễệịỉĩọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]", re.IGNORECASE)
SIMPLIFIED_ONLY = set("国韩们这个么猪馆广东时点电视关为会尔厅厨门风爱买热饭")
TRADITIONAL_ONLY = set("國韓們這個麼豬館廣東時點電視關為會爾廳廚門風愛買熱飯")
SearchResult = dict[str, Any]
Search = Callable[[str, int], list[SearchResult]]


def view_count_band(view_count: int | None) -> str:
    if view_count is None:
        return "unknown"
    for upper_bound, label in ((1_000, "<1k"), (10_000, "1k-10k"), (100_000, "10k-100k"), (1_000_000, "100k-1m")):
        if view_count < upper_bound:
            return label
    return ">=1m"


def default_output_path(languages: list[str]) -> Path:
    """언어 조합마다 파일이 달라 언어별 worker 가 서로의 파일을 덮어쓰지 않는다"""
    return DATA_DIRECTORY / f"candidates-{'+'.join(languages)}.json"


def title_matches_language(title: str | None, language: str) -> bool:
    """제목의 문자로 언어를 거른다(검색어 언어가 영상 언어와 다를 때가 많아서). 실제 언어는 확정자가 정한다.

    간체·번체 표지 글자가 없으면 둘 다 가능으로 본다.
    """
    text = title or ""
    has_hangul, has_kana, has_han, has_thai = (bool(rx.search(text)) for rx in (HANGUL, KANA, HAN, THAI))
    hangul_count, latin_count = len(HANGUL.findall(text)), len(LATIN.findall(text))
    if language == "ko":
        return has_hangul and hangul_count >= latin_count
    if language == "ja":
        return has_kana
    if language == "th":
        return has_thai
    if language == "vi":
        return bool(VIETNAMESE_MARKS.search(text)) and not (has_hangul or has_kana or has_han or has_thai)
    if language == "en":
        return latin_count > hangul_count and not (has_kana or has_han or has_thai
                                                   or VIETNAMESE_MARKS.search(text))
    if language in ("zh-Hans", "zh-Hant"):
        if not has_han or has_kana or has_hangul:
            return False
        letters = set(text)
        marked_hans, marked_hant = bool(letters & SIMPLIFIED_ONLY), bool(letters & TRADITIONAL_ONLY)
        return not marked_hant if language == "zh-Hans" else not marked_hans
    return False


def load_existing_candidates(directory: Path) -> list[dict[str, Any]]:
    """모든 언어 파일의 후보 (언어 사이 같은 영상 중복을 막으려고)"""
    return [candidate for path in sorted(directory.glob("candidates-*.json"))
            for candidate in json.loads(path.read_text(encoding="utf-8"))]


def collect_candidates(
        search: Search, queries: dict[str, list[str]], per_language: int, existing_ids: set[str], collected_at: str,
        existing_candidates: list[dict[str, Any]] | None = None
) -> list[dict[str, Any]]:
    seen_ids = set(existing_ids)
    candidates: list[dict[str, Any]] = []
    for language, language_queries in queries.items():
        channel_counts: dict[str, int] = {}
        for earlier in existing_candidates or []:
            if earlier.get("language") == language:
                key = (earlier.get("channel") or "").strip().lower()
                channel_counts[key] = channel_counts.get(key, 0) + 1
        collected_for_language = 0
        for query in language_queries:
            if collected_for_language >= per_language:
                break
            for result in search(query, SEARCH_RESULTS_PER_QUERY):
                if collected_for_language >= per_language:
                    break
                candidate = _to_candidate(result, language, query, collected_at, seen_ids, channel_counts)
                if candidate is not None:
                    candidates.append(candidate)
                    collected_for_language += 1
    return candidates


def _to_candidate(
        result: SearchResult, language: str, query: str, collected_at: str, seen_ids: set[str],
        channel_counts: dict[str, int]
) -> dict[str, Any] | None:
    video_id, duration = result["id"], result.get("duration")
    if video_id in seen_ids or duration is None or duration > MAX_DURATION_SECONDS:
        return None
    if not title_matches_language(result.get("title"), language):
        return None
    channel_key = (result.get("channel") or "").strip().lower()
    if channel_counts.get(channel_key, 0) >= MAX_PER_CHANNEL_PER_LANGUAGE:
        return None
    seen_ids.add(video_id)
    channel_counts[channel_key] = channel_counts.get(channel_key, 0) + 1
    return {
        "videoId": video_id,
        "url": f"https://www.youtube.com/shorts/{video_id}",
        "language": language,
        "title": result.get("title"),
        "channel": result.get("channel"),
        "durationSeconds": duration,
        "viewCountBand": view_count_band(result.get("view_count")),
        "searchQuery": query,
        "collectedAt": collected_at,
        "status": "available",
    }


def yt_dlp_search(query: str, limit: int) -> list[SearchResult]:
    """yt-dlp 검색 (영상 파일 없이 목록만). 실패하면 빈 목록."""
    from yt_dlp import YoutubeDL
    options = {"quiet": True, "no_warnings": True, "extract_flat": True, "skip_download": True}
    try:
        with YoutubeDL(options) as downloader:
            found = downloader.extract_info(f"ytsearch{limit}:{query}", download=False)
    except Exception:  # noqa: BLE001 - yt-dlp 는 여러 예외를 던지고, 한 검색어 실패가 수집 전체를 멈추면 안 됨
        return []
    return [
        {"id": entry["id"], "title": entry.get("title"), "channel": entry.get("channel") or entry.get("uploader"),
         "duration": entry.get("duration"), "view_count": entry.get("view_count")}
        for entry in (found or {}).get("entries", []) if entry and entry.get("id")]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--languages", required=True, help="쉼표로 구분한 언어 코드")
    parser.add_argument("--per-language", type=int, default=5)
    parser.add_argument("--output", type=Path, default=None, help="기본: data/candidates-<언어>.json")
    arguments = parser.parse_args()

    all_queries = json.loads((DATA_DIRECTORY / "queries.json").read_text(encoding="utf-8"))
    languages = arguments.languages.split(",")
    selected_queries = {language: all_queries[language] for language in languages}
    output = arguments.output or default_output_path(languages)
    existing = json.loads(output.read_text(encoding="utf-8")) if output.exists() else []
    all_existing = load_existing_candidates(DATA_DIRECTORY)
    new_candidates = collect_candidates(
        yt_dlp_search, selected_queries, arguments.per_language,
        {c["videoId"] for c in all_existing + existing},
        date.today().isoformat(), existing)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(existing + new_candidates, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"새 후보 {len(new_candidates)}개 (누적 {len(existing) + len(new_candidates)}개)")


if __name__ == "__main__":
    main()
