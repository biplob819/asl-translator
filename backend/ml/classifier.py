"""Fingerspelling classifier — loads RF model and runs inference.

Model and label map loaded once at app startup via lifespan.
"""

import json
import time
from pathlib import Path

import joblib
import numpy as np

from ml.normalisation import normalise_hand_landmarks


class FingerspellingClassifier:
    """Random Forest classifier for ASL fingerspelling (A–Z)."""

    def __init__(self, model_path: str, label_map_path: str) -> None:
        self.model_path = Path(model_path)
        self.label_map_path = Path(label_map_path)
        self.model = None
        self.label_map: dict[int, str] = {}
        self.is_loaded = False

    def load(self) -> None:
        """Load model and label map from disk."""
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model not found: {self.model_path}")
        if not self.label_map_path.exists():
            raise FileNotFoundError(f"Label map not found: {self.label_map_path}")

        self.model = joblib.load(self.model_path)

        with open(self.label_map_path) as f:
            raw = json.load(f)
        self.label_map = {int(k): v for k, v in raw.items()}

        self.is_loaded = True

    def predict(self, landmarks: list[float]) -> dict:
        """Run inference on normalised 63-float landmark vector.

        Returns dict with sign, confidence, inference_ms.
        """
        if not self.is_loaded or self.model is None:
            raise RuntimeError("Model not loaded. Call load() first.")

        if len(landmarks) != 63:
            raise ValueError(f"Expected 63 features, got {len(landmarks)}")

        start = time.perf_counter()

        features = np.array(landmarks).reshape(1, -1)
        probabilities = self.model.predict_proba(features)[0]
        predicted_idx = int(np.argmax(probabilities))
        confidence = float(probabilities[predicted_idx])
        sign = self.label_map.get(predicted_idx, "?")

        inference_ms = (time.perf_counter() - start) * 1000

        return {
            "sign": sign,
            "confidence": confidence,
            "inference_ms": round(inference_ms, 2),
        }
