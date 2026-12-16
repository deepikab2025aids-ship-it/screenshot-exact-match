"""Central configuration. Every value can be overridden with an environment variable."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

DB_PATH = Path(os.getenv("DB_PATH", BASE_DIR / "database" / "sensor_history.db"))
MODEL_PATH = Path(os.getenv("MODEL_PATH", BASE_DIR / "models" / "machine_model.joblib"))

SENSOR_MODE = os.getenv("SENSOR_MODE", "simulation").strip().lower()  # simulation | hardware
INTERVAL_SECONDS = float(os.getenv("INTERVAL_SECONDS", "2"))
AUTO_START = os.getenv("AUTO_START", "true").lower() in {"1", "true", "yes"}

# Browser clients may be hosted separately from this API. Keep the local origins
# as defaults, and explicitly add trusted deployed frontend origins when needed.
FRONTEND_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080,http://127.0.0.1:8080",
    ).split(",")
    if origin.strip()
]

# Hardware mode (optional)
HARDWARE_API_KEY = os.getenv("HARDWARE_API_KEY", "")
MQTT_HOST = os.getenv("MQTT_HOST", "")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC", "machine/sensors")

# Valid physical range of each input
RANGES = {
    "temperature": (25.0, 120.0),
    "vibration": (0.0, 15.0),
    "current": (0.0, 30.0),
}

# Wider limits for real sensors (a cold machine can be below 25 °C).
# Anything outside these is rejected as a faulty sensor value.
HARDWARE_RANGES = {
    "temperature": (-20.0, 200.0),
    "vibration": (0.0, 50.0),
    "current": (0.0, 100.0),
}

# Display / analysis thresholds (chart reference lines and per-sensor analysis).
# These do NOT decide the ML prediction. Adjust them to match your machine.
THRESHOLDS = {
    "temperature": {"warning": 70.0, "critical": 90.0, "unit": "°C"},
    "vibration": {"warning": 4.5, "critical": 7.1, "unit": "mm/s"},
    "current": {"warning": 18.0, "critical": 23.0, "unit": "A"},
}
