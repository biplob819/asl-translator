"""Download ASL Alphabet dataset from Kaggle and extract it.

Usage:
    python training/download_dataset.py

Requires: kaggle.json credentials at ~/.kaggle/kaggle.json
Dataset: https://www.kaggle.com/datasets/grassknoted/asl-alphabet
"""

import os
import subprocess
import sys
from pathlib import Path

DATASET = "grassknoted/asl-alphabet"
DEST = Path(__file__).parent / "datasets" / "asl-alphabet"


def main() -> None:
    if (DEST / "asl_alphabet_train").exists():
        print(f"Dataset already exists at {DEST / 'asl_alphabet_train'}")
        print("Delete it first if you want to re-download.")
        return

    DEST.mkdir(parents=True, exist_ok=True)

    print(f"Downloading {DATASET} to {DEST}...")
    result = subprocess.run(
        [
            sys.executable, "-m", "kaggle", "datasets", "download",
            "-d", DATASET,
            "-p", str(DEST),
            "--unzip",
        ],
        capture_output=True,
        text=True,
    )

    if result.returncode != 0:
        print(f"Error: {result.stderr}")
        sys.exit(1)

    print(f"Dataset downloaded and extracted to {DEST}")

    # List what we got
    for item in sorted(DEST.iterdir()):
        if item.is_dir():
            count = sum(1 for _ in item.rglob("*.jpg")) + sum(1 for _ in item.rglob("*.png"))
            print(f"  {item.name}/  ({count} images)")
        else:
            print(f"  {item.name}")


if __name__ == "__main__":
    main()
