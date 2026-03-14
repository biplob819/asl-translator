"""WebSocket endpoint for word/phrase prediction.

Receives sequences of hand+pose landmarks (10 frames x 225 floats),
returns word predictions.

Protocol:
    Client -> { "type": "sequence", "frames": [[225 floats] x 10], "timestamp": "..." }
    Server -> { "type": "prediction", "sign": "hello", "confidence": 0.85, "mode": "word", "inference_ms": 12.3 }
"""

import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, field_validator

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

    try:
        while True:
            raw = await websocket.receive_text()

            try:
                data = json.loads(raw)
                msg = SequenceMessage(**data)
            except (json.JSONDecodeError, Exception) as e:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Invalid message: {str(e)}",
                })
                continue

            try:
                result = classifier.predict(msg.frames)

                await websocket.send_json({
                    "type": "prediction",
                    "sign": result["sign"],
                    "confidence": result["confidence"],
                    "mode": "word",
                    "inference_ms": result["inference_ms"],
                })

            except Exception as e:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Inference error: {str(e)}",
                })

    except WebSocketDisconnect:
        pass
