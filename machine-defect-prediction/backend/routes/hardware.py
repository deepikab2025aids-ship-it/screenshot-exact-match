"""HTTP ingest used by ESP32 / Raspberry Pi in HARDWARE MODE."""
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field

import config
from routes.common import get_manager
from simulation.hardware import parse_payload

router = APIRouter(prefix="/api/hardware", tags=["hardware"])


class HardwarePayload(BaseModel):
    temperature: float = Field(ge=-20, le=200, allow_inf_nan=False)
    vibration: float = Field(ge=0, le=50, allow_inf_nan=False)
    current: float = Field(ge=0, le=100, allow_inf_nan=False)
    device_id: Optional[str] = Field(default=None, max_length=64)


@router.post("/readings", status_code=201)
def receive(payload: HardwarePayload, x_api_key: str = Header(default=""),
            manager=Depends(get_manager)):
    if config.HARDWARE_API_KEY and not secrets.compare_digest(
            x_api_key.encode(), config.HARDWARE_API_KEY.encode()):
        raise HTTPException(401, "Invalid or missing X-API-Key header")
    record = manager.ingest(parse_payload(payload.model_dump(), "http"))
    if record is None:
        raise HTTPException(409, "Not accepting readings: start the server with "
                                 "SENSOR_MODE=hardware and make sure monitoring is started")
    return {"id": record["id"], "status": record["status"], "confidence": record["confidence"]}
