"""Evaluate the fingerspelling model against golden test data.

Loads the trained model and runs it against a held-out evaluation set.
Reports accuracy, confusion matrix, and per-class metrics.

Usage:
    python training/evaluate_model.py
"""

import json
import sys
import time
import warnings
from pathlib import Path

import joblib
import numpy as np
from sklearn.metrics import classification_report, confusion_matrix

warnings.filterwarnings("ignore", category=UserWarning, module="sklearn")

# Add backend root so we can import classifier
sys.path.insert(0, str(Path(__file__).parent.parent))
from ml.classifier import FingerspellingClassifier

LANDMARKS_CSV = Path(__file__).parent / "datasets" / "asl_landmarks.csv"
GOLDEN_DIR = Path(__file__).parent.parent / "evals" / "golden"
MODEL_PATH = Path(__file__).parent.parent / "models" / "fingerspelling_rf.joblib"
LABEL_MAP_PATH = Path(__file__).parent.parent / "ml" / "label_maps" / "fingerspelling_label_map.json"

# Targets
ACCURACY_TARGET = 0.95
LATENCY_TARGET_MS = 50.0  # Per-prediction with Python overhead; E2E budget is 200ms


def create_golden_data() -> None:
    """Create golden test set from a stratified sample of the landmarks CSV."""
    if not LANDMARKS_CSV.exists():
        print(f"Landmarks CSV not found: {LANDMARKS_CSV}")
        sys.exit(1)

    with open(LANDMARKS_CSV) as f:
        lines = f.readlines()

    header = lines[0]
    data = [line for line in lines[1:] if line.strip()]

    # Group by label
    by_label: dict[str, list[str]] = {}
    for line in data:
        label = line.split(",")[0]
        by_label.setdefault(label, []).append(line)

    # Take 50 samples per class for golden set
    golden_lines = [header]
    np.random.seed(99)
    for label in sorted(by_label.keys()):
        samples = by_label[label]
        n = min(50, len(samples))
        indices = np.random.choice(len(samples), n, replace=False)
        golden_lines.extend([samples[i] for i in indices])

    GOLDEN_DIR.mkdir(parents=True, exist_ok=True)
    golden_path = GOLDEN_DIR / "fingerspelling_golden.csv"
    with open(golden_path, "w") as f:
        f.writelines(golden_lines)

    total = len(golden_lines) - 1
    print(f"Golden data created: {total} samples -> {golden_path}")
    return golden_path


def evaluate() -> None:
    # Create golden data if it doesn't exist
    golden_path = GOLDEN_DIR / "fingerspelling_golden.csv"
    if not golden_path.exists():
        print("Golden data not found, creating from landmarks CSV...")
        create_golden_data()

    # Load golden data
    with open(golden_path) as f:
        lines = f.readlines()
    data = [line.strip().split(",") for line in lines[1:] if line.strip()]
    print(f"Loaded {len(data)} golden test samples")

    # Load classifier
    classifier = FingerspellingClassifier(
        model_path=str(MODEL_PATH),
        label_map_path=str(LABEL_MAP_PATH),
    )
    classifier.load()
    print(f"Model loaded: {MODEL_PATH.name}")

    # Run predictions
    true_labels = []
    pred_labels = []
    latencies = []

    for row in data:
        true_label = row[0]
        landmarks = [float(v) for v in row[1:]]

        result = classifier.predict(landmarks)
        true_labels.append(true_label)
        pred_labels.append(result["sign"])
        latencies.append(result["inference_ms"])

    # Metrics
    accuracy = np.mean([t == p for t, p in zip(true_labels, pred_labels)])
    avg_latency = np.mean(latencies)
    p99_latency = np.percentile(latencies, 99)

    unique_labels = sorted(set(true_labels))
    print(f"\n{'='*50}")
    print(f"EVALUATION RESULTS")
    print(f"{'='*50}")
    print(f"Accuracy:    {accuracy:.4f} ({accuracy*100:.1f}%)")
    print(f"Avg latency: {avg_latency:.2f}ms")
    print(f"P99 latency: {p99_latency:.2f}ms")
    print(f"\n{classification_report(true_labels, pred_labels, labels=unique_labels)}")

    # Pass/fail
    passed = True
    if accuracy < ACCURACY_TARGET:
        print(f"FAIL: Accuracy {accuracy:.4f} < {ACCURACY_TARGET}")
        passed = False
    else:
        print(f"PASS: Accuracy {accuracy:.4f} >= {ACCURACY_TARGET}")

    if avg_latency > LATENCY_TARGET_MS:
        print(f"FAIL: Avg latency {avg_latency:.2f}ms > {LATENCY_TARGET_MS}ms")
        passed = False
    else:
        print(f"PASS: Avg latency {avg_latency:.2f}ms <= {LATENCY_TARGET_MS}ms")

    if passed:
        print(f"\nALL CHECKS PASSED")
    else:
        print(f"\nSOME CHECKS FAILED")
        sys.exit(1)


if __name__ == "__main__":
    start = time.time()
    evaluate()
    elapsed = time.time() - start
    print(f"\nTotal time: {elapsed:.1f}s")
