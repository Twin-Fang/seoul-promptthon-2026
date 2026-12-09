"""영상 > 0.5초 간격 JPEG 프레임 + 장면 해시 (ffmpeg 1회 실행)"""
import subprocess
from pathlib import Path

import imagehash
from PIL import Image

from app.timeline_builder import SampledFrame

FRAMES_PER_SECOND = 2
# 간판 글자가 읽히는 최소 폭, 전송량 절감
FRAME_WIDTH_PIXELS = 540


def extract_sampled_frames(video_path: Path, work_directory: Path) -> list[SampledFrame]:
    subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(video_path),
            "-vf", f"fps={FRAMES_PER_SECOND},scale={FRAME_WIDTH_PIXELS}:-2",
            "-q:v", "4", str(work_directory / "frame-%05d.jpg"),
        ],
        check=True,
        capture_output=True,
    )
    frames = []
    for index, image_path in enumerate(sorted(work_directory.glob("frame-*.jpg"))):
        with Image.open(image_path) as image:
            scene_hash = int(str(imagehash.phash(image)), 16)
        frames.append(SampledFrame(index / FRAMES_PER_SECOND, scene_hash, str(image_path)))
    return frames
