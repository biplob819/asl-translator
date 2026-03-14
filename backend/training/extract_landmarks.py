"""Extract hand landmarks from ASL Alphabet images using MediaPipe.

Reads images from training/datasets/asl-alphabet/asl_alphabet_train/asl_alphabet_train/,
runs MediaPipe HandLandmarker on each, and saves a CSV of 63 normalised floats + label.

Usage:
    python training/extract_landmarks.py                 # default: 1000 per class
    python training/extract_landmarks.py --max-per-class 500
    python training/extract_landmarks.py --max-per-class 0   # all images

Output: training/datasets/asl_landmarks.csv
"""

import argparse
import csv
import random
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np

# Add backend root to path so we can import ml.normalisation
sys.path.insert(0, str(Path(__file__).parent.parent))
from ml.normalisation import normalise_hand_landmarks

import mediapipe as mp
from mediapipe.tasks.python.vision import HandLandmarker, HandLandmarkerOptions
from mediapipe.tasks.python import BaseOptions

DATASET_DIR = Path(__file__).parent / "datasets" / "asl-alphabet" / "asl_alphabet_train" / "asl_alphabet_train"
OUTPUT_CSV = Path(__file__).parent / "datasets" / "asl_landmarks.csv"
MODEL_PATH = Path(__file__).parent / "hand_landmarker.task"

# Classes to skip (not fingerspelling letters)
SKIP_CLASSES = {"del", "nothing", "space"}

MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task"


def download_model() -> Path:
    """Download MediaPipe hand landmarker model if not present."""
    if MODEL_PATH.exists():
        return MODEL_PATH
    print(f"Downloading hand landmarker model...")
    urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
    print("Model downloaded.")
    return MODEL_PATH


def extract(max_per_class: int = 1000) -> None:
    if not DATASET_DIR.exists():
        print(f"Dataset not found at {DATASET_DIR}")
        print("Run: python training/download_dataset.py first")
        sys.exit(1)

    model_path = download_model()

    # Init MediaPipe HandLandmarker (Tasks API)
    options = HandLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(model_path)),
        num_hands=1,
        min_hand_detection_confidence=0.5,
        min_hand_presence_confidence=0.5,
    )
    landmarker = HandLandmarker.create_from_options(options)

    # Collect all class directories
    label_dirs = sorted(
        [d for d in DATASET_DIR.iterdir() if d.is_dir() and d.name.lower() not in SKIP_CLASSES]
    )

    limit_msg = f" (max {max_per_class}/class)" if max_per_class > 0 else " (all images)"
    print(f"Found {len(label_dirs)} classes{limit_msg}", flush=True)

    rows: list[list] = []
    stats = {"total": 0, "detected": 0, "skipped": 0}

    for cls_idx, label_dir in enumerate(label_dirs, 1):
        label = label_dir.name.upper()
        images = sorted(label_dir.glob("*.jpg")) + sorted(label_dir.glob("*.png"))

        # Sample if limit set
        if max_per_class > 0 and len(images) > max_per_class:
            random.seed(42)  # Reproducible sampling
            images = random.sample(images, max_per_class)

        detected_count = 0

        for img_idx, img_path in enumerate(images):
            stats["total"] += 1

            try:
                mp_image = mp.Image.create_from_file(str(img_path))
                result = landmarker.detect(mp_image)
            except Exception:
                stats["skipped"] += 1
                continue

            if not result.hand_landmarks:
                stats["skipped"] += 1
                continue

            # Take first hand, flatten to 63 floats
            hand = result.hand_landmarks[0]
            raw_landmarks = []
            for lm in hand:
                raw_landmarks.extend([lm.x, lm.y, lm.z])

            # Normalise using the SAME function as inference
            normalised = normalise_hand_landmarks(raw_landmarks)

            rows.append([label] + normalised)
            stats["detected"] += 1
            detected_count += 1

        pct = (detected_count / len(images) * 100) if images else 0
        print(f"  [{cls_idx}/{len(label_dirs)}] {label}: {detected_count}/{len(images)} ({pct:.0f}%)", flush=True)

    landmarker.close()

    # Write CSV
    header = ["label"] + [f"lm_{i}" for i in range(63)]
    OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)

    with open(OUTPUT_CSV, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(header)
        writer.writerows(rows)

    detection_rate = stats["detected"] / stats["total"] * 100 if stats["total"] > 0 else 0
    print(f"\nExtraction complete:", flush=True)
    print(f"  Total images processed: {stats['total']}")
    print(f"  Hands detected: {stats['detected']} ({detection_rate:.1f}%)")
    print(f"  Skipped (no hand): {stats['skipped']}")
    print(f"  Output: {OUTPUT_CSV}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract hand landmarks from ASL images")
    parser.add_argument("--max-per-class", type=int, default=1000,
                        help="Max images per class (0 = all, default: 1000)")
    args = parser.parse_args()

    start = time.time()
    extract(max_per_class=args.max_per_class)
    elapsed = time.time() - start
    print(f"  Time: {elapsed:.1f}s")
