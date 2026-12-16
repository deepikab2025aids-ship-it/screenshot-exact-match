"""Synthetic training data.

Labels come from a noisy "stress score" that looks at each sensor AND at how they
combine, so three moderately raised sensors can indicate a defect even though none
is extreme on its own. Replace this with real labelled data when you have it
(see train_model.py --csv).
"""
import numpy as np

from config import RANGES

FEATURES = ["temperature", "vibration", "current"]
LABELS = ["HEALTHY", "WARNING", "DEFECT DETECTED"]

# Sensor value at which its individual stress is 0 (comfortable) and 1 (critical)
_COMFORT = np.array([55.0, 2.5, 13.0])
_CRITICAL = np.array([90.0, 7.1, 23.0])


def _label(x: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    stress = np.clip((x - _COMFORT) / (_CRITICAL - _COMFORT), 0, None)
    worst = stress.max(axis=1)
    combined = (stress.sum(axis=1) - worst) * 0.45  # help from the other two sensors
    score = worst + combined + rng.normal(0, 0.04, len(x))
    return np.select([score < 0.45, score < 0.98], LABELS[:2], default=LABELS[2])


def generate_dataset(n_samples: int = 12000, seed: int = 42):
    rng = np.random.default_rng(seed)
    low = np.array([RANGES[f][0] for f in FEATURES])
    high = np.array([RANGES[f][1] for f in FEATURES])

    n_typical = int(n_samples * 0.45)
    n_stressed = int(n_samples * 0.30)
    n_uniform = n_samples - n_typical - n_stressed

    typical = rng.normal([54, 2.4, 12], [8, 0.9, 2.8], (n_typical, 3))
    stressed = rng.normal([74, 4.8, 18], [11, 1.8, 3.8], (n_stressed, 3))
    uniform = rng.uniform(low, high, (n_uniform, 3))  # covers every corner of the range

    x = np.clip(np.vstack([typical, stressed, uniform]), low, high).round(2)
    return x, _label(x, rng)
