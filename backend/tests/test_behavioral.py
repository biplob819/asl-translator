"""Behavioral tests — simulate real user flows end-to-end.

These tests verify that multiple components work together correctly.
"""

import json
import pytest
from httpx import ASGITransport, AsyncClient
from starlette.testclient import TestClient

from main import app
from tests.conftest import _ensure_app_state

_ensure_app_state(app)


class TestFingerspellingFlow:
    """Simulate a user fingerspelling 'HELLO'."""

    def test_full_fingerspelling_flow(self):
        """Send 5 different landmark vectors and verify predictions return."""
        client = TestClient(app)
        predictions = []

        with client.websocket_connect("/ws/predict") as ws:
            for i in range(5):
                # Slightly different landmarks each time
                landmarks = [0.1 + i * 0.01] * 63
                ws.send_text(json.dumps({
                    "type": "landmarks",
                    "landmarks": landmarks,
                    "handedness": "right",
                }))
                data = json.loads(ws.receive_text())
                assert data["type"] == "prediction"
                assert data["mode"] == "fingerspelling"
                assert 0.0 <= data["confidence"] <= 1.0
                predictions.append(data["sign"])

        # All 5 predictions should be returned
        assert len(predictions) == 5


class TestWordRecognitionFlow:
    """Simulate a user signing a word."""

    def test_full_word_flow(self):
        """Send a 10-frame sequence and verify word prediction."""
        client = TestClient(app)

        with client.websocket_connect("/ws/predict-word") as ws:
            frames = [[0.1] * 225 for _ in range(10)]
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": frames,
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "prediction"
            assert data["mode"] == "word"
            assert isinstance(data["sign"], str)
            assert 0.0 <= data["confidence"] <= 1.0


class TestConversationFlow:
    """Simulate a conversation mode session."""

    def test_mixed_conversation_flow(self):
        """Send a mix of landmarks and sequences in conversation mode."""
        client = TestClient(app)
        results = []

        with client.websocket_connect("/ws/conversation") as ws:
            # Fingerspelling phase
            for _ in range(3):
                ws.send_text(json.dumps({
                    "type": "landmarks",
                    "landmarks": [0.1] * 63,
                }))
                data = json.loads(ws.receive_text())
                assert data["type"] == "transcript"
                assert data["action"] == "letter"
                results.append(data)

            # Word phase
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": [[0.1] * 225 for _ in range(10)],
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "transcript"
            assert data["action"] == "word"
            results.append(data)

        # Received 4 results (3 letters + 1 word)
        assert len(results) == 4


class TestSettingsHistoryFlow:
    """Simulate settings update and history save flow."""

    @pytest.mark.anyio
    async def test_settings_persist_and_history_saves(self):
        """Update settings, verify they persist, save history entry."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            # Update confidence threshold
            resp = await client.put(
                "/api/v1/settings",
                json={"settings": [{"key": "confidence_threshold", "value": "0.90"}]},
            )
            assert resp.status_code == 200

            # Verify it persisted
            resp = await client.get("/api/v1/settings")
            settings = {s["key"]: s["value"] for s in resp.json()["settings"]}
            assert settings["confidence_threshold"] == "0.90"

            # Save a history entry
            resp = await client.post(
                "/api/v1/history",
                json={
                    "text": "HELLO WORLD",
                    "mode": "fingerspelling",
                    "confidence_avg": 0.95,
                    "signs_count": 10,
                },
            )
            assert resp.status_code in (200, 201)

            # Verify history
            resp = await client.get("/api/v1/history")
            history = resp.json()["history"]
            assert any(h["text"] == "HELLO WORLD" for h in history)


class TestLanguageSwitchFlow:
    """Simulate language switching."""

    @pytest.mark.anyio
    async def test_language_list_and_switch(self):
        """List languages, switch to ASL, verify health."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            # List languages
            resp = await client.get("/api/v1/languages")
            assert resp.status_code == 200
            assert resp.json()["active"] == "asl"

            # Switch to ASL (already active — should succeed)
            resp = await client.post(
                "/api/v1/languages/switch",
                json={"code": "asl"},
            )
            assert resp.status_code == 200
            assert resp.json()["fingerspelling_loaded"] is True

            # Health check still OK
            resp = await client.get("/api/v1/health")
            assert resp.status_code == 200
            assert resp.json()["models_loaded"] is True


class TestErrorRecovery:
    """Test that errors don't break the connection or app state."""

    def test_ws_recovers_from_bad_messages(self):
        """WebSocket recovers from multiple bad messages."""
        client = TestClient(app)
        with client.websocket_connect("/ws/predict") as ws:
            # Send 3 bad messages
            for _ in range(3):
                ws.send_text("bad")
                data = json.loads(ws.receive_text())
                assert data["type"] == "error"

            # Then send a valid one
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 63,
                "handedness": "right",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "prediction"

    def test_conversation_ws_recovers_from_errors(self):
        """Conversation WS recovers from errors."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            # Bad message
            ws.send_text(json.dumps({"type": "landmarks", "landmarks": []}))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

            # Good message
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 63,
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "transcript"
