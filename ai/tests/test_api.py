from fastapi.testclient import TestClient

from app.main import create_app


class FakeService:
    def analyze(self, video_id):
        return {"videoId": video_id, "segments": []}


def client(api_key="secret"):
    return TestClient(create_app(FakeService(), api_key))


def test_health_needs_no_key():
    assert client().get("/health").json() == {"status": "ok"}


def test_analyze_requires_the_api_key():
    response = client().post("/analyze", json={"url": "https://youtu.be/GaSykAff_uM"})

    assert response.status_code == 401


def test_analyze_returns_result_for_a_youtube_link():
    response = client().post(
        "/analyze", json={"url": "https://youtu.be/GaSykAff_uM"}, headers={"X-API-Key": "secret"})

    assert response.json() == {"videoId": "GaSykAff_uM", "segments": []}


def test_analyze_rejects_other_addresses():
    response = client().post(
        "/analyze", json={"url": "http://127.0.0.1/admin"}, headers={"X-API-Key": "secret"})

    assert response.status_code == 400
