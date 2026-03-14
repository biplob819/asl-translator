"""WebSocket word recognition tests (WW1-WW3).

Tests the /ws/predict-word endpoint with mock word classifier.
"""

import json

import pytest
from starlette.testclient import TestClient

from main import app


class MockWordClassifier:
    """Mock word classifier that always returns 'hello' with 0.85 confidence."""

    is_loaded = True

    def predict(self, sequence: list[list[float]]) -> dict:
        return {"sign": "hello", "confidence": 0.85, "inference_ms": 8.0}


class MockWordClassifierNotLoaded:
    """Mock word classifier that is not loaded."""

    is_loaded = False


@pytest.fixture(autouse=True)
def setup_mock_word_classifier():
    """Inject mock word classifier into app state."""
    app.state.word_classifier = MockWordClassifier()
    app.state.word_model_loaded = True
    # Also set fingerspelling state so app doesn't fail
    if not hasattr(app.state, "fingerspelling_classifier"):
        app.state.fingerspelling_classifier = None
        app.state.models_loaded = False
    yield
    app.state.word_classifier = None
    app.state.word_model_loaded = False


def valid_sequence() -> list[list[float]]:
    """Return a valid 10-frame sequence (each frame 225 floats)."""
    return [[0.01 * j for j in range(225)] for _ in range(10)]


class TestWSWord:
    """WW1-WW3: WebSocket word recognition endpoint tests."""

    def test_ww1_valid_sequence(self):
        """WW1: Send valid 10-frame sequence - prediction returned."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict-word") as ws:
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": valid_sequence(),
                "timestamp": "2026-03-14T00:00:00Z",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "prediction"
            assert data["sign"] == "hello"
            assert data["confidence"] == 0.85
            assert data["mode"] == "word"
            assert "inference_ms" in data

    def test_ww2_wrong_frame_count(self):
        """WW2: Send wrong number of frames - error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict-word") as ws:
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": [[0.0] * 225 for _ in range(5)],  # Should be 10
                "timestamp": "",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

    def test_ww3_wrong_feature_count(self):
        """WW3: Send wrong feature count per frame - error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict-word") as ws:
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": [[0.0] * 100 for _ in range(10)],  # Should be 225
                "timestamp": "",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

    def test_malformed_json(self):
        """Send malformed JSON - error, connection stays open."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict-word") as ws:
            ws.send_text("not json")
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

            # Connection should still be open
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": valid_sequence(),
                "timestamp": "",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "prediction"

    def test_model_not_loaded(self):
        """Connection closed when word model not loaded."""
        app.state.word_classifier = MockWordClassifierNotLoaded()
        client = TestClient(app)
        with client.websocket_connect("/ws/predict-word") as ws:
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"
            assert "not loaded" in data["message"]

    def test_rapid_fire(self):
        """Rapid fire 10 sequences - all processed."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict-word") as ws:
            for _ in range(10):
                ws.send_text(json.dumps({
                    "type": "sequence",
                    "frames": valid_sequence(),
                    "timestamp": "",
                }))

            for _ in range(10):
                data = json.loads(ws.receive_text())
                assert data["type"] == "prediction"
                assert data["sign"] == "hello"
