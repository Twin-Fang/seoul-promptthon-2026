"""저장해 둔 타임라인 응답의 구간 화면에 현재 선별 규칙을 다시 적용 (영상 없이 비교)
python tools/replay_selection.py <입력 폴더> <출력 폴더>
"""
import base64
import io
import json
import sys
from pathlib import Path

import imagehash
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import timeline_builder  # noqa: E402
from app.frame_extractor import measure_sharpness  # noqa: E402


def replay(response: dict) -> dict:
    frames, speech_by_path = [], {}
    for segment in response["segments"]:
        encoded = segment["thumbnailBase64"]
        with Image.open(io.BytesIO(base64.b64decode(encoded))) as image:
            frames.append(timeline_builder.SampledFrame(
                segment["startSeconds"], int(str(imagehash.phash(image)), 16), encoded, measure_sharpness(image)))
        speech_by_path[segment["startSeconds"]] = segment["speechText"]
    # 입력 프레임이 이미 구간 대표라 장면 묶기 대신 중복 합치기만 적용
    groups = timeline_builder._merge_duplicate_groups([[frame] for frame in frames])
    segments = []
    for group in groups:
        end_seconds = response["segments"][frames.index(group[-1])]["endSeconds"]
        speech = dict.fromkeys(speech_by_path[frame.time_seconds] for frame in group)
        segments.append({
            "startSeconds": group[0].time_seconds,
            "endSeconds": end_seconds,
            "speechText": " ".join(text for text in speech if text),
            "thumbnailBase64": timeline_builder._select_representative(group).image_path,
        })
    return {"video": response["video"], "segments": segments}


if __name__ == "__main__":
    input_directory, output_directory = Path(sys.argv[1]), Path(sys.argv[2])
    output_directory.mkdir(parents=True, exist_ok=True)
    for path in sorted(input_directory.glob("*.json")):
        response = json.loads(path.read_text(encoding="utf-8"))
        replayed = replay(response)
        (output_directory / path.name).write_text(json.dumps(replayed, ensure_ascii=False), encoding="utf-8")
        print(path.stem, len(response["segments"]), ">", len(replayed["segments"]))
