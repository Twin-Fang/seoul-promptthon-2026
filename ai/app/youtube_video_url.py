"""사용자 URL > YouTube 영상 ID (그 외 주소는 거부: 서버가 임의 주소를 여는 것 차단)"""
import re
from urllib.parse import parse_qs, urlparse

ALLOWED_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com"}
SHORT_LINK_HOST = "youtu.be"
VIDEO_ID_PATTERN = re.compile(r"[A-Za-z0-9_-]{11}")


class UnsupportedVideoUrlError(ValueError):
    pass


def parse_youtube_video_id(url: str) -> str:
    parsed = urlparse(url.strip())
    path_parts = [part for part in parsed.path.split("/") if part]
    video_id = ""
    if parsed.scheme in ("http", "https"):
        if parsed.hostname == SHORT_LINK_HOST and path_parts:
            video_id = path_parts[0]
        elif parsed.hostname in ALLOWED_HOSTS and path_parts:
            if path_parts[0] == "shorts" and len(path_parts) > 1:
                video_id = path_parts[1]
            elif path_parts[0] == "watch":
                video_id = parse_qs(parsed.query).get("v", [""])[0]
    if not VIDEO_ID_PATTERN.fullmatch(video_id):
        raise UnsupportedVideoUrlError("YouTube 영상 링크가 아닙니다.")
    return video_id
