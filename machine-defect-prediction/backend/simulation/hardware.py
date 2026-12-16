"""HARDWARE MODE: optional MQTT subscriber (HTTP ingest lives in routes/hardware.py).

Expected JSON payload:
    {"temperature": 55.2, "vibration": 2.1, "current": 11.8, "device_id": "esp32-01"}
"""
import json
import logging

from config import HARDWARE_RANGES
from simulation.base import SensorReading

log = logging.getLogger("mqtt")


def parse_payload(payload: dict, source: str) -> SensorReading:
    """Validate a raw payload and convert it to a SensorReading."""
    values = {}
    for name, (low, high) in HARDWARE_RANGES.items():
        value = float(payload[name])
        if not low <= value <= high:  # also rejects NaN
            raise ValueError(f"{name}={value} is outside {low}-{high}")
        values[name] = round(value, 2)
    device = payload.get("device_id")
    return SensorReading(source=source, device_id=str(device)[:64] if device else None, **values)


def start_mqtt_listener(manager, host: str, port: int, topic: str):
    try:
        import paho.mqtt.client as mqtt
    except ImportError as exc:
        raise RuntimeError("MQTT_HOST is set: run  pip install -r requirements-mqtt.txt") from exc

    def on_connect(client, _userdata, _flags, reason_code, _properties):
        log.info("MQTT connected (%s); subscribing to %s", reason_code, topic)
        client.subscribe(topic)

    def on_message(_client, _userdata, message):
        try:
            manager.ingest(parse_payload(json.loads(message.payload), "mqtt"))
        except Exception as exc:
            log.warning("Ignored bad MQTT message: %s", exc)

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.on_connect = on_connect
    client.on_message = on_message
    client.connect_async(host, port)
    client.loop_start()
    return client
