"""Stateful machine simulator.

The machine moves between operating "episodes" (normal, warning, fault). Values
drift smoothly toward the episode target with random noise, so graphs look like a
real machine instead of white noise.
"""
import random
from typing import Optional

from config import RANGES
from simulation.base import SensorReading

# (temperature range, vibration range, current range)
PROFILES = {
    "normal": [((42, 64), (1.0, 3.6), (8, 15.5))],
    "warning": [
        ((72, 84), (2.0, 4.0), (10, 16)),     # running hot
        ((52, 68), (5.0, 6.5), (10, 16)),     # rising vibration
        ((55, 70), (2.0, 4.0), (19, 22)),     # high load
        ((66, 73), (4.0, 5.0), (16.5, 19)),   # everything slightly raised
    ],
    "fault": [
        ((82, 96), (8.5, 12.5), (14, 20)),    # bearing wear
        ((98, 115), (2.5, 4.5), (17, 22)),    # overheating
        ((78, 92), (3.0, 5.5), (25, 29)),     # electrical overload
        ((74, 88), (9.0, 14.0), (23, 28)),    # mechanical jam
    ],
}
EPISODE_WEIGHTS = {"normal": 0.55, "warning": 0.27, "fault": 0.18}
EPISODE_LENGTH = {"normal": (8, 20), "warning": (5, 10), "fault": (4, 8)}
NOISE = {"temperature": 0.9, "vibration": 0.22, "current": 0.45}


class MachineSimulator:
    def __init__(self, seed: Optional[int] = None):
        self._rng = random.Random(seed)
        self.reset()

    def reset(self) -> None:
        """Start again from a healthy machine."""
        self._values = {"temperature": 50.0, "vibration": 2.0, "current": 11.0}
        self._start_episode("normal", length=8)

    def _start_episode(self, kind: str, length: Optional[int] = None) -> None:
        temp, vib, cur = self._rng.choice(PROFILES[kind])
        self.episode = kind
        self._remaining = length or self._rng.randint(*EPISODE_LENGTH[kind])
        self._target = {
            "temperature": self._rng.uniform(*temp),
            "vibration": self._rng.uniform(*vib),
            "current": self._rng.uniform(*cur),
        }

    def read(self) -> SensorReading:
        if self._remaining <= 0:
            kinds = list(EPISODE_WEIGHTS)
            weights = [EPISODE_WEIGHTS[k] for k in kinds]
            self._start_episode(self._rng.choices(kinds, weights)[0])
        self._remaining -= 1

        values = {}
        for name, current in self._values.items():
            moved = current + 0.45 * (self._target[name] - current)
            moved += self._rng.gauss(0, NOISE[name])
            low, high = RANGES[name]
            self._values[name] = min(high, max(low, moved))
            values[name] = round(self._values[name], 2)
        return SensorReading(**values)
