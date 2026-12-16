"""Train the Random Forest model.

    python train_model.py                     # synthetic data
    python train_model.py --csv my_data.csv   # your labelled sensor data
Restart the backend after training.
"""
import argparse
from pathlib import Path

from config import MODEL_PATH
from prediction.trainer import train_and_save

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path,
                        help="CSV with columns temperature,vibration,current,status")
    args = parser.parse_args()
    train_and_save(MODEL_PATH, args.csv, verbose=True)
