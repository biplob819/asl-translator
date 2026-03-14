"""WebSocket endpoint for fingerspelling prediction.

Receives normalised hand landmarks, returns letter predictions.

Protocol:
    Client → { "type": "landmarks", "landmarks": [63 floats], "handedness": "right", "timestamp": "..." }
    Server → { "type": "prediction", "sign": "H", "confidence": 0.97, "mode": "fingerspelling", "inference_ms": 4.2 }
"""

import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, field_validator

from ml.normalisation import normalise_hand_landmarks

router = APIRouter()


class LandmarkMessage(BaseModel):
    """Validated incoming landmark message."""
    type: str
    landmarks: list[float]
    handedness: str = "right"
    timestamp: str = ""

    @field_validator("landmarks")
    @classmethod
    def check_length(cls, v: list[float]) -> list[float]:
        if len(v) != 63:
            raise ValueError(f"Expected 63 landmarks, got {len(v)}")
        return v

    @field_validator("type")
    @classmethod
    def check_type(cls, v: str) -> str:
        if v != "landmarks":
            raise ValueError(f"Expected type 'landmarks', got '{v}'")
        return v


@router.websocket("/ws/predict")
async def ws_predict(websocket: WebSocket) -> None:
    """Fingerspelling WebSocket — receives landmarks, returns predictions."""
    await websocket.accept()

    # Get classifier from app state (loaded at startup)
    classifier = websocket.app.state.fingerspelling_classifier

    if not classifier or not classifier.is_loaded:
        await websocket.send_json({
            "type": "error",
            "message": "Fingerspelling model not loaded",
        })
        await websocket.close(code=1011)
        return

    try:
        while True:
            raw = await websocket.receive_text()

            try:
                data = json.loads(raw)
                msg = LandmarkMessage(**data)
            except (json.JSONDecodeError, Exception) as e:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Invalid message: {str(e)}",
                })
                continue

            try:
                # Normalise landmarks (same function as training)
                normalised = normalise_hand_landmarks(msg.landmarks)

                # Run classifier
                result = classifier.predict(normalised)

                await websocket.send_json({
                    "type": "prediction",
                    "sign": result["sign"],
                    "confidence": result["confidence"],
                    "mode": "fingerspelling",
                    "inference_ms": result["inference_ms"],
                })

            except Exception as e:
                await websocket.send_json({
                    "type": "error",
                    "message": f"Inference error: {str(e)}",
                })

    except WebSocketDisconnect:
        pass
