"""Train Bidirectional LSTM for ASL word/phrase recognition.

Loads the gislr-mean-agg dataset (10 mean frames x 114 landmarks x 3 coords),
selects 75 hand+pose landmarks (indices 39-113, dropping face),
trains a BiLSTM with attention, and exports to ONNX.

Usage:
    python training/train_word_lstm.py

Output:
    models/word_lstm.onnx
    ml/label_maps/word_label_map.json
"""

import io
import json
import sys
import time
import zipfile
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

DATASET_ZIP = Path(__file__).parent / "datasets" / "popsign" / "gislr-mean-agg.zip"
SIGN_MAP = Path(__file__).parent / "datasets" / "popsign" / "sign_to_prediction_index_map.json"
MODEL_OUT = Path(__file__).parent.parent / "models" / "word_lstm.onnx"
LABEL_MAP_OUT = Path(__file__).parent.parent / "ml" / "label_maps" / "word_label_map.json"

# Landmark indices: 0-38 = face (skip), 39-59 = left hand, 60-92 = pose, 93-113 = right hand
HAND_POSE_START = 39  # First non-face landmark
NUM_LANDMARKS = 75  # 21 left_hand + 33 pose + 21 right_hand
NUM_FEATURES = NUM_LANDMARKS * 3  # 225
NUM_FRAMES = 10
NUM_CLASSES = 250
BATCH_SIZE = 256
EPOCHS = 60
LR = 1e-3
HIDDEN_SIZE = 128
NUM_LAYERS = 2
DROPOUT = 0.3
PATIENCE = 10  # Early stopping patience


class Attention(nn.Module):
    """Additive attention over LSTM time steps."""

    def __init__(self, hidden_size: int) -> None:
        super().__init__()
        self.attn = nn.Linear(hidden_size * 2, 1)  # *2 for bidirectional

    def forward(self, lstm_output: torch.Tensor) -> torch.Tensor:
        # lstm_output: (batch, seq_len, hidden*2)
        weights = torch.softmax(self.attn(lstm_output), dim=1)  # (batch, seq_len, 1)
        context = (lstm_output * weights).sum(dim=1)  # (batch, hidden*2)
        return context


