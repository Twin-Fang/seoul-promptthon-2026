import pytest

from app.youtube_video_url import UnsupportedVideoUrlError, parse_youtube_video_id


@pytest.mark.parametrize("url", [
    "https://www.youtube.com/shorts/GaSykAff_uM",
    "https://youtube.com/shorts/GaSykAff_uM?si=abc",
    "https://m.youtube.com/watch?v=GaSykAff_uM&t=3",
    "https://youtu.be/GaSykAff_uM",
])
def test_reads_video_id_from_youtube_links(url):
    assert parse_youtube_video_id(url) == "GaSykAff_uM"


@pytest.mark.parametrize("url", [
    "",
    "http://127.0.0.1:11434/api/tags",
    "file:///etc/passwd",
    "https://youtube.com.evil.example/shorts/GaSykAff_uM",
    "https://www.youtube.com/@channel",
    "https://www.youtube.com/shorts/short",
])
def test_rejects_anything_that_is_not_one_youtube_video(url):
    with pytest.raises(UnsupportedVideoUrlError):
        parse_youtube_video_id(url)
