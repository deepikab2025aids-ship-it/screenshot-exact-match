"""Common types shared by all sensor input sources."""
from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class SensorReading:
    temperature: float
    vibration: float
    current: float
    source: str = "simulation"
    device_id: Optional[str] = None
