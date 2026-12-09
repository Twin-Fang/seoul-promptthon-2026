"""실행용 조립: uvicorn app.server:app"""
import logging
import os

from app.analysis_service import VideoAnalysisService
from app.frame_extractor import extract_sampled_frames
from app.main import create_app
from app.speech_transcriber import transcribe_speech
from app.video_downloader import download_youtube_video

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

app = create_app(
    VideoAnalysisService(download_youtube_video, extract_sampled_frames, transcribe_speech),
    api_key=os.getenv("TIMELINE_API_KEY", ""),
)
