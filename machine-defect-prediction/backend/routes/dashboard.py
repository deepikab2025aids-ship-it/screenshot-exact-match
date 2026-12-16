from fastapi import APIRouter, Depends

from routes.common import get_db

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
def stats(db=Depends(get_db)):
    data = db.stats()
    total = data["total"]
    for key in ("healthy", "warning", "defect"):
        data[f"{key}_pct"] = round(100 * data[key] / total, 1) if total else 0.0
    for key, value in data.items():
        if key.startswith("avg_") and value is not None:
            data[key] = round(value, 2)
    return data
