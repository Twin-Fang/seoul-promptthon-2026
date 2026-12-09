"""샘플 프레임 + 음성 구간 > 타임라인 구간
시각은 모두 코드가 계산 (모델이 시각을 지어내지 않게 함)
"""
from dataclasses import dataclass

# 화면 해시(64비트) 차이가 이 값보다 크면 장면 전환
SCENE_CHANGE_HASH_DISTANCE = 10
MINIMUM_SEGMENT_SECONDS = 1.0
# 같은 장면이 길어도 자막·말은 바뀌므로 강제 분할
MAXIMUM_SEGMENT_SECONDS = 5.0


@dataclass(frozen=True)
class SampledFrame:
    time_seconds: float
    scene_hash: int
    image_path: str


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
    groups = _group_frames_by_scene(frames)
    segments = []
    for index, group in enumerate(groups):
        start_seconds = group[0].time_seconds
        is_last = index == len(groups) - 1
        end_seconds = duration_seconds if is_last else groups[index + 1][0].time_seconds
        segments.append(TimelineSegment(
            start_seconds=start_seconds,
            end_seconds=end_seconds,
            image_path=group[len(group) // 2].image_path,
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
    hash_distance = bin(group[0].scene_hash ^ sampled.scene_hash).count("1")
    return elapsed_seconds >= MINIMUM_SEGMENT_SECONDS and hash_distance > SCENE_CHANGE_HASH_DISTANCE


def _join_overlapping_speech(speech: list[SpeechSegment], start_seconds: float, end_seconds: float) -> str:
    return " ".join(
        segment.text.strip()
        for segment in speech
        if segment.start_seconds < end_seconds and segment.end_seconds > start_seconds
    )
