from typing import Optional

from fastapi import APIRouter, Depends, Query

from config import THRESHOLDS
from routes.common import Status, get_db

router = APIRouter(prefix="/api/sensors", tags=["sensors"])


@router.get("/latest")
def latest(db=Depends(get_db)):
    """Newest reading plus the one before it (for trend comparison)."""
    rows = db.latest(2)
    return {"reading": rows[0] if rows else None,
            "previous": rows[1] if len(rows) > 1 else None,
            "thresholds": THRESHOLDS}


@router.get("/history")
def history(page: int = Query(1, ge=1), page_size: int = Query(10, ge=1, le=200),
            status: Optional[Status] = None, search: str = Query("", max_length=80),
            db=Depends(get_db)):
    """Paginated history, latest first."""
    return db.page(page, page_size, status.value if status else None, search.strip())
