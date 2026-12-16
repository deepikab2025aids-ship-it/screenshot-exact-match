from fastapi import APIRouter, Depends, Request

from routes.common import get_db, with_analysis

router = APIRouter(prefix="/api/predictions", tags=["predictions"])


@router.get("/latest")
def latest(request: Request, db=Depends(get_db)):
    rows = db.latest(1)
    return {"prediction": with_analysis(rows[0]) if rows else None,
            "model": request.app.state.predictor.info}
