"""Unified eval suite for both fingerspelling and word models.

Runs accuracy benchmarks, confusion matrix, and latency tracking.
Used by: API endpoints, pytest tests, CLI.

Usage (CLI):
    cd backend && python -m evals.eval_suite
    cd backend && python -m evals.eval_suite --accuracy-threshold 0.95
"""

import json
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

from core.config import BACKEND_DIR

GOLDEN_DIR = BACKEND_DIR / "evals" / "golden"


@dataclass
class EvalResult:
    """Structured eval output for a single model."""

    model_name: str
    accuracy: float = 0.0
    per_class_accuracy: dict[str, float] = field(default_factory=dict)
    confusion_matrix: list[list[int]] = field(default_factory=list)
    confusion_labels: list[str] = field(default_factory=list)
    latency_p50_ms: float = 0.0
    latency_p95_ms: float = 0.0
    latency_p99_ms: float = 0.0
    latency_mean_ms: float = 0.0
    sample_count: int = 0
    worst_class: str = ""
    worst_class_accuracy: float = 0.0

    def to_dict(self) -> dict:
        return {
            "model_name": self.model_name,
            "accuracy": round(self.accuracy, 4),
            "per_class_accuracy": {k: round(v, 4) for k, v in self.per_class_accuracy.items()},
            "confusion_matrix": self.confusion_matrix,
            "confusion_labels": self.confusion_labels,
            "latency_p50_ms": round(self.latency_p50_ms, 2),
            "latency_p95_ms": round(self.latency_p95_ms, 2),
            "latency_p99_ms": round(self.latency_p99_ms, 2),
            "latency_mean_ms": round(self.latency_mean_ms, 2),
            "sample_count": self.sample_count,
            "worst_class": self.worst_class,
            "worst_class_accuracy": round(self.worst_class_accuracy, 4),
        }


def _compute_confusion(true_labels: list[str], pred_labels: list[str], labels: list[str]) -> list[list[int]]:
    """NxN confusion matrix as nested list."""
    label_to_idx = {lbl: i for i, lbl in enumerate(labels)}
    n = len(labels)
    matrix = [[0] * n for _ in range(n)]
    for t, p in zip(true_labels, pred_labels):
        ti = label_to_idx.get(t)
        pi = label_to_idx.get(p)
        if ti is not None and pi is not None:
            matrix[ti][pi] += 1
    return matrix


def _per_class_accuracy(true_labels: list[str], pred_labels: list[str], labels: list[str]) -> dict[str, float]:
    """Per-class accuracy."""
    correct: dict[str, int] = {lbl: 0 for lbl in labels}
    total: dict[str, int] = {lbl: 0 for lbl in labels}
    for t, p in zip(true_labels, pred_labels):
        if t in total:
            total[t] += 1
            if t == p:
                correct[t] += 1
    return {lbl: (correct[lbl] / total[lbl] if total[lbl] > 0 else 0.0) for lbl in labels}


def eval_fingerspelling() -> EvalResult | None:
    """Evaluate the fingerspelling RF model on golden data.

    Returns None if golden data or model is missing.
    """
    golden_path = GOLDEN_DIR / "fingerspelling_golden.csv"
    model_path = BACKEND_DIR / "models" / "fingerspelling_rf.joblib"
    label_map_path = BACKEND_DIR / "ml" / "label_maps" / "fingerspelling_label_map.json"

    if not golden_path.exists() or not model_path.exists():
        return None

    # Import here to avoid circular deps at module level
    from ml.classifier import FingerspellingClassifier

    classifier = FingerspellingClassifier(
        model_path=str(model_path),
        label_map_path=str(label_map_path),
    )
    classifier.load()

    # Load golden data
    with open(golden_path) as f:
        lines = f.readlines()
    data = [line.strip().split(",") for line in lines[1:] if line.strip()]

    true_labels: list[str] = []
    pred_labels: list[str] = []
    latencies: list[float] = []

    for row in data:
        true_label = row[0]
        landmarks = [float(v) for v in row[1:]]
        result = classifier.predict(landmarks)
        true_labels.append(true_label)
        pred_labels.append(result["sign"])
        latencies.append(result["inference_ms"])

    labels = sorted(set(true_labels))
    per_class = _per_class_accuracy(true_labels, pred_labels, labels)
    worst_lbl = min(per_class, key=per_class.get) if per_class else ""

    lat = np.array(latencies) if latencies else np.array([0.0])

    return EvalResult(
        model_name="fingerspelling",
        accuracy=float(np.mean([t == p for t, p in zip(true_labels, pred_labels)])),
        per_class_accuracy=per_class,
        confusion_matrix=_compute_confusion(true_labels, pred_labels, labels),
        confusion_labels=labels,
        latency_p50_ms=float(np.percentile(lat, 50)),
        latency_p95_ms=float(np.percentile(lat, 95)),
        latency_p99_ms=float(np.percentile(lat, 99)),
        latency_mean_ms=float(np.mean(lat)),
        sample_count=len(data),
        worst_class=worst_lbl,
        worst_class_accuracy=per_class.get(worst_lbl, 0.0),
    )


