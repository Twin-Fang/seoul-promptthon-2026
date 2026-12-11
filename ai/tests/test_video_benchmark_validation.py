from tools.video_benchmark.validation import validate_answer_key


def place(**overrides):
    base = {
        "name": "경복궁", "aliases": [], "startSeconds": 1.0, "endSeconds": 5.0,
        "evidenceKind": "speech", "evidenceText": "경복궁에 왔어요", "officialBaseId": "000072",
        "isInOfficialData": True, "source": "human",
    }
    return {**base, **overrides}


def video(**overrides):
    base = {
        "videoId": "v1", "url": "https://youtu.be/v1", "language": "ko", "labelStatus": "confirmed",
        "hasPlaces": True, "durationSeconds": 30, "labeledBy": ["a"], "places": [place()],
    }
    return {**base, **overrides}


def errors_for(*videos):
    return validate_answer_key({"videos": list(videos)})


def test_valid_confirmed_video_has_no_errors():
    assert errors_for(video()) == []


def test_confirmed_place_without_evidence_text_is_an_error():
    errors = errors_for(video(places=[place(evidenceText="")]))

    assert any("v1" in error and "evidenceText" in error for error in errors)


def test_confirmed_place_needs_official_base_id_or_not_in_official_flag():
    errors = errors_for(video(places=[place(officialBaseId=None, isInOfficialData=True)]))

    assert any("officialBaseId" in error for error in errors)


def test_place_not_in_official_data_needs_no_base_id():
    assert errors_for(video(places=[place(officialBaseId=None, isInOfficialData=False)])) == []


def test_confirmed_video_needs_labeled_by():
    errors = errors_for(video(labeledBy=[]))

    assert any("labeledBy" in error for error in errors)


def test_place_interval_beyond_duration_is_an_error():
    errors = errors_for(video(durationSeconds=10, places=[place(startSeconds=5, endSeconds=40)]))

    assert any("endSeconds" in error for error in errors)


def test_confirmed_video_with_has_places_true_and_no_places_is_an_error():
    errors = errors_for(video(places=[]))

    assert any("hasPlaces" in error for error in errors)


def test_draft_video_is_not_checked_for_evidence():
    draft = video(labelStatus="draft", labeledBy=[], places=[place(evidenceText="", source="draft")])

    assert errors_for(draft) == []


def test_unknown_language_code_is_an_error():
    assert any("language" in error for error in errors_for(video(language="fr")))


# --- 최종 검토 반영 ---
import json

import pytest

from tools.video_benchmark.validation import assert_valid_for_scoring, load_videos, save_videos


def test_confirmed_place_without_name_is_an_error():
    errors = errors_for(video(places=[place(name="")]))

    assert any("v1" in error and "name" in error for error in errors)


def test_assert_valid_for_scoring_raises_listing_every_error():
    bad = video(labeledBy=[], places=[place(evidenceText="")])

    with pytest.raises(ValueError) as raised:
        assert_valid_for_scoring([bad])

    assert "labeledBy" in str(raised.value) and "evidenceText" in str(raised.value)


def test_assert_valid_for_scoring_passes_a_valid_video():
    assert_valid_for_scoring([video()])


def test_videos_round_trip_through_answer_key_shape(tmp_path):
    path = tmp_path / "key.json"

    save_videos(path, [video()])

    assert json.loads(path.read_text(encoding="utf-8")) == {"videos": [video()]}
    assert load_videos(path) == [video()]
