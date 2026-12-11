"""이중 라벨링 대체 일치율 (순수 계산): 확정 영상의 일부를 시간을 두고 초안 없이 다시 라벨링해 첫 라벨과 비교한다.

이름 짝짓기는 채점기와 같은 규칙(scoring.pair_places)을 쓴다.
"""
import math
import random
from typing import Any

from tools.video_benchmark.scoring import pair_places


def pick_blind_sample(videos: list[dict[str, Any]], ratio: float, seed: int) -> list[str]:
    """다시 라벨링할 확정 영상 ID (같은 seed 면 같은 결과, 올림해서 최소 1개)"""
    confirmed_ids = sorted(video["videoId"] for video in videos if video.get("labelStatus") == "confirmed")
    if not confirmed_ids:
        return []
    size = min(len(confirmed_ids), max(1, math.ceil(len(confirmed_ids) * ratio)))
    return sorted(random.Random(seed).sample(confirmed_ids, size))


def compute_agreement(first: dict[str, Any], second: dict[str, Any]) -> dict[str, Any]:
    first_places, second_places = first.get("places", []), second.get("places", [])
    pairs = pair_places(first_places, [{"nameOriginal": place["name"]} for place in second_places])
    union_size = len(first_places) + len(second_places) - len(pairs)
    overlapping = sum(1 for first_index, second_index in pairs
                      if _intervals_overlap(first_places[first_index], second_places[second_index]))
    paired_first = {first_index for first_index, _ in pairs}
    paired_second = {second_index for _, second_index in pairs}
    return {
        "placeNameAgreement": len(pairs) / union_size if union_size else 1.0,
        "intervalAgreement": overlapping / len(pairs) if pairs else (1.0 if not union_size else 0.0),
        "onlyInFirst": [p["name"] for i, p in enumerate(first_places) if i not in paired_first],
        "onlyInSecond": [p["name"] for i, p in enumerate(second_places) if i not in paired_second],
    }


def _intervals_overlap(first_place: dict[str, Any], second_place: dict[str, Any]) -> bool:
    return (first_place["startSeconds"] < second_place["endSeconds"]
            and second_place["startSeconds"] < first_place["endSeconds"])
