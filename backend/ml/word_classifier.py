"""Word/phrase classifier - loads ONNX LSTM model and runs inference.

Model and label map loaded once at app startup via lifespan.
"""

import json
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort


class WordClassifier:
    """ONNX-based LSTM classifier for ASL word recognition (250 signs)."""

    def __init__(self, model_path: str, label_map_path: str, norm_stats_path: str) -> None:
        self.model_path = Path(model_path)
        self.label_map_path = Path(label_map_path)
        self.norm_stats_path = Path(norm_stats_path)
        self.session: ort.InferenceSession | None = None
        self.label_map: dict[int, str] = {}
        self.mean: np.ndarray | None = None
        self.std: np.ndarray | None = None
        self.is_loaded = False

    def load(self) -> None:
        """Load ONNX model, label map, and normalisation stats."""
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model not found: {self.model_path}")
        if not self.label_map_path.exists():
            raise FileNotFoundError(f"Label map not found: {self.label_map_path}")
        if not self.norm_stats_path.exists():
            raise FileNotFoundError(f"Norm stats not found: {self.norm_stats_path}")

        # Load ONNX model
        self.session = ort.InferenceSession(
            str(self.model_path),
            providers=["CPUExecutionProvider"],
        )

        # Load label map
        with open(self.label_map_path) as f:
            raw = json.load(f)
        self.label_map = {int(k): v for k, v in raw.items()}

        # Load normalisation stats
        stats = np.load(self.norm_stats_path)
        self.mean = stats["mean"]
        self.std = stats["std"]

        self.is_loaded = True

    def predict(self, sequence: list[list[float]]) -> dict:
        """Run inference on a sequence of frames.

        Args:
            sequence: List of 10 frames, each frame is 225 floats
                      (75 landmarks x 3 coords: left_hand + pose + right_hand).

        Returns:
            Dict with sign, confidence, inference_ms.
        """
        if not self.is_loaded or self.session is None:
            raise RuntimeError("Model not loaded. Call load() first.")

        if len(sequence) != 10:
            raise ValueError(f"Expected 10 frames, got {len(sequence)}")

        for i, frame in enumerate(sequence):
            if len(frame) != 225:
                raise ValueError(f"Frame {i}: expected 225 features, got {len(frame)}")

        start = time.perf_counter()

        # Convert to numpy and normalise
        x = np.array(sequence, dtype=np.float32)  # (10, 225)
        x = (x - self.mean) / self.std
        x = x.reshape(1, 10, 225)  # (1, seq_len, features)

        # Run inference
        logits = self.session.run(["logits"], {"landmarks": x})[0]  # (1, 250)
        probabilities = _softmax(logits[0])
        predicted_idx = int(np.argmax(probabilities))
        confidence = float(probabilities[predicted_idx])
        sign = self.label_map.get(predicted_idx, "?")

        inference_ms = (time.perf_counter() - start) * 1000

        return {
            "sign": sign,
            "confidence": confidence,
            "inference_ms": round(inference_ms, 2),
        }


def _softmax(x: np.ndarray) -> np.ndarray:
    """Numerically stable softmax."""
    e = np.exp(x - x.max())
    return e / e.sum()
