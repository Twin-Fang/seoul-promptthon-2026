"""샘플 프레임 + 음성 구간 > 타임라인 구간
시각은 모두 코드가 계산 (모델이 시각을 지어내지 않게 함)
구간 수 = 판독 호출 수: 같은 화면이 이어지면 합치고, 합친 구간에서 가장 또렷한 프레임 1장만 보냄
"""
from dataclasses import dataclass

# 화면 해시(64비트) 차이가 이 값보다 크면 장면 전환
SCENE_CHANGE_HASH_DISTANCE = 10
MINIMUM_SEGMENT_SECONDS = 1.0
# 같은 장면이 길어도 자막·말은 바뀌므로 강제 분할
MAXIMUM_SEGMENT_SECONDS = 5.0
# 이웃 구간 대표 화면 차이가 이 값 이하면 같은 화면 (자막만 조금 다른 정도)
DUPLICATE_HASH_DISTANCE = 14
# 합친 구간 최대 길이: 타임라인 점프 단위 유지
MAXIMUM_MERGED_SEGMENT_SECONDS = 10.0


@dataclass(frozen=True)
class SampledFrame:
    time_seconds: float
    scene_hash: int
    image_path: str
    # 윤곽 선명도: 흔들림·암전 프레임은 낮고 간판·자막이 보이면 높음
    sharpness: float = 0.0


@dataclass(frozen=True)
class SpeechSegment:
    start_seconds: float
    end_seconds: float
    text: str


@dataclass(frozen=True)
class TimelineSegment:
    start_seconds: float
    end_seconds: float
    image_path: str
    speech_text: str


def build_timeline_segments(
    frames: list[SampledFrame], speech: list[SpeechSegment], duration_seconds: float
) -> list[TimelineSegment]:
    groups = _merge_duplicate_groups(_group_frames_by_scene(frames))
    segments = []
    for index, group in enumerate(groups):
        start_seconds = group[0].time_seconds
        is_last = index == len(groups) - 1
        end_seconds = duration_seconds if is_last else groups[index + 1][0].time_seconds
        segments.append(TimelineSegment(
            start_seconds=start_seconds,
            end_seconds=end_seconds,
            image_path=_select_representative(group).image_path,
            speech_text=_join_overlapping_speech(speech, start_seconds, end_seconds),
        ))
    return segments


def _group_frames_by_scene(frames: list[SampledFrame]) -> list[list[SampledFrame]]:
    groups: list[list[SampledFrame]] = []
    for sampled in frames:
        if groups and not _should_start_new_segment(groups[-1], sampled):
            groups[-1].append(sampled)
        else:
            groups.append([sampled])
    return groups


def _should_start_new_segment(group: list[SampledFrame], sampled: SampledFrame) -> bool:
    elapsed_seconds = sampled.time_seconds - group[0].time_seconds
    if elapsed_seconds >= MAXIMUM_SEGMENT_SECONDS:
        return True
    hash_distance = _hash_distance(group[0], sampled)
    return elapsed_seconds >= MINIMUM_SEGMENT_SECONDS and hash_distance > SCENE_CHANGE_HASH_DISTANCE


def _merge_duplicate_groups(groups: list[list[SampledFrame]]) -> list[list[SampledFrame]]:
    merged: list[list[SampledFrame]] = []
    for group in groups:
        if merged and _is_duplicate(merged[-1], group):
            merged[-1] = merged[-1] + group
        else:
            merged.append(group)
    return merged


def _is_duplicate(previous: list[SampledFrame], group: list[SampledFrame]) -> bool:
    merged_seconds = group[-1].time_seconds - previous[0].time_seconds
    return (
        merged_seconds < MAXIMUM_MERGED_SEGMENT_SECONDS
        and _hash_distance(_select_representative(previous), _select_representative(group)) <= DUPLICATE_HASH_DISTANCE
    )


def _select_representative(group: list[SampledFrame]) -> SampledFrame:
    # 가장 또렷한 프레임, 같으면 가운데에 가까운 프레임 (장면 전환 중의 겹침 회피)
    middle_index = len(group) // 2
    return max(enumerate(group), key=lambda entry: (entry[1].sharpness, -abs(entry[0] - middle_index)))[1]


def _hash_distance(first: SampledFrame, second: SampledFrame) -> int:
    return bin(first.scene_hash ^ second.scene_hash).count("1")


def _join_overlapping_speech(speech: list[SpeechSegment], start_seconds: float, end_seconds: float) -> str:
    return " ".join(
        segment.text.strip()
        for segment in speech
        if segment.start_seconds < end_seconds and segment.end_seconds > start_seconds
    )
