"""Train Random Forest classifier for ASL fingerspelling.

Reads landmarks CSV, trains RF, exports model + label map.

Usage:
    python training/train_fingerspelling.py

Output:
    models/fingerspelling_rf.joblib
    ml/label_maps/fingerspelling_label_map.json
"""

import json
import sys
import time
from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.metrics import classification_report

LANDMARKS_CSV = Path(__file__).parent / "datasets" / "asl_landmarks.csv"
MODEL_OUT = Path(__file__).parent.parent / "models" / "fingerspelling_rf.joblib"
LABEL_MAP_OUT = Path(__file__).parent.parent / "ml" / "label_maps" / "fingerspelling_label_map.json"


def load_data() -> tuple[np.ndarray, np.ndarray, list[str]]:
    """Load landmarks CSV, return X, y (encoded), and label list."""
    if not LANDMARKS_CSV.exists():
        print(f"Landmarks CSV not found at {LANDMARKS_CSV}")
        print("Run: python training/extract_landmarks.py first")
        sys.exit(1)

    # Read CSV manually (avoid pandas dependency)
    with open(LANDMARKS_CSV) as f:
        lines = f.readlines()

    header = lines[0].strip().split(",")
    data = [line.strip().split(",") for line in lines[1:] if line.strip()]

    labels = [row[0] for row in data]
    features = np.array([[float(v) for v in row[1:]] for row in data])

    # Encode labels
    unique_labels = sorted(set(labels))
    label_to_idx = {label: idx for idx, label in enumerate(unique_labels)}
    y = np.array([label_to_idx[label] for label in labels])

    print(f"Loaded {len(data)} samples, {len(unique_labels)} classes, {features.shape[1]} features")
    print(f"Classes: {unique_labels}")
    print(f"Samples per class: min={min(np.bincount(y))}, max={max(np.bincount(y))}")

    return features, y, unique_labels


def train() -> None:
    X, y, labels = load_data()

    # Stratified 80/20 split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"\nTrain: {len(X_train)}, Test: {len(X_test)}")

    # Train Random Forest
    print("\nTraining Random Forest (100 estimators)...")
    clf = RandomForestClassifier(
        n_estimators=100,
        random_state=42,
        n_jobs=-1,
        class_weight="balanced",
    )
    clf.fit(X_train, y_train)

    # Evaluate on test set
    y_pred = clf.predict(X_test)
    accuracy = np.mean(y_pred == y_test)
    print(f"\nTest accuracy: {accuracy:.4f} ({accuracy*100:.1f}%)")
    print(f"\nClassification report:")
    print(classification_report(y_test, y_pred, target_names=labels))

    # 5-fold cross-validation
    print("Running 5-fold cross-validation...")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(clf, X, y, cv=cv, n_jobs=-1)
    print(f"CV scores: {cv_scores}")
    print(f"CV mean: {cv_scores.mean():.4f} (+/- {cv_scores.std()*2:.4f})")

    # Export model
    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(clf, MODEL_OUT)
    print(f"\nModel saved to {MODEL_OUT}")

    # Export label map — MUST be regenerated every time model is retrained
    label_map = {str(idx): label for idx, label in enumerate(labels)}
    LABEL_MAP_OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(LABEL_MAP_OUT, "w") as f:
        json.dump(label_map, f, indent=2)
    print(f"Label map saved to {LABEL_MAP_OUT}")

    # Per-class accuracy check
    per_class = []
    for idx, label in enumerate(labels):
        mask = y_test == idx
        if mask.sum() > 0:
            class_acc = np.mean(y_pred[mask] == y_test[mask])
            per_class.append((label, class_acc))
            if class_acc < 0.80:
                print(f"  WARNING: {label} accuracy {class_acc:.2f} < 80% target")

    min_acc = min(acc for _, acc in per_class)
    print(f"\nMin per-class accuracy: {min_acc:.4f}")
    print(f"Overall accuracy: {accuracy:.4f}")

    if accuracy < 0.95:
        print(f"\nWARNING: Overall accuracy {accuracy:.4f} below 95% target")
    else:
        print(f"\nACCURACY TARGET MET: {accuracy:.4f} >= 95%")


if __name__ == "__main__":
    start = time.time()
    train()
    elapsed = time.time() - start
    print(f"\nTotal time: {elapsed:.1f}s")