def eval_word() -> EvalResult | None:
    """Evaluate the word LSTM model on golden data.

    Returns None if golden data or model is missing.
    """
    golden_path = GOLDEN_DIR / "word_golden.npz"
    model_path = BACKEND_DIR / "models" / "word_lstm.onnx"
    label_map_path = BACKEND_DIR / "ml" / "label_maps" / "word_label_map.json"
    norm_stats_path = BACKEND_DIR / "models" / "word_norm_stats.npz"

    if not golden_path.exists() or not model_path.exists():
        return None

    from ml.word_classifier import WordClassifier

    classifier = WordClassifier(
        model_path=str(model_path),
        label_map_path=str(label_map_path),
        norm_stats_path=str(norm_stats_path),
    )
    classifier.load()

    # Load golden data: sequences (N, 10, 225) and labels (N,)
    golden = np.load(golden_path)
    sequences = golden["sequences"]  # (N, 10, 225)
    labels_arr = golden["labels"]  # (N,) string labels

    true_labels: list[str] = []
    pred_labels: list[str] = []
    latencies: list[float] = []

    for i in range(len(sequences)):
        seq = sequences[i].tolist()  # list of 10 frames, each 225 floats
        result = classifier.predict(seq)
        true_labels.append(str(labels_arr[i]))
        pred_labels.append(result["sign"])
        latencies.append(result["inference_ms"])

    all_labels = sorted(set(true_labels))
    per_class = _per_class_accuracy(true_labels, pred_labels, all_labels)
    worst_lbl = min(per_class, key=per_class.get) if per_class else ""

    lat = np.array(latencies) if latencies else np.array([0.0])

    return EvalResult(
        model_name="word",
        accuracy=float(np.mean([t == p for t, p in zip(true_labels, pred_labels)])),
        per_class_accuracy=per_class,
        confusion_matrix=_compute_confusion(true_labels, pred_labels, all_labels),
        confusion_labels=all_labels,
        latency_p50_ms=float(np.percentile(lat, 50)),
        latency_p95_ms=float(np.percentile(lat, 95)),
        latency_p99_ms=float(np.percentile(lat, 99)),
        latency_mean_ms=float(np.mean(lat)),
        sample_count=len(sequences),
        worst_class=worst_lbl,
        worst_class_accuracy=per_class.get(worst_lbl, 0.0),
    )


def run_all() -> dict[str, EvalResult]:
    """Run eval for all available models. Skips models without golden data."""
    results: dict[str, EvalResult] = {}

    fs = eval_fingerspelling()
    if fs is not None:
        results["fingerspelling"] = fs

    word = eval_word()
    if word is not None:
        results["word"] = word

    return results


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Run ASL model eval suite")
    parser.add_argument("--accuracy-threshold", type=float, default=0.0,
                        help="Fail if any model accuracy is below this threshold")
    args = parser.parse_args()

    results = run_all()

    if not results:
        print("No golden data found — nothing to evaluate.")
        print(f"Expected at: {GOLDEN_DIR}")
        sys.exit(0)

    failed = False
    for name, result in results.items():
        print(f"\n{'='*50}")
        print(f"  {name.upper()} MODEL")
        print(f"{'='*50}")
        print(f"  Accuracy:     {result.accuracy:.4f} ({result.accuracy*100:.1f}%)")
        print(f"  Worst class:  {result.worst_class} ({result.worst_class_accuracy:.4f})")
        print(f"  Latency P50:  {result.latency_p50_ms:.2f}ms")
        print(f"  Latency P95:  {result.latency_p95_ms:.2f}ms")
        print(f"  Latency P99:  {result.latency_p99_ms:.2f}ms")
        print(f"  Samples:      {result.sample_count}")

        if args.accuracy_threshold > 0 and result.accuracy < args.accuracy_threshold:
            print(f"  FAIL: {result.accuracy:.4f} < {args.accuracy_threshold}")
            failed = True
        elif args.accuracy_threshold > 0:
            print(f"  PASS: {result.accuracy:.4f} >= {args.accuracy_threshold}")

    if failed:
        sys.exit(1)
    else:
        print(f"\nAll checks passed.")
