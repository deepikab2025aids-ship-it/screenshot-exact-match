"""Train, evaluate and save the Random Forest model."""
import csv
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split

from prediction.dataset import FEATURES, LABELS, generate_dataset


def load_csv(path: Path):
    """CSV columns: temperature, vibration, current, status."""
    x, y = [], []
    with open(path, newline="", encoding="utf-8-sig") as handle:
        for line, row in enumerate(csv.DictReader(handle), start=2):
            row = {k.strip().lower(): (v or "").strip() for k, v in row.items() if k}
            try:
                x.append([float(row[f]) for f in FEATURES])
                label = row["status"].upper()
            except (KeyError, ValueError) as exc:
                raise ValueError(f"{path} line {line}: bad or missing column ({exc})") from exc
            if label not in LABELS:
                raise ValueError(f"{path} line {line}: status must be one of {LABELS}")
            y.append(label)
    missing = [label for label in LABELS if y.count(label) < 5]
    if missing:
        raise ValueError(f"Need at least 5 rows of each status. Too few of: {missing}")
    return np.array(x), np.array(y)


def train_and_save(model_path: Path, csv_path: Path = None, verbose: bool = False) -> dict:
    x, y = load_csv(csv_path) if csv_path else generate_dataset()
    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=0.2, random_state=42, stratify=y)

    model = RandomForestClassifier(
        n_estimators=150, max_depth=12, min_samples_leaf=3,
        class_weight="balanced", random_state=42)
    model.fit(x_train, y_train)
    predicted = model.predict(x_test)

    bundle = {
        "model": model,
        "features": FEATURES,
        "sklearn_version": sklearn.__version__,
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "data_source": str(csv_path) if csv_path else "synthetic",
        "samples": len(x),
        "test_accuracy": round(float(accuracy_score(y_test, predicted)), 4),
    }
    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, model_path, compress=3)

    if verbose:
        print(classification_report(y_test, predicted, digits=3))
        print(f"Test accuracy: {bundle['test_accuracy']:.2%}  ({bundle['samples']} samples, "
              f"{bundle['data_source']} data)")
        print("Feature importance:",
              {f: round(float(i), 3) for f, i in zip(FEATURES, model.feature_importances_)})
        print(f"Model saved to {model_path}")
    return bundle
