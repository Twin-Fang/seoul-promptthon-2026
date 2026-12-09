from pathlib import Path

import pytest

from app.analysis_service import VideoAnalysisService
from app.timeline_builder import SampledFrame, SpeechSegment
from app.video_downloader import DownloadedVideo


class FakeSteps:
    """외부 도구(yt-dlp, ffmpeg, Whisper) 대역"""

    def __init__(self, is_speech_failing=False):
        self.work_directory = None
        self.is_speech_failing = is_speech_failing

    def download(self, video_id, work_directory):
        self.work_directory = work_directory
        video_path = work_directory / "video.mp4"
        video_path.write_bytes(b"video")
        return DownloadedVideo(path=video_path, title="서울 하루", duration_seconds=2.0)

    def extract_frames(self, video_path, work_directory):
        image_path = work_directory / "frame.jpg"
        image_path.write_bytes(b"jpeg-bytes")
        return [SampledFrame(0.0, 0, str(image_path))]

    def transcribe(self, video_path):
        if self.is_speech_failing:
            raise RuntimeError("stt failed")
        return [SpeechSegment(0.0, 1.0, "안녕")]


def build_service(steps):
    return VideoAnalysisService(steps.download, steps.extract_frames, steps.transcribe)


def test_returns_segments_with_embedded_image_and_speech():
    result = build_service(FakeSteps()).analyze("GaSykAff_uM")

    assert result["videoId"] == "GaSykAff_uM"
    assert result["title"] == "서울 하루"
    assert result["durationSeconds"] == 2.0
    assert result["segments"] == [{
        "startSeconds": 0.0,
        "endSeconds": 2.0,
        "speechText": "안녕",
        "imageBase64": "anBlZy1ieXRlcw==",
    }]


@pytest.mark.parametrize("is_speech_failing", [False, True])
def test_downloaded_video_is_deleted_even_when_analysis_fails(is_speech_failing):
    steps = FakeSteps(is_speech_failing)

    try:
        build_service(steps).analyze("GaSykAff_uM")
    except RuntimeError:
        pass

    assert isinstance(steps.work_directory, Path)
    assert not steps.work_directory.exists()
