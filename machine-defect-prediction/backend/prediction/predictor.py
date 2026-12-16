"""Loads the trained model and turns a reading into a prediction."""
import logging
from pathlib import Path

import joblib
import numpy as np
import sklearn

from prediction.trainer import train_and_save

log = logging.getLogger("predictor")


class Predictor:
    def __init__(self, model_path: Path):
        bundle = self._load(model_path)
        self.model = bundle["model"]
        self.info = {k: v for k, v in bundle.items() if k != "model"}

    @staticmethod
    def _load(model_path: Path) -> dict:
        """Load the saved model; train one if it is missing or from another sklearn version."""
        if model_path.exists():
            try:
                bundle = joblib.load(model_path)
                if bundle.get("sklearn_version") == sklearn.__version__:
                    return bundle
                if bundle.get("data_source") != "synthetic":
                    log.warning("Model was trained with another scikit-learn version. "
                                "Re-run train_model.py --csv with your data.")
                    return bundle
            except Exception as exc:
                log.warning("Could not load %s (%s); training a new model", model_path, exc)
        log.info("Training a new model (takes a few seconds)...")
        return train_and_save(model_path)

    def predict(self, temperature: float, vibration: float, current: float) -> dict:
        row = np.array([[temperature, vibration, current]])
        status = str(self.model.predict(row)[0])
        probabilities = {
            str(label): float(p)
            for label, p in zip(self.model.classes_, self.model.predict_proba(row)[0])
        }
        health = 100 * (probabilities.get("HEALTHY", 0) + 0.5 * probabilities.get("WARNING", 0))
        return {
            "status": status,
            "confidence": round(100 * probabilities[status], 1),
            "probabilities": {k: round(100 * v, 1) for k, v in probabilities.items()},
            "health_score": round(health, 1),
        }
