"""분석 서버 진입점: GET /health, POST /analyze (X-API-Key)"""
import logging
import secrets
import threading

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from app.video_downloader import VideoTooLongError
from app.youtube_video_url import UnsupportedVideoUrlError, parse_youtube_video_id

logger = logging.getLogger(__name__)

# 동시 분석 1건 (Whisper 가 CPU·GPU 를 모두 씀)
BUSY_WAIT_SECONDS = 60


class AnalyzeRequest(BaseModel):
    url: str = Field(max_length=500)


def create_app(analysis_service, api_key: str) -> FastAPI:
    app = FastAPI(title="Seoulit timeline analyzer")
    analysis_lock = threading.Lock()

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.post("/analyze")
    def analyze(request: AnalyzeRequest, x_api_key: str = Header(default="")):
        if api_key and not secrets.compare_digest(x_api_key.encode(), api_key.encode()):
            raise HTTPException(401, "X-API-Key 가 필요합니다.")
        try:
            video_id = parse_youtube_video_id(request.url)
        except UnsupportedVideoUrlError as error:
            raise HTTPException(400, str(error)) from error
        if not analysis_lock.acquire(timeout=BUSY_WAIT_SECONDS):
            raise HTTPException(429, "다른 영상을 분석 중입니다. 잠시 후 다시 시도하세요.")
        try:
            return analysis_service.analyze(video_id)
        except VideoTooLongError as error:
            raise HTTPException(400, str(error)) from error
        except Exception as error:
            logger.exception("[timeline] failed 502 : %s", video_id)
            raise HTTPException(502, "영상을 분석하지 못했습니다.") from error
        finally:
            analysis_lock.release()

    return app
