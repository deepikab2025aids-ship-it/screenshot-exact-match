"""Machine Defect Prediction and Monitoring System - API server.

    python app.py
"""
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import config
from database.db import Database
from instance_lock import InstanceLock
from prediction.predictor import Predictor
from routes import dashboard, hardware, predictions, reports, sensors, simulation
from simulation.hardware import start_mqtt_listener
from simulation.manager import AcquisitionManager

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")


def create_app(db_path: Path = None, model_path: Path = None, mode: str = None,
               interval: float = None, auto_start: bool = None) -> FastAPI:
    db_path = Path(db_path or config.DB_PATH)
    auto_start = config.AUTO_START if auto_start is None else auto_start

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        lock = InstanceLock(db_path.with_suffix(".lock"))
        lock.acquire()
        db = Database(db_path)
        predictor = Predictor(Path(model_path or config.MODEL_PATH))

        def process(reading):
            """The only place where the input layer meets the ML layer."""
            result = predictor.predict(reading.temperature, reading.vibration, reading.current)
            return db.insert(reading, result)

        manager = AcquisitionManager(
            process, mode=mode or config.SENSOR_MODE,
            interval=interval or config.INTERVAL_SECONDS)
        app.state.db, app.state.predictor, app.state.manager = db, predictor, manager

        mqtt_client = None
        if manager.mode == "hardware" and config.MQTT_HOST:
            mqtt_client = start_mqtt_listener(
                manager, config.MQTT_HOST, config.MQTT_PORT, config.MQTT_TOPIC)
        if auto_start:
            manager.start()
        try:
            yield
        finally:
            manager.stop()
            if mqtt_client:
                mqtt_client.loop_stop()
                mqtt_client.disconnect()
            lock.release()

    app = FastAPI(title="Machine Defect Prediction API", version="1.0.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.FRONTEND_ORIGINS,
        allow_methods=["GET", "POST"], allow_headers=["*"],
        expose_headers=["Content-Disposition"])
    for module in (sensors, predictions, dashboard, simulation, reports, hardware):
        app.include_router(module.router)

    @app.get("/api/health")
    def health():
        return {"ok": True}

    return app


app = create_app()

if __name__ == "__main__":
    import argparse

    import uvicorn

    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1", help="use 0.0.0.0 to let devices on your LAN connect")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    uvicorn.run(app, host=args.host, port=args.port, access_log=False)
