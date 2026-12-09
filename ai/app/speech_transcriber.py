"""영상 음성 > 시각이 붙은 문장 구간 (faster-whisper, 모델은 1회만 로드)"""
import os
from functools import lru_cache
from pathlib import Path

from faster_whisper import WhisperModel

from app.timeline_builder import SpeechSegment

# small: CPU 로도 쇼츠 1건 처리 가능. GPU 서버는 환경변수로 상향
WHISPER_MODEL_NAME = os.getenv("WHISPER_MODEL", "small")
WHISPER_DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
WHISPER_COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")


@lru_cache(maxsize=1)
def _load_model() -> WhisperModel:
    return WhisperModel(WHISPER_MODEL_NAME, device=WHISPER_DEVICE, compute_type=WHISPER_COMPUTE_TYPE)


def transcribe_speech(video_path: Path) -> list[SpeechSegment]:
    # 언어 자동 감지 (외국인 영상), 무음 구간 제외 (환각 문장 방지)
    segments, _ = _load_model().transcribe(str(video_path), vad_filter=True)
    return [SpeechSegment(segment.start, segment.end, segment.text) for segment in segments]
