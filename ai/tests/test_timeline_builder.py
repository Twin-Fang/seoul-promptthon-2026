from app.timeline_builder import SampledFrame, SpeechSegment, build_timeline_segments


def frame(time_seconds, scene_hash):
    return SampledFrame(time_seconds=time_seconds, scene_hash=scene_hash, image_path=f"{time_seconds}.jpg")


def spans(segments):
    return [(segment.start_seconds, segment.end_seconds) for segment in segments]


def test_new_segment_starts_when_scene_changes():
    frames = [frame(0.0, 0), frame(0.5, 0), frame(1.0, 0), frame(1.5, 0xFFFF), frame(2.0, 0xFFFF)]

    segments = build_timeline_segments(frames, [], duration_seconds=2.5)

    assert spans(segments) == [(0.0, 1.5), (1.5, 2.5)]


def test_segment_is_never_cut_shorter_than_one_second():
    first = SampledFrame(0.0, 0, "first.jpg", sharpness=1.0)
    frames = [first, frame(0.5, 0xFFFFFF), frame(1.0, 0xFFFFFF), frame(1.5, 0xFFFFFF)]

    segments = build_timeline_segments(frames, [], duration_seconds=2.0)

    assert spans(segments) == [(0.0, 1.0), (1.0, 2.0)]


def test_long_still_scene_is_merged_up_to_ten_seconds():
    frames = [frame(index * 0.5, 0) for index in range(24)]

    segments = build_timeline_segments(frames, [], duration_seconds=12.0)

    assert spans(segments) == [(0.0, 10.0), (10.0, 12.0)]


def test_nearly_same_neighbor_scenes_become_one_segment():
    # 해시 차이 12: 장면 전환 기준(10)은 넘지만 중복 기준(14) 이하
    frames = [frame(0.0, 0), frame(0.5, 0), frame(1.0, 0xFFF), frame(1.5, 0xFFF)]

    segments = build_timeline_segments(frames, [], duration_seconds=2.0)

    assert spans(segments) == [(0.0, 2.0)]


def test_representative_frame_is_the_sharpest_one():
    frames = [
        SampledFrame(0.0, 0, "blurred.jpg", sharpness=1.0),
        SampledFrame(0.5, 0, "middle.jpg", sharpness=2.0),
        SampledFrame(1.0, 0, "signboard.jpg", sharpness=9.0),
    ]

    segments = build_timeline_segments(frames, [], duration_seconds=1.5)

    assert segments[0].image_path == "signboard.jpg"


def test_representative_frame_is_the_middle_one():
    frames = [frame(0.0, 0), frame(0.5, 0), frame(1.0, 0)]

    segments = build_timeline_segments(frames, [], duration_seconds=1.5)

    assert segments[0].image_path == "0.5.jpg"


def test_speech_goes_to_every_segment_it_overlaps():
    frames = [frame(0.0, 0), frame(2.0, 0xFFFF)]
    speech = [SpeechSegment(1.0, 3.0, "여기는 경복궁"), SpeechSegment(3.0, 3.5, "다음")]

    segments = build_timeline_segments(frames, speech, duration_seconds=4.0)

    assert [segment.speech_text for segment in segments] == ["여기는 경복궁", "여기는 경복궁 다음"]


def test_no_frames_means_no_segments():
    assert build_timeline_segments([], [], duration_seconds=3.0) == []
