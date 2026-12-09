"""영상 1건 분석: 내려받기 > 프레임 추출 > 받아쓰기 > 구간 조립 > 영상 삭제"""
import base64
import logging
import tempfile
import time
from pathlib import Path

from app.timeline_builder import build_timeline_segments

logger = logging.getLogger(__name__)


class VideoAnalysisService:
    def __init__(self, download, extract_frames, transcribe):
        self._download = download
        self._extract_frames = extract_frames
        self._transcribe = transcribe

    def analyze(self, video_id: str) -> dict:
        started_at = time.monotonic()
        # 영상·프레임은 이 폴더에만 두고 성공·실패 공통으로 삭제
        with tempfile.TemporaryDirectory(prefix="seoulit-video-") as directory_name:
            work_directory = Path(directory_name)
            video = self._download(video_id, work_directory)
            frames = self._extract_frames(video.path, work_directory)
            speech = self._transcribe(video.path)
            segments = [
                {
                    "startSeconds": segment.start_seconds,
                    "endSeconds": segment.end_seconds,
                    "speechText": segment.speech_text,
                    "imageBase64": base64.b64encode(Path(segment.image_path).read_bytes()).decode("ascii"),
                }
                for segment in build_timeline_segments(frames, speech, video.duration_seconds)
            ]
        logger.info("[timeline] analyzed %s : %d segments in %.1fs",
                    video_id, len(segments), time.monotonic() - started_at)
        return {
            "videoId": video_id,
            "title": video.title,
            "durationSeconds": video.duration_seconds,
            "segments": segments,
        }
