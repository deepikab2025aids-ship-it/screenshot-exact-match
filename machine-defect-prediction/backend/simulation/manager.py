"""Owns the single background acquisition thread and the run/stop state."""
import logging
import threading
from datetime import datetime, timezone
from typing import Callable, Optional

from simulation.base import SensorReading
from simulation.simulator import MachineSimulator

log = logging.getLogger("acquisition")


class AcquisitionManager:
    """Feeds readings from the active source into `on_reading`.

    simulation mode: a background thread generates a reading every `interval` seconds.
    hardware mode:   readings are pushed in through `ingest()` (HTTP or MQTT).
    """

    def __init__(self, on_reading: Callable[[SensorReading], dict],
                 mode: str = "simulation", interval: float = 2.0,
                 simulator: Optional[MachineSimulator] = None):
        if mode not in {"simulation", "hardware"}:
            raise ValueError(f"SENSOR_MODE must be 'simulation' or 'hardware', got {mode!r}")
        self.mode = mode
        self.interval = interval
        self.simulator = simulator or MachineSimulator()
        self._on_reading = on_reading
        self._control_lock = threading.Lock()  # serialises start/stop
        self._write_lock = threading.Lock()    # held while a reading is processed
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._running = False
        self._started_at: Optional[str] = None
        self._last_error: Optional[str] = None

    @property
    def running(self) -> bool:
        return self._running

    def start(self) -> bool:
        """Start acquisition. Returns False if it was already running."""
        with self._control_lock:
            if self._running:
                return False
            self._running = True
            self._started_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
            if self.mode == "simulation":
                # A fresh Event per thread: an old thread can never be revived.
                self._stop_event = threading.Event()
                self._thread = threading.Thread(
                    target=self._loop, args=(self._stop_event,),
                    name="sensor-simulation", daemon=True)
                self._thread.start()
            return True

    def stop(self) -> bool:
        """Stop acquisition. When this returns, no further reading will be stored."""
        with self._control_lock:
            if not self._running:
                return False
            with self._write_lock:  # wait for an in-flight write to finish
                self._running = False
                self._stop_event.set()
            if self._thread:
                self._thread.join(timeout=5)
                self._thread = None
            return True

    def ingest(self, reading: SensorReading) -> Optional[dict]:
        """Accept a hardware reading. Returns None if not in an accepting state."""
        with self._write_lock:
            if self.mode != "hardware" or not self._running:
                return None
            return self._on_reading(reading)

    def _loop(self, stop_event: threading.Event) -> None:
        while not stop_event.is_set():
            try:
                with self._write_lock:
                    if stop_event.is_set():
                        break
                    self._on_reading(self.simulator.read())
                self._last_error = None
            except Exception as exc:  # keep simulating after a transient failure
                self._last_error = str(exc)
                log.exception("Failed to process a sensor reading")
            stop_event.wait(self.interval)

    def status(self) -> dict:
        return {
            "running": self._running,
            "mode": self.mode,
            "interval_seconds": self.interval,
            "started_at": self._started_at if self._running else None,
            "last_error": self._last_error,
        }
