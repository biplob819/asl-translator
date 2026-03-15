"""Landmark normalisation for hand gesture classification.

Centres landmarks on the wrist (landmark 0) and scales by the bounding-box
diagonal so that hand position, size and distance from camera are removed.

IMPORTANT: This exact algorithm must be mirrored in frontend/src/lib/landmarks.ts.
If you change this function, update the TypeScript version and re-run tests.
"""

import numpy as np


def normalise_hand_landmarks(landmarks: list[float]) -> list[float]:
    """Normalise 21 hand landmarks (63 floats) for classification.

    1. Reshape to (21, 3)
    2. Centre on wrist (landmark 0 becomes origin)
    3. Scale by bounding-box diagonal (removes size variance)

    Args:
        landmarks: Flat list of 63 floats (21 landmarks × 3 coords).

    Returns:
        Flat list of 63 normalised floats.

    Raises:
        ValueError: If landmarks length is not 63.
    """
    if len(landmarks) != 63:
        raise ValueError(f"Expected 63 landmark values, got {len(landmarks)}")

    coords = np.array(landmarks, dtype=np.float64).reshape(21, 3)

    # Centre on wrist (landmark 0)
    wrist = coords[0].copy()
    coords = coords - wrist

    # Scale by bounding-box diagonal
    bbox_min = coords.min(axis=0)
    bbox_max = coords.max(axis=0)
    bbox_diag = float(np.linalg.norm(bbox_max - bbox_min))

    if np.isfinite(bbox_diag) and bbox_diag > 0:
        coords = coords / bbox_diag

    return coords.flatten().tolist()
