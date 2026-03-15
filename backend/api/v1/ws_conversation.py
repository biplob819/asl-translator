"""WebSocket endpoint for conversation mode.

Multiplexes fingerspelling + word recognition on a single persistent connection.
Tracks pause timing server-side for auto-punctuation.

Protocol:
    Client → { "type": "landmarks", "landmarks": [63 floats], "handedness": "right", "timestamp": "..." }
    Client → { "type": "sequence", "frames": [[225 floats] x 10], "timestamp": "..." }
    Client → { "type": "pause" }   (frontend detected a pause in signing)
    Server → { "type": "transcript", "action": "letter", "text": "H", "confidence": 0.97, "inference_ms": 4.2 }
    Server → { "type": "transcript", "action": "word", "text": "hello", "confidence": 0.85, "inference_ms": 12.3 }
    Server → { "type": "transcript", "action": "punctuation", "text": " " | ". " }
"""

import json
import logging
import math
import time

from typing import Literal

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field, field_validator

from ml.normalisation import normalise_hand_landmarks

logger = logging.getLogger(__name__)

router = APIRouter()

NUM_FRAMES = 10
NUM_FEATURES = 225

PAUSE_SPACE_MS = 1000    # 1s pause → space
PAUSE_PERIOD_MS = 2000   # 2s pause → period


class ConversationLandmarkMessage(BaseModel):
    type: Literal["landmarks"]
    landmarks: list[float]
    handedness: str = "right"
    timestamp: str = ""

    @field_validator("landmarks")
    @classmethod
    def check_landmarks(cls, v: list[float]) -> list[float]:
        if len(v) != 63:
            raise ValueError(f"Expected 63 landmarks, got {len(v)}")
        if not all(math.isfinite(x) for x in v):
            raise ValueError("Landmarks contain NaN or Infinity values")
        return v


class ConversationSequenceMessage(BaseModel):
    type: Literal["sequence"]
    frames: list[list[float]]
    timestamp: str = ""

    @field_validator("frames")
    @classmethod
    def check_frames(cls, v: list[list[float]]) -> list[list[float]]:
        if len(v) != NUM_FRAMES:
            raise ValueError(f"Expected {NUM_FRAMES} frames, got {len(v)}")
        for i, frame in enumerate(v):
            if len(frame) != NUM_FEATURES:
                raise ValueError(
                    f"Frame {i}: expected {NUM_FEATURES} features, got {len(frame)}"
                )
            if not all(math.isfinite(x) for x in frame):
                raise ValueError(f"Frame {i}: contains NaN or Infinity values")
        return v


@router.websocket("/ws/conversation")
async def ws_conversation(websocket: WebSocket) -> None:
    """Conversation mode — continuous recognition with auto-punctuation."""
    await websocket.accept()

    fs_classifier = websocket.app.state.fingerspelling_classifier
    word_classifier = websocket.app.state.word_classifier

    if not fs_classifier or not fs_classifier.is_loaded:
        await websocket.send_json({
            "type": "error",
            "message": "Fingerspelling model not loaded",
        })
        await websocket.close(code=1011)
        return

    last_activity_ms = time.time() * 1000
    punctuation_sent = False  # track whether we already sent punctuation for current pause

    try:
        while True:
            raw = await websocket.receive_text()
            now_ms = time.time() * 1000

            try:
                data = json.loads(raw)
            except json.JSONDecodeError as e:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Invalid JSON: {str(e)}",
                })
                continue

            msg_type = data.get("type", "")

            # Handle explicit pause signal from client
            if msg_type == "pause":
                gap_ms = now_ms - last_activity_ms
                if gap_ms >= PAUSE_PERIOD_MS and not punctuation_sent:
                    await websocket.send_json({
                        "type": "transcript",
                        "action": "punctuation",
                        "text": ". ",
                    })
                    punctuation_sent = True
                elif gap_ms >= PAUSE_SPACE_MS and not punctuation_sent:
                    await websocket.send_json({
                        "type": "transcript",
                        "action": "punctuation",
                        "text": " ",
                    })
                    punctuation_sent = True
                continue

            # Check for pause-based punctuation before processing new sign
            gap_ms = now_ms - last_activity_ms
            if gap_ms >= PAUSE_PERIOD_MS and not punctuation_sent:
                await websocket.send_json({
                    "type": "transcript",
                    "action": "punctuation",
                    "text": ". ",
                })
                punctuation_sent = True
            elif gap_ms >= PAUSE_SPACE_MS and not punctuation_sent:
                await websocket.send_json({
                    "type": "transcript",
                    "action": "punctuation",
                    "text": " ",
                })
                punctuation_sent = True

            # Fingerspelling message
            if msg_type == "landmarks":
                try:
                    msg = ConversationLandmarkMessage(**data)
                    normalised = normalise_hand_landmarks(msg.landmarks)
                    result = fs_classifier.predict(normalised)

                    await websocket.send_json({
                        "type": "transcript",
                        "action": "letter",
                        "text": result["sign"],
                        "confidence": result["confidence"],
                        "inference_ms": result["inference_ms"],
                    })
                    # Reset punctuation guard only after successful classification
                    last_activity_ms = now_ms
                    punctuation_sent = False
                except Exception as e:
                    logger.exception("Inference error in ws_conversation (fingerspelling)")
                    await websocket.send_json({
                        "type": "error",
                        "message": f"Fingerspelling error: {str(e)}",
                    })

            # Word sequence message
            elif msg_type == "sequence":
                if not word_classifier or not word_classifier.is_loaded:
                    await websocket.send_json({
                        "type": "error",
                        "message": "Word model not loaded",
                    })
                    continue

                try:
                    msg = ConversationSequenceMessage(**data)
                    result = word_classifier.predict(msg.frames)

                    await websocket.send_json({
                        "type": "transcript",
                        "action": "word",
                        "text": result["sign"],
                        "confidence": result["confidence"],
                        "inference_ms": result["inference_ms"],
                    })
                    # Reset punctuation guard only after successful classification
                    last_activity_ms = now_ms
                    punctuation_sent = False
                except Exception as e:
                    logger.exception("Inference error in ws_conversation (word)")
                    await websocket.send_json({
                        "type": "error",
                        "message": f"Word recognition error: {str(e)}",
                    })

            else:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Unknown message type: {msg_type}",
                })

    except WebSocketDisconnect:
        pass
