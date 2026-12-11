"""쇼츠 분석기 벤치마크 채점 (순수 계산): 정답지 영상 1건 + 분석기가 찾은 장소 > 3단계 정탐·오탐·놓침.

세 단계는 따로 채점한다. 한 단계의 실패가 다음 단계 점수를 가리지 않도록,
뒤 단계는 앞 단계에서 정답 장소와 짝이 지어진 장소에만 매긴다.
  extraction: 장소 이름이 맞는지
  match:      공식 데이터와 맞는지
  timeline:   등장 구간이 맞는지
분류 기준 전문: docs/dev/VIDEO-BENCHMARK.md
"""
from collections import defaultdict
from dataclasses import dataclass
from enum import Enum
import re
from typing import Any

STAGES = ("extraction", "match", "timeline")
# 포함 관계로 인정하는 최소 글자 수 (한 글자 표기의 우연한 일치 방지)
MINIMUM_CONTAINED_NAME_LENGTH = 2
EXACT_NAME_SCORE_BONUS = 1000


class Outcome(Enum):
    TRUE_POSITIVE = "tp"
    FALSE_POSITIVE = "fp"
    FALSE_NEGATIVE = "fn"
    EXCLUDED = "excluded"  # 정답 불명·선택 항목: 오탐·놓침 어느 쪽에도 세지 않음
    NOT_APPLICABLE = "n/a"  # 이 단계에서 채점할 것이 없음


@dataclass(frozen=True)
class PlaceScore:
    expected_name: str | None
    found_name: str | None
    confidence: str | None
    extraction: Outcome
    match: Outcome
    timeline: Outcome
    reason: str  # 분류 이유 한 줄


@dataclass(frozen=True)
class VideoScore:
    video_id: str
    language: str
    kind: str
    places: tuple[PlaceScore, ...]


def normalize_name(name: str | None) -> str:
    """소문자 > 글자·숫자만 남김 (공백·문장부호·하이픈 차이 무시)"""
    return re.sub(r"[^\w]|_", "", (name or "").lower())


def score_video(answer: dict[str, Any], found_places: list[dict[str, Any]]) -> VideoScore:
    expected_places = answer.get("places", [])
    pairs = _pair_places(expected_places, found_places)
    paired_found_indexes = {found_index for _, found_index in pairs}
    scores: list[PlaceScore] = []
    for expected_index, expected in enumerate(expected_places):
        found = next((found_places[f] for e, f in pairs if e == expected_index), None)
        scores.append(_judge_expected(expected, found))
    for found_index, found in enumerate(found_places):
        if found_index not in paired_found_indexes:
            scores.append(_judge_unexpected(found, answer.get("hasPlaces", True)))
    return VideoScore(answer["videoId"], answer.get("language", "unknown"), answer.get("kind", "unknown"), tuple(scores))


def summarize(video_scores: list[VideoScore], group_by: str) -> dict[str, dict[str, dict[str, Any]]]:
    """group_by(language | kind | confidence)별 단계별 tp·fp·fn과 정밀도·재현율"""
    counts: dict[str, dict[str, dict[str, int]]] = defaultdict(
        lambda: {stage: {"tp": 0, "fp": 0, "fn": 0} for stage in STAGES})
    for video_score in video_scores:
        for place in video_score.places:
            group = _group_name(video_score, place, group_by)
            for stage in STAGES:
                outcome = getattr(place, stage)
                if outcome in (Outcome.TRUE_POSITIVE, Outcome.FALSE_POSITIVE, Outcome.FALSE_NEGATIVE):
                    counts[group][stage][outcome.value] += 1
    return {group: {stage: _with_rates(stage_counts) for stage, stage_counts in stages.items()}
            for group, stages in counts.items()}


def _group_name(video_score: VideoScore, place: PlaceScore, group_by: str) -> str:
    if group_by == "confidence":
        return place.confidence or "none"
    return str(getattr(video_score, group_by))


def _with_rates(counts: dict[str, int]) -> dict[str, Any]:
    tp, fp, fn = counts["tp"], counts["fp"], counts["fn"]
    return {**counts,
            "precision": round(tp / (tp + fp), 4) if tp + fp else None,
            "recall": round(tp / (tp + fn), 4) if tp + fn else None}


