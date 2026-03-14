"""WebSocket fingerspelling tests (WF1–WF6).

Tests the /ws/predict endpoint with mock classifier.
"""

import json

import pytest
from httpx import ASGITransport, AsyncClient
from starlette.testclient import TestClient

from main import app


class MockClassifier:
    """Mock classifier that always returns 'A' with 0.95 confidence."""

    is_loaded = True

    def predict(self, landmarks: list[float]) -> dict:
        return {"sign": "A", "confidence": 0.95, "inference_ms": 1.5}


class MockClassifierNotLoaded:
    """Mock classifier that is not loaded."""

    is_loaded = False


@pytest.fixture(autouse=True)
def setup_mock_classifier():
    """Inject mock classifier into app state."""
    app.state.fingerspelling_classifier = MockClassifier()
    app.state.models_loaded = True
    yield
    app.state.fingerspelling_classifier = None
    app.state.models_loaded = False


def valid_landmarks() -> list[float]:
    """Return a valid 63-float landmark array."""
    return [0.1 * i for i in range(63)]


class TestWSFingerSpelling:
    """WF1–WF6: WebSocket fingerspelling endpoint tests."""

    def test_wf1_connect(self):
        """WF1: Connect to /ws/predict — accepted."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            # Connection should succeed — send a message to verify
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": valid_landmarks(),
                "handedness": "right",
                "timestamp": "2026-03-14T00:00:00Z",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "prediction"

    def test_wf2_valid_landmarks(self):
        """WF2: Send valid landmarks (63 floats) — prediction returned."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": valid_landmarks(),
                "handedness": "right",
                "timestamp": "2026-03-14T00:00:00Z",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "prediction"
            assert data["sign"] == "A"
            assert data["confidence"] == 0.95
            assert data["mode"] == "fingerspelling"
            assert "inference_ms" in data

    def test_wf3_malformed_json(self):
        """WF3: Send malformed JSON — error, connection stays open."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            ws.send_text("not json at all")
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"
            assert "Invalid message" in data["message"]

            # Connection should still be open — send valid message
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": valid_landmarks(),
                "handedness": "right",
                "timestamp": "",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "prediction"

    def test_wf4_empty_landmarks(self):
        """WF4: Send empty landmarks — error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [],
                "handedness": "right",
                "timestamp": "",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

    def test_wf5_wrong_dimensionality(self):
        """WF5: Send wrong number of landmarks — error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 42,  # Should be 63
                "handedness": "right",
                "timestamp": "",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

    def test_wf6_rapid_fire(self):
        """WF6: Rapid fire 30 messages — all processed, no crashes."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            for _ in range(30):
                ws.send_text(json.dumps({
                    "type": "landmarks",
                    "landmarks": valid_landmarks(),
                    "handedness": "right",
                    "timestamp": "",
                }))

            for _ in range(30):
                data = json.loads(ws.receive_text())
                assert data["type"] == "prediction"
                assert data["sign"] == "A"

    def test_model_not_loaded(self):
        """Connection closed when model not loaded."""
        app.state.fingerspelling_classifier = MockClassifierNotLoaded()
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"
            assert "not loaded" in data["message"]
