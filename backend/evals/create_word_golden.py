"""Generate word model golden test data from the PopSign dataset.

Extracts a stratified sample (5 per class) for eval.
Requires the gislr-mean-agg dataset to be present.

Usage:
    cd backend && python -m evals.create_word_golden
"""

import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np

DATASET_ZIP = Path(__file__).parent.parent / "training" / "datasets" / "popsign" / "gislr-mean-agg.zip"
SIGN_MAP = Path(__file__).parent.parent / "training" / "datasets" / "popsign" / "sign_to_prediction_index_map.json"
GOLDEN_OUT = Path(__file__).parent / "golden" / "word_golden.npz"

HAND_POSE_START = 39
NUM_FEATURES = 225
NUM_FRAMES = 10
SAMPLES_PER_CLASS = 5


def main() -> None:
    extracted_dir = DATASET_ZIP.parent / "gislr-mean-agg"

    if (extracted_dir / "X.npy").exists():
        X_full = np.load(str(extracted_dir / "X.npy"))
        y_onehot = np.load(str(extracted_dir / "y.npy"))
    elif DATASET_ZIP.exists():
        z = zipfile.ZipFile(DATASET_ZIP)
        with z.open("X.npy") as f:
            X_full = np.load(io.BytesIO(f.read()))
        with z.open("y.npy") as f:
            y_onehot = np.load(io.BytesIO(f.read()))
    else:
        print(f"Dataset not found: {DATASET_ZIP}")
        print("Download it first via the training pipeline.")
        sys.exit(1)

    # Select hand+pose landmarks, flatten
    X = X_full[:, :, HAND_POSE_START:, :].reshape(-1, NUM_FRAMES, NUM_FEATURES)
    y = np.argmax(y_onehot, axis=1)
    X = np.nan_to_num(X, nan=0.0)

    # Build label map
    if SIGN_MAP.exists():
        with open(SIGN_MAP) as f:
            sign_map = json.load(f)
        label_map = {int(v): k for k, v in sign_map.items()}
    else:
        label_map = {i: str(i) for i in range(250)}

    # Stratified sample: SAMPLES_PER_CLASS per class
    rng = np.random.RandomState(99)
    golden_indices = []
    for cls in sorted(np.unique(y)):
        cls_indices = np.where(y == cls)[0]
        n = min(SAMPLES_PER_CLASS, len(cls_indices))
        chosen = rng.choice(cls_indices, n, replace=False)
        golden_indices.extend(chosen)

    golden_indices = np.array(golden_indices)
    golden_X = X[golden_indices]  # (N, 10, 225)
    golden_labels = np.array([label_map.get(int(y[i]), str(y[i])) for i in golden_indices])

    GOLDEN_OUT.parent.mkdir(parents=True, exist_ok=True)
    np.savez(GOLDEN_OUT, sequences=golden_X, labels=golden_labels)

    print(f"Word golden data created: {len(golden_indices)} samples ({SAMPLES_PER_CLASS}/class)")
    print(f"Saved to: {GOLDEN_OUT}")


if __name__ == "__main__":
    main()
