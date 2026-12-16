import csv
import io
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse

from routes.common import Status, get_db

router = APIRouter(prefix="/api/reports", tags=["reports"])

COLUMNS = ["id", "timestamp", "local_time", "temperature", "vibration", "current",
           "status", "confidence", "health_score", "source", "device_id"]


def _safe(value):
    """Stop spreadsheet programs from running device-supplied text as a formula."""
    if isinstance(value, str) and value.startswith(("=", "+", "-", "@", "\t", "\r")):
        return "'" + value
    return value


@router.get("/export")
def export(status: Optional[Status] = None, search: str = Query("", max_length=80),
           db=Depends(get_db)):
    def generate():
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        buffer.write("﻿")  # lets Excel detect UTF-8
        writer.writerow(COLUMNS)
        for count, row in enumerate(db.iterate(status.value if status else None, search.strip()), 1):
            writer.writerow([_safe(row[c]) for c in COLUMNS])
            if count % 500 == 0:
                yield buffer.getvalue()
                buffer.seek(0)
                buffer.truncate()
        yield buffer.getvalue()

    name = f"sensor_history_{datetime.now():%Y%m%d_%H%M%S}.csv"
    return StreamingResponse(generate(), media_type="text/csv; charset=utf-8",
                             headers={"Content-Disposition": f'attachment; filename="{name}"'})
