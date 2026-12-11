"""확인 시트: python -m tools.video_benchmark.review  (data/drafts.json > data/review.md)

사람이 영상을 보고 정답지를 확정할 때 쓰는 체크리스트. 초안은 참고일 뿐이고 근거는 영상에서 직접 확인한다.
"""
import argparse
from pathlib import Path
from typing import Any

from tools.video_benchmark.collect import DATA_DIRECTORY
from tools.video_benchmark.validation import load_videos

CHECKLIST = (
    "영상을 끝까지 봤다",
    "장소마다 근거 문구 원문(들린 말, 자막, 간판, 설명란)을 직접 확인했다",
    "장소마다 등장 구간(시작~끝 초)을 적었다",
    "공식 ID(officialBaseId)를 적었거나 공식 데이터에 없음(isInOfficialData: false)으로 표시했다",
    "영상 유형(kind)과 서울 여부(isSeoul), 장소 유무(hasPlaces)를 정했다",
    "labeledBy 를 적고 labelStatus 를 confirmed 로 바꿨다",
)
STATUS_NOTES = {
    "fetch_blocked": "설명란을 받지 못했다(YouTube 봇 확인 차단). 삭제된 영상이 아니다. 처음부터 라벨링한다.",
    "removed": "삭제·비공개 영상으로 보인다. 열리지 않으면 labelStatus 를 rejected 로 하고 이유를 적는다.",
}


def render_review(videos: list[dict[str, Any]]) -> str:
    lines = [f"# 정답지 확인 시트 ({len(videos)}개 영상)", "",
             "초안은 제목·설명란만 본 결과다. 화면과 음성은 직접 보고 확정한다.", ""]
    for video in videos:
        lines += _render_video(video)
    return "\n".join(lines) + "\n"


def _render_video(video: dict[str, Any]) -> list[str]:
    lines = [f"## {video['videoId']} ({video.get('language')})", "", f"- URL: {video['url']}",
             f"- 제목: {video.get('title') or ''}"]
    note = STATUS_NOTES.get(video.get("status", ""))
    if note:
        lines.append(f"- 상태: {note}")
    if video.get("needsReview"):
        lines.append("- 초안 출력을 해석하지 못했다. 처음부터 라벨링한다.")
    places = video.get("places", [])
    if places:
        lines += ["", "| 초안 장소 | 별칭 | 근거 문구 | |", "|---|---|---|---|"]
        lines += [f"| {p['name']} | {', '.join(p.get('aliases', []))} | {p.get('evidenceText', '')} | "
                  f"{'확인 필요' if p.get('needsReview') else ''} |" for p in places]
    else:
        lines += ["", "초안 장소 없음: 처음부터 라벨링한다."]
    lines += ["", *[f"- [ ] {item}" for item in CHECKLIST], ""]
    return lines


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--drafts", type=Path, nargs="*", default=sorted(DATA_DIRECTORY.glob("drafts*.json")))
    parser.add_argument("--output", type=Path, default=DATA_DIRECTORY / "review.md")
    arguments = parser.parse_args()
    drafts = [video for path in arguments.drafts for video in load_videos(path)]
    arguments.output.write_text(render_review(drafts), encoding="utf-8")
    print(f"확인 시트 {len(drafts)}개 영상 > {arguments.output}")


if __name__ == "__main__":
    main()
