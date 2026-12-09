"""YouTube 영상 1건 내려받기 (작업 폴더 안에만 저장)"""
from dataclasses import dataclass
from pathlib import Path

from yt_dlp import YoutubeDL

# 쇼츠 최대 3분
MAXIMUM_DURATION_SECONDS = 180
# 장면·간판 판독에는 720p 로 충분
VIDEO_FORMAT = "bv*[height<=1280][ext=mp4]+ba[ext=m4a]/b[height<=1280]/b"


class VideoTooLongError(ValueError):
    pass


@dataclass(frozen=True)
class DownloadedVideo:
    path: Path
    title: str
    duration_seconds: float


def download_youtube_video(video_id: str, work_directory: Path) -> DownloadedVideo:
    url = f"https://www.youtube.com/watch?v={video_id}"
    options = {
        "format": VIDEO_FORMAT,
        "outtmpl": str(work_directory / "video.%(ext)s"),
        "merge_output_format": "mp4",
        "noplaylist": True,
        "quiet": True,
        "noprogress": True,
    }
    with YoutubeDL(options) as downloader:
        # 길이 확인 후 내려받기
        info = downloader.extract_info(url, download=False)
        duration_seconds = float(info.get("duration") or 0)
        if duration_seconds <= 0 or duration_seconds > MAXIMUM_DURATION_SECONDS:
            raise VideoTooLongError(f"{MAXIMUM_DURATION_SECONDS}초 이하 영상만 분석합니다.")
        downloader.download([url])
    video_path = next(work_directory.glob("video.*"))
    return DownloadedVideo(path=video_path, title=info.get("title") or "", duration_seconds=duration_seconds)
