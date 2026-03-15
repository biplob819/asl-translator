"""WebSocket endpoint for word/phrase prediction.

Receives sequences of hand+pose landmarks (10 frames x 225 floats),
returns word predictions.

Protocol:
    Client -> { "type": "sequence", "frames": [[225 floats] x 10], "timestamp": "..." }
    Server -> { "type": "prediction", "sign": "hello", "confidence": 0.85, "mode": "word", "inference_ms": 12.3 }
"""

import json
import logging
import math

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, field_validator

logger = logging.getLogger(__name__)

router = APIRouter()

NUM_FRAMES = 10
NUM_FEATURES = 225  # 75 landmarks x 3 coords


class SequenceMessage(BaseModel):
    """Validated incoming landmark sequence message."""
    type: str
    frames: list[list[float]]
    timestamp: str = ""

    @field_validator("type")
    @classmethod
    def check_type(cls, v: str) -> str:
        if v != "sequence":
            raise ValueError(f"Expected type 'sequence', got '{v}'")
        return v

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


@router.websocket("/ws/predict-word")
async def ws_predict_word(websocket: WebSocket) -> None:
    """Word recognition WebSocket - receives landmark sequences, returns predictions."""
    await websocket.accept()

    classifier = websocket.app.state.word_classifier

    if not classifier or not classifier.is_loaded:
        await websocket.send_json({
            "type": "error",
            "message": "Word model not loaded",
        })
        await websocket.close(code=1011)
        return

    _last_input_hash: int | None = None
    _last_result: dict | None = None

    try:
        while True:
            raw = await websocket.receive_text()

            try:
                data = json.loads(raw)
                msg = SequenceMessage(**data)
            except (json.JSONDecodeError, ValueError, KeyError) as e:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Invalid message: {str(e)}",
                })
                continue

            try:
                # Cache: skip inference if input is identical
                input_hash = hash(tuple(x for frame in msg.frames for x in frame))
                if input_hash == _last_input_hash and _last_result is not None:
                    await websocket.send_json({
                        "type": "prediction",
                        **_last_result,
                        "mode": "word",
                    })
                    continue

                result = classifier.predict(msg.frames)
                _last_input_hash = input_hash
                _last_result = {"sign": result["sign"], "confidence": result["confidence"], "inference_ms": result["inference_ms"]}

                await websocket.send_json({
                    "type": "prediction",
                    "sign": result["sign"],
                    "confidence": result["confidence"],
                    "mode": "word",
                    "inference_ms": result["inference_ms"],
                })

            except Exception as e:
                logger.exception("Inference error in ws_predict_word")
                await websocket.send_json({
                    "type": "error",
                    "message": f"Inference error: {str(e)}",
                })

    except WebSocketDisconnect:
        pass
