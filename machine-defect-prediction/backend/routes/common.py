"""Shared helpers for the API routes."""
from enum import Enum

from fastapi import Request

from prediction.analysis import defect_indication, sensor_analysis


class Status(str, Enum):
    healthy = "HEALTHY"
    warning = "WARNING"
    defect = "DEFECT DETECTED"


def get_db(request: Request):
    return request.app.state.db


def get_manager(request: Request):
    return request.app.state.manager


def with_analysis(record: dict) -> dict:
    analysis = sensor_analysis(record)
    return {**record, "analysis": analysis,
            "indication": defect_indication(record["status"], analysis)}
