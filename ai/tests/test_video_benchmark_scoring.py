from tools.video_benchmark.scoring import (
    Outcome,
    normalize_name,
    score_video,
    summarize,
)


def expected_place(name, aliases=(), *, base_id=None, start=0.0, end=10.0, unknown=False, optional=False):
    return {
        "name": name,
        "aliases": list(aliases),
        "officialBaseId": base_id,
        "startSeconds": start,
        "endSeconds": end,
        "isAnswerUnknown": unknown,
        "isOptional": optional,
    }


def found_place(name, *, base_id=None, matched=False, appearances=((0.0, 10.0),), confidence="HIGH"):
    return {
        "nameOriginal": name,
        "displayName": name,
        "confidence": confidence,
        "matchStatus": "MATCHED" if matched else "UNVERIFIED",
        "official": {"baseId": base_id} if matched else None,
        "appearances": [{"startSeconds": s, "endSeconds": e} for s, e in appearances],
    }


def video(places, *, kind="speech_and_caption", language="ko", has_places=True):
    return {
        "videoId": "v1",
        "language": language,
        "kind": kind,
        "isSeoul": True,
        "hasPlaces": has_places,
        "places": places,
    }


def test_normalize_name_ignores_case_spacing_and_punctuation():
    assert normalize_name("Gyeongbok-gung Palace") == normalize_name("gyeongbokgung palace")


def test_found_place_is_true_positive_with_correct_match_and_timeline():
    answer = video([expected_place("경복궁", ["Gyeongbokgung"], base_id="000072")])
    found = [found_place("Gyeongbokgung", base_id="000072", matched=True)]

    result = score_video(answer, found)

    place = result.places[0]
    assert place.extraction is Outcome.TRUE_POSITIVE
    assert place.match is Outcome.TRUE_POSITIVE
    assert place.timeline is Outcome.TRUE_POSITIVE


def test_place_outside_answer_is_false_positive():
    answer = video([expected_place("경복궁")])
    found = [found_place("경복궁"), found_place("도쿄타워")]

    result = score_video(answer, found)

    extra = [p for p in result.places if p.found_name == "도쿄타워"][0]
    assert extra.extraction is Outcome.FALSE_POSITIVE


def test_missing_place_is_false_negative():
    answer = video([expected_place("경복궁"), expected_place("북촌")])

    result = score_video(answer, [found_place("경복궁")])

    missed = [p for p in result.places if p.expected_name == "북촌"][0]
    assert missed.extraction is Outcome.FALSE_NEGATIVE


def test_unknown_answer_and_optional_are_excluded_from_scoring():
    answer = video([expected_place("A", unknown=True), expected_place("B", optional=True)])

    result = score_video(answer, [])

    assert [p.extraction for p in result.places] == [Outcome.EXCLUDED, Outcome.EXCLUDED]


def test_video_without_places_makes_every_found_place_a_false_positive():
    answer = video([], has_places=False)

    result = score_video(answer, [found_place("카페 어니언")])

    assert result.places[0].extraction is Outcome.FALSE_POSITIVE


def test_wrong_official_entry_is_false_positive_in_match_stage_only():
    answer = video([expected_place("경복궁", base_id="000072")])

    result = score_video(answer, [found_place("경복궁", base_id="999999", matched=True)])

    place = result.places[0]
    assert place.extraction is Outcome.TRUE_POSITIVE
    assert place.match is Outcome.FALSE_POSITIVE


def test_official_place_not_matched_is_false_negative_in_match_stage():
    answer = video([expected_place("경복궁", base_id="000072")])

    result = score_video(answer, [found_place("경복궁", matched=False)])

    assert result.places[0].match is Outcome.FALSE_NEGATIVE


def test_timeline_without_overlap_is_false_positive_in_timeline_stage_only():
    answer = video([expected_place("경복궁", start=0.0, end=5.0)])

    result = score_video(answer, [found_place("경복궁", appearances=((20.0, 25.0),))])

    place = result.places[0]
    assert place.extraction is Outcome.TRUE_POSITIVE
    assert place.timeline is Outcome.FALSE_POSITIVE


def test_summary_reports_precision_and_recall_per_language():
    answer_ko = video([expected_place("경복궁"), expected_place("북촌")], language="ko")
    answer_en = video([expected_place("Namsan Tower")], language="en")
    scored = [
        score_video(answer_ko, [found_place("경복궁"), found_place("도쿄타워")]),
        score_video(answer_en, [found_place("Namsan Tower")]),
    ]

    summary = summarize(scored, group_by="language")

    assert summary["ko"]["extraction"] == {"tp": 1, "fp": 1, "fn": 1, "precision": 0.5, "recall": 0.5}
    assert summary["en"]["extraction"]["precision"] == 1.0
