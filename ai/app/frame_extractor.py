"""영상 > 0.5초 간격 JPEG 프레임 + 장면 해시 (ffmpeg 1회 실행)"""
import subprocess
from pathlib import Path

import imagehash
from PIL import Image, ImageFilter, ImageStat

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
            sharpness = measure_sharpness(image)
        frames.append(SampledFrame(index / FRAMES_PER_SECOND, scene_hash, str(image_path), sharpness))
    return frames


def measure_sharpness(image: Image.Image) -> float:
    """윤곽선 밝기의 분산 (테두리 1px 은 필터 잔상이라 제외)"""
    edges = image.convert("L").filter(ImageFilter.FIND_EDGES)
    return ImageStat.Stat(edges.crop((1, 1, edges.width - 1, edges.height - 1))).var[0]
