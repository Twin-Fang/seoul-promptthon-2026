from tools.video_benchmark.review import render_review


def draft_video(**overrides):
    base = {"videoId": "v1", "url": "https://www.youtube.com/shorts/v1", "language": "ko", "title": "서울 하루",
            "status": "available", "needsReview": False,
            "places": [{"name": "경복궁", "aliases": ["Gyeongbokgung"], "evidenceKind": "description",
                        "evidenceText": "경복궁에 갔다", "needsReview": False},
                       {"name": "도쿄타워", "aliases": [], "evidenceKind": "description", "evidenceText": "",
                        "needsReview": True}]}
    return {**base, **overrides}


def test_review_lists_url_and_needs_review_marker():
    text = render_review([draft_video()])

    assert "https://www.youtube.com/shorts/v1" in text
    assert "도쿄타워" in text and "확인 필요" in text


def test_review_includes_checklist_for_each_video():
    text = render_review([draft_video(), draft_video(videoId="v2", url="https://www.youtube.com/shorts/v2")])

    assert text.count("- [ ] 영상을 끝까지 봤다") == 2
    for item in ("근거 문구 원문", "구간", "공식 ID", "영상 유형", "labeledBy"):
        assert item in text


def test_empty_draft_says_label_from_scratch():
    assert "처음부터 라벨링" in render_review([draft_video(places=[])])


def test_blocked_video_explains_why_draft_is_empty():
    text = render_review([draft_video(places=[], status="fetch_blocked")])

    assert "봇 확인" in text