class WordLSTM(nn.Module):
    """Bidirectional LSTM with attention for ASL word recognition."""

    def __init__(
        self,
        input_size: int = NUM_FEATURES,
        hidden_size: int = HIDDEN_SIZE,
        num_layers: int = NUM_LAYERS,
        num_classes: int = NUM_CLASSES,
        dropout: float = DROPOUT,
    ) -> None:
        super().__init__()
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
            bidirectional=True,
            dropout=dropout if num_layers > 1 else 0.0,
        )
        self.attention = Attention(hidden_size)
        self.dropout = nn.Dropout(dropout)
        self.fc = nn.Linear(hidden_size * 2, num_classes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (batch, seq_len, features)
        lstm_out, _ = self.lstm(x)  # (batch, seq_len, hidden*2)
        context = self.attention(lstm_out)  # (batch, hidden*2)
        context = self.dropout(context)
        logits = self.fc(context)  # (batch, num_classes)
        return logits


def load_data() -> tuple[np.ndarray, np.ndarray, dict[int, str]]:
    """Load dataset, select hand+pose landmarks, return X, y, label_map."""
    # Prefer extracted files over zip (more memory efficient)
    extracted_dir = DATASET_ZIP.parent / "gislr-mean-agg"
    if (extracted_dir / "X.npy").exists():
        print("Loading dataset from extracted files...", flush=True)
        X_full = np.load(str(extracted_dir / "X.npy"))
        y_onehot = np.load(str(extracted_dir / "y.npy"))
    elif DATASET_ZIP.exists():
        print("Loading dataset from zip...", flush=True)
        z = zipfile.ZipFile(DATASET_ZIP)
        with z.open("X.npy") as f:
            X_full = np.load(io.BytesIO(f.read()))
        with z.open("y.npy") as f:
            y_onehot = np.load(io.BytesIO(f.read()))
    else:
        print(f"Dataset not found: {DATASET_ZIP}")
        sys.exit(1)

    print(f"Raw data loaded: X_full={X_full.shape}, y={y_onehot.shape}", flush=True)

    # Select hand+pose landmarks (drop face)
    X = X_full[:, :, HAND_POSE_START:, :]  # (N, 10, 75, 3)
    del X_full  # Free ~1.8GB
    y = np.argmax(y_onehot, axis=1)  # (N,) class indices
    del y_onehot  # Free ~130MB

    # Reshape to (N, 10, 225) - flatten landmarks x coords per frame
    X = X.reshape(X.shape[0], NUM_FRAMES, NUM_FEATURES)

    # Replace NaN with 0 (missing landmarks)
    nan_count = np.isnan(X).sum()
    if nan_count > 0:
        print(f"  Replacing {nan_count} NaN values with 0", flush=True)
        X = np.nan_to_num(X, nan=0.0)

    # Build label map from sign_to_prediction_index_map.json
    if SIGN_MAP.exists():
        with open(SIGN_MAP) as f:
            sign_map = json.load(f)
        label_map = {int(v): k for k, v in sign_map.items()}
    else:
        label_map = {i: str(i) for i in range(NUM_CLASSES)}

    print(f"Loaded: X={X.shape}, y={y.shape}, classes={len(np.unique(y))}", flush=True)
    counts = np.bincount(y)
    print(f"Samples/class: min={counts.min()}, max={counts.max()}, mean={counts.mean():.0f}", flush=True)

    return X, y, label_map


def train() -> None:
    X, y, label_map = load_data()

    # Stratified train/test split (80/20)
    rng = np.random.RandomState(42)
    indices = np.arange(len(X))
    rng.shuffle(indices)

    # Simple stratified split
    train_idx, test_idx = [], []
    for cls in range(NUM_CLASSES):
        cls_idx = indices[y[indices] == cls]
        split = int(len(cls_idx) * 0.8)
        train_idx.extend(cls_idx[:split])
        test_idx.extend(cls_idx[split:])

    train_idx = np.array(train_idx)
    test_idx = np.array(test_idx)

    X_train, y_train = X[train_idx], y[train_idx]
    X_test, y_test = X[test_idx], y[test_idx]
    print(f"\nTrain: {len(X_train)}, Test: {len(X_test)}", flush=True)

    # Normalise: per-feature z-score on training set
    mean = X_train.reshape(-1, NUM_FEATURES).mean(axis=0)
    std = X_train.reshape(-1, NUM_FEATURES).std(axis=0)
    std[std < 1e-7] = 1.0  # Avoid division by zero

    X_train = (X_train - mean) / std
    X_test = (X_test - mean) / std

    # Save normalisation stats for inference
    stats_path = MODEL_OUT.parent / "word_norm_stats.npz"
    stats_path.parent.mkdir(parents=True, exist_ok=True)
    np.savez(stats_path, mean=mean, std=std)
    print(f"Normalisation stats saved to {stats_path}", flush=True)

    # PyTorch datasets
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")

    train_ds = TensorDataset(
        torch.FloatTensor(X_train),
        torch.LongTensor(y_train),
    )
    test_ds = TensorDataset(
        torch.FloatTensor(X_test),
        torch.LongTensor(y_test),
    )
    train_loader = DataLoader(train_ds, batch_size=BATCH_SIZE, shuffle=True)
    test_loader = DataLoader(test_ds, batch_size=BATCH_SIZE)

    # Model
    model = WordLSTM().to(device)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=LR)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, mode="min", factor=0.5, patience=5
    )

    param_count = sum(p.numel() for p in model.parameters())
    print(f"Model parameters: {param_count:,}", flush=True)

    # Training loop
    best_acc = 0.0
    best_state = None
    patience_counter = 0

    for epoch in range(1, EPOCHS + 1):
        model.train()
        train_loss = 0.0
        train_correct = 0
        train_total = 0

        for batch_x, batch_y in train_loader:
            batch_x, batch_y = batch_x.to(device), batch_y.to(device)
            optimizer.zero_grad()
            logits = model(batch_x)
            loss = criterion(logits, batch_y)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()

            train_loss += loss.item() * batch_x.size(0)
            train_correct += (logits.argmax(1) == batch_y).sum().item()
            train_total += batch_x.size(0)

        # Test evaluation
        model.eval()
        test_loss = 0.0
        test_correct = 0
        test_total = 0

        with torch.no_grad():
            for batch_x, batch_y in test_loader:
                batch_x, batch_y = batch_x.to(device), batch_y.to(device)
                logits = model(batch_x)
                loss = criterion(logits, batch_y)
                test_loss += loss.item() * batch_x.size(0)
                test_correct += (logits.argmax(1) == batch_y).sum().item()
                test_total += batch_x.size(0)

        train_acc = train_correct / train_total
        test_acc = test_correct / test_total
        avg_train_loss = train_loss / train_total
        avg_test_loss = test_loss / test_total

        scheduler.step(avg_test_loss)
        current_lr = optimizer.param_groups[0]["lr"]

        print(
            f"Epoch {epoch:3d}/{EPOCHS} | "
            f"Train loss={avg_train_loss:.4f} acc={train_acc:.4f} | "
            f"Test loss={avg_test_loss:.4f} acc={test_acc:.4f} | "
            f"LR={current_lr:.1e}",
            flush=True,
        )

        if test_acc > best_acc:
            best_acc = test_acc
            best_state = {k: v.cpu().clone() for k, v in model.state_dict().items()}
            patience_counter = 0
        else:
            patience_counter += 1
            if patience_counter >= PATIENCE:
                print(f"\nEarly stopping at epoch {epoch} (no improvement for {PATIENCE} epochs)")
                break

    print(f"\nBest test accuracy: {best_acc:.4f} ({best_acc*100:.1f}%)")

    # Load best model
    model.load_state_dict(best_state)
    model.eval()

    # Per-class accuracy on test set
    all_preds = []
    all_labels = []
    with torch.no_grad():
        for batch_x, batch_y in test_loader:
            batch_x = batch_x.to(device)
            logits = model(batch_x)
            all_preds.extend(logits.argmax(1).cpu().numpy())
            all_labels.extend(batch_y.numpy())

    all_preds = np.array(all_preds)
    all_labels = np.array(all_labels)

    # Show worst classes
    print("\nWorst 10 classes by accuracy:")
    class_accs = []
    for cls in range(NUM_CLASSES):
        mask = all_labels == cls
        if mask.sum() > 0:
            acc = (all_preds[mask] == all_labels[mask]).mean()
            class_accs.append((label_map.get(cls, str(cls)), acc, int(mask.sum())))

    class_accs.sort(key=lambda x: x[1])
    for name, acc, count in class_accs[:10]:
        print(f"  {name:20s}: {acc:.3f} ({count} samples)")

    # Save PyTorch checkpoint (backup, in case ONNX export fails)
    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    pt_path = MODEL_OUT.with_suffix(".pt")
    torch.save(model.state_dict(), pt_path)
    print(f"\nPyTorch checkpoint saved to {pt_path}", flush=True)

    # Export to ONNX
    model_cpu = model.cpu()
    dummy_input = torch.randn(1, NUM_FRAMES, NUM_FEATURES)
    torch.onnx.export(
        model_cpu,
        dummy_input,
        str(MODEL_OUT),
        input_names=["landmarks"],
        output_names=["logits"],
        dynamic_axes={"landmarks": {0: "batch"}, "logits": {0: "batch"}},
        opset_version=18,
    )
    print(f"ONNX model saved to {MODEL_OUT}", flush=True)
    print(f"Model size: {MODEL_OUT.stat().st_size / 1024:.1f} KB", flush=True)

    # Export label map
    label_map_out = {str(idx): name for idx, name in label_map.items()}
    LABEL_MAP_OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(LABEL_MAP_OUT, "w") as f:
        json.dump(label_map_out, f, indent=2)
    print(f"Label map saved to {LABEL_MAP_OUT}")

    # Summary
    if best_acc >= 0.80:
        print(f"\nACCURACY TARGET MET: {best_acc:.4f} >= 80%")
    else:
        print(f"\nWARNING: Accuracy {best_acc:.4f} below 80% target")


if __name__ == "__main__":
    start = time.time()
    train()
    elapsed = time.time() - start
    print(f"\nTotal training time: {elapsed:.1f}s")
