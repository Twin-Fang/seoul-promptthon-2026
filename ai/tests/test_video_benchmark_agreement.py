from tools.video_benchmark.agreement import compute_agreement, pick_blind_sample


def labelled(video_id, *places):
    return {"videoId": video_id, "labelStatus": "confirmed",
            "places": [{"name": n, "aliases": [], "startSeconds": s, "endSeconds": e} for n, s, e in places]}


def test_same_seed_gives_same_sample():
    videos = [labelled(f"v{i}") for i in range(10)]

    assert pick_blind_sample(videos, 0.3, seed=7) == pick_blind_sample(videos, 0.3, seed=7)


def test_sample_is_at_least_one_video_and_only_confirmed():
    videos = [labelled("a"), {"videoId": "b", "labelStatus": "draft"}]

    assert pick_blind_sample(videos, 0.3, seed=1) == ["a"]


def test_sample_size_rounds_up():
    assert len(pick_blind_sample([labelled(f"v{i}") for i in range(10)], 0.25, seed=1)) == 3


def test_identical_labels_give_agreement_one():
    first = labelled("a", ("경복궁", 0, 5), ("북촌", 6, 9))

    result = compute_agreement(first, first)

    assert result["placeNameAgreement"] == 1.0 and result["intervalAgreement"] == 1.0


def test_extra_place_in_second_is_listed_and_lowers_agreement():
    first = labelled("a", ("경복궁", 0, 5))
    second = labelled("a", ("경복궁", 0, 5), ("북촌", 6, 9))

    result = compute_agreement(first, second)

    assert result["onlyInSecond"] == ["북촌"] and result["onlyInFirst"] == []
    assert result["placeNameAgreement"] == 0.5


def test_interval_agreement_uses_overlap():
    first = labelled("a", ("경복궁", 0, 10))
    second = labelled("a", ("경복궁", 5, 15))

    assert compute_agreement(first, second)["intervalAgreement"] == 1.0  # 겹치면 일치

    far = labelled("a", ("경복궁", 20, 30))
    assert compute_agreement(first, far)["intervalAgreement"] == 0.0


def test_both_empty_is_full_agreement():
    assert compute_agreement(labelled("a"), labelled("a"))["placeNameAgreement"] == 1.0
