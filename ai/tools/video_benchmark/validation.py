"""정답지 검증 (순수 계산): 사람이 읽을 오류 문장 목록을 낸다. 비어 있으면 통과.

draft·rejected 영상은 형식만 보고, confirmed 영상은 근거·공식 항목·구간·확정자를 모두 본다.
"""
import json
import sys
from pathlib import Path
from typing import Any

SUPPORTED_LANGUAGES = ("ko", "en", "ja", "zh-Hans", "zh-Hant", "th", "vi")
LABEL_STATUSES = ("draft", "confirmed", "rejected")
REQUIRED_VIDEO_KEYS = ("videoId", "url", "language", "labelStatus")


def validate_answer_key(answer_key: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    for index, video in enumerate(answer_key.get("videos", [])):
        video_id = video.get("videoId") or f"#{index}"
        errors += _validate_video_format(video_id, video)
        if video.get("labelStatus") == "confirmed":
            errors += _validate_confirmed_video(video_id, video)
    return errors


def _validate_video_format(video_id: str, video: dict[str, Any]) -> list[str]:
    errors = [f"{video_id}: {key} 가 없음" for key in REQUIRED_VIDEO_KEYS if not video.get(key)]
    if video.get("language") and video["language"] not in SUPPORTED_LANGUAGES:
        errors.append(f"{video_id}: language {video['language']} 는 지원 목록에 없음")
    if video.get("labelStatus") and video["labelStatus"] not in LABEL_STATUSES:
        errors.append(f"{video_id}: labelStatus {video['labelStatus']} 는 draft/confirmed/rejected 가 아님")
    return errors


def _validate_confirmed_video(video_id: str, video: dict[str, Any]) -> list[str]:
    errors = []
    if not video.get("labeledBy"):
        errors.append(f"{video_id}: confirmed 영상에 labeledBy 가 없음")
    places = video.get("places", [])
    if video.get("hasPlaces", True) and not places:
        errors.append(f"{video_id}: hasPlaces 가 true 인데 장소가 없음")
    for place in places:
        errors += _validate_confirmed_place(video_id, video.get("durationSeconds"), place)
    return errors


def _validate_confirmed_place(video_id: str, duration_seconds: float | None, place: dict[str, Any]) -> list[str]:
    label = f"{video_id}/{place.get('name', '?')}"
    errors = [f"{label}: confirmed 장소에 {key} 가 없음" for key in ("name", "evidenceKind", "evidenceText")
              if not place.get(key)]
    if not place.get("officialBaseId") and place.get("isInOfficialData", True):
        errors.append(f"{label}: officialBaseId 가 없는데 isInOfficialData 가 false 가 아님")
    start, end = place.get("startSeconds"), place.get("endSeconds")
    if start is None or end is None or start >= end:
        errors.append(f"{label}: startSeconds/endSeconds 구간이 올바르지 않음")
    elif duration_seconds is not None and end > duration_seconds:
        errors.append(f"{label}: endSeconds 가 영상 길이({duration_seconds}초)를 넘음")
    return errors


def assert_valid_for_scoring(videos: list[dict[str, Any]]) -> None:
    """채점·호출 전에 부른다: 하나라도 어긋나면 모든 오류를 담아 ValueError"""
    errors = validate_answer_key({"videos": videos})
    if errors:
        raise ValueError("정답지 검증 실패:\n" + "\n".join(errors))


def load_videos(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8"))["videos"]


def save_videos(path: Path, videos: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"videos": videos}, ensure_ascii=False, indent=1), encoding="utf-8")


def main() -> None:
    """python -m tools.video_benchmark.validation <정답지.json>: 오류를 출력하고 있으면 종료 코드 1"""
    errors = validate_answer_key({"videos": load_videos(Path(sys.argv[1]))})
    print("\n".join(errors) if errors else "정답지 검증 통과")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