def _judge_expected(expected: dict[str, Any], found: dict[str, Any] | None) -> PlaceScore:
    name = expected["name"]
    if expected.get("isAnswerUnknown") or expected.get("isOptional"):
        excluded = Outcome.EXCLUDED
        return PlaceScore(name, _found_name(found), _confidence(found), excluded, excluded, excluded,
                          "정답 불명·선택 항목: 채점 제외")
    if found is None:
        return PlaceScore(name, None, None, Outcome.FALSE_NEGATIVE, Outcome.NOT_APPLICABLE,
                          Outcome.NOT_APPLICABLE, "정답 장소를 못 뽑음")
    match_outcome, match_reason = _judge_match(expected, found)
    timeline_outcome, timeline_reason = _judge_timeline(expected, found)
    return PlaceScore(name, _found_name(found), _confidence(found), Outcome.TRUE_POSITIVE, match_outcome,
                      timeline_outcome, f"이름 일치; {match_reason}; {timeline_reason}")


def _judge_unexpected(found: dict[str, Any], has_places: bool) -> PlaceScore:
    reason = "정답에 장소가 없는 영상인데 장소를 뽑음" if not has_places else "정답에 없는 장소를 뽑음"
    return PlaceScore(None, _found_name(found), _confidence(found), Outcome.FALSE_POSITIVE,
                      Outcome.NOT_APPLICABLE, Outcome.NOT_APPLICABLE, reason)


def _judge_match(expected: dict[str, Any], found: dict[str, Any]) -> tuple[Outcome, str]:
    expected_base_id = expected.get("officialBaseId")
    official = found.get("official") if found.get("matchStatus") == "MATCHED" else None
    if expected_base_id is None:
        if official is not None:
            return Outcome.FALSE_POSITIVE, "공식 데이터에 없는 장소를 공식 항목에 연결"
        return Outcome.NOT_APPLICABLE, "공식 데이터에 없음: 연결 안 함"
    if official is None:
        return Outcome.FALSE_NEGATIVE, "공식 데이터에 있는데 연결 못 함"
    if str(official.get("baseId")) == str(expected_base_id):
        return Outcome.TRUE_POSITIVE, "공식 항목 일치"
    return Outcome.FALSE_POSITIVE, "엉뚱한 공식 항목에 연결"


def _judge_timeline(expected: dict[str, Any], found: dict[str, Any]) -> tuple[Outcome, str]:
    start, end = expected.get("startSeconds"), expected.get("endSeconds")
    if start is None or end is None:
        return Outcome.NOT_APPLICABLE, "정답 구간 없음"
    overlaps = any(a["startSeconds"] < end and a["endSeconds"] > start for a in found.get("appearances") or [])
    if overlaps:
        return Outcome.TRUE_POSITIVE, "등장 구간 겹침"
    return Outcome.FALSE_POSITIVE, "등장 구간이 정답과 겹치지 않음"


def _pair_places(expected_places: list[dict[str, Any]], found_places: list[dict[str, Any]]) -> list[tuple[int, int]]:
    """점수 높은 짝부터 확정 (정답·찾은 장소 모두 한 번씩만)"""
    candidates = []
    for expected_index, expected in enumerate(expected_places):
        for found_index, found in enumerate(found_places):
            score = _name_score(expected, found)
            if score > 0:
                candidates.append((score, expected_index, found_index))
    candidates.sort(key=lambda candidate: candidate[0], reverse=True)
    used_expected: set[int] = set()
    used_found: set[int] = set()
    pairs = []
    for _, expected_index, found_index in candidates:
        if expected_index not in used_expected and found_index not in used_found:
            used_expected.add(expected_index)
            used_found.add(found_index)
            pairs.append((expected_index, found_index))
    return pairs


def _name_score(expected: dict[str, Any], found: dict[str, Any]) -> int:
    expected_names = [normalize_name(n) for n in [expected["name"], *expected.get("aliases", [])]]
    found_names = [normalize_name(n) for n in (found.get("nameOriginal"), found.get("displayName"))]
    best = 0
    for expected_name in filter(None, expected_names):
        for found_name in filter(None, found_names):
            if expected_name == found_name:
                best = max(best, EXACT_NAME_SCORE_BONUS + len(expected_name))
            elif _is_contained(expected_name, found_name):
                best = max(best, min(len(expected_name), len(found_name)))
    return best


def _is_contained(left: str, right: str) -> bool:
    shorter, longer = sorted((left, right), key=len)
    return len(shorter) >= MINIMUM_CONTAINED_NAME_LENGTH and shorter in longer


def _found_name(found: dict[str, Any] | None) -> str | None:
    return None if found is None else found.get("nameOriginal") or found.get("displayName")


def _confidence(found: dict[str, Any] | None) -> str | None:
    return None if found is None else found.get("confidence")
