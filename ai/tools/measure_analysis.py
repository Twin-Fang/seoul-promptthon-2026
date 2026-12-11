"""분석 서버 단계별 시간 측정: python tools/measure_analysis.py <출력 폴더> <영상 ID>...
출력 폴더에 <영상 ID>.json (분석 서버 응답) 저장 > backend TimelineReadingMeasurement 입력
"""
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.analysis_service import VideoAnalysisService  # noqa: E402
from app.frame_extractor import extract_sampled_frames  # noqa: E402
from app.speech_transcriber import transcribe_speech  # noqa: E402
from app.video_downloader import download_youtube_video  # noqa: E402


def _timed(stage_name: str, stage, seconds_by_stage: dict):
    def run(*arguments):
        started_at = time.monotonic()
        try:
            return stage(*arguments)
        finally:
            seconds_by_stage[stage_name] = round(time.monotonic() - started_at, 1)
    return run


def main(output_directory: Path, video_ids: list[str]) -> None:
    output_directory.mkdir(parents=True, exist_ok=True)
    # 모델 로드 시간 제외 (서버는 1회만 로드)
    from app.speech_transcriber import _load_model
    _load_model()
    for video_id in video_ids:
        seconds_by_stage: dict = {}
        service = VideoAnalysisService(
            _timed("download", download_youtube_video, seconds_by_stage),
            _timed("frames", extract_sampled_frames, seconds_by_stage),
            _timed("transcribe", transcribe_speech, seconds_by_stage),
        )
        started_at = time.monotonic()
        result = service.analyze(video_id)
        seconds_by_stage["total"] = round(time.monotonic() - started_at, 1)
        body = json.dumps(result, ensure_ascii=False)
        (output_directory / f"{video_id}.json").write_text(body, encoding="utf-8")
        print(json.dumps({
            "videoId": video_id, "title": result["title"], "durationSeconds": result["durationSeconds"],
            "segments": len(result["segments"]), "responseKilobytes": len(body) // 1024,
            "seconds": seconds_by_stage,
        }, ensure_ascii=False))


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2:])
