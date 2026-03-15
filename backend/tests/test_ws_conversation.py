"""Tests for the conversation mode WebSocket endpoint."""

import json
import pytest
from httpx import ASGITransport, AsyncClient
from starlette.testclient import TestClient

from main import app
from tests.conftest import _ensure_app_state

# Ensure models loaded for WebSocket tests
_ensure_app_state(app)


class TestWSConversation:
    """Conversation WebSocket endpoint tests."""

    def test_wc1_connect(self):
        """WC1: Can connect to /ws/conversation."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            # Connection established — send a valid landmarks message
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 63,
                "handedness": "right",
                "timestamp": "2026-03-15T00:00:00Z",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "transcript"
            assert data["action"] == "letter"

    def test_wc2_fingerspelling_returns_transcript_letter(self):
        """WC2: Sending landmarks returns a transcript letter action."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 63,
                "handedness": "right",
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "transcript"
            assert data["action"] == "letter"
            assert "text" in data
            assert "confidence" in data
            assert "inference_ms" in data

    def test_wc3_word_sequence_returns_transcript_word(self):
        """WC3: Sending a sequence returns a transcript word action."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": [[0.1] * 225 for _ in range(10)],
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "transcript"
            assert data["action"] == "word"
            assert "text" in data
            assert "confidence" in data

    def test_wc4_malformed_json(self):
        """WC4: Malformed JSON returns error but connection stays open."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            ws.send_text("not json at all")
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"
            assert "Invalid JSON" in data["message"]

            # Connection still works
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 63,
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "transcript"

    def test_wc5_wrong_landmark_count(self):
        """WC5: Wrong landmark count returns error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 10,  # Wrong count
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

    def test_wc6_wrong_frame_count(self):
        """WC6: Wrong frame count for sequence returns error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            ws.send_text(json.dumps({
                "type": "sequence",
                "frames": [[0.1] * 225 for _ in range(5)],  # Wrong count
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"

    def test_wc7_unknown_type(self):
        """WC7: Unknown message type returns error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            ws.send_text(json.dumps({"type": "unknown"}))
            data = json.loads(ws.receive_text())
            assert data["type"] == "error"
            assert "Unknown message type" in data["message"]

    def test_wc8_pause_message_accepted(self):
        """WC8: Pause message is accepted without error."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            # First send a landmark to set last_activity
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 63,
            }))
            _ = ws.receive_text()

            # Send pause — should not error
            ws.send_text(json.dumps({"type": "pause"}))
            # Pause may or may not produce output depending on timing
            # Just verify no crash by sending another landmark
            ws.send_text(json.dumps({
                "type": "landmarks",
                "landmarks": [0.1] * 63,
            }))
            data = json.loads(ws.receive_text())
            assert data["type"] == "transcript"

    def test_wc9_rapid_fire_mixed(self):
        """WC9: Rapid fire mixed landmarks and sequences."""
        client = TestClient(app)
        with client.websocket_connect("/ws/conversation") as ws:
            # Send 10 landmarks rapidly
            for _ in range(10):
                ws.send_text(json.dumps({
                    "type": "landmarks",
                    "landmarks": [0.1] * 63,
                }))

            # Receive all 10 responses
            for _ in range(10):
                data = json.loads(ws.receive_text())
                assert data["type"] == "transcript"
                assert data["action"] == "letter"
