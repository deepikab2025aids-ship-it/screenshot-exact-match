from fastapi import APIRouter, Depends

from routes.common import get_manager

router = APIRouter(prefix="/api/simulation", tags=["simulation"])


@router.post("/start")
def start(manager=Depends(get_manager)):
    changed = manager.start()
    return {"changed": changed, **manager.status()}


@router.post("/stop")
def stop(manager=Depends(get_manager)):
    changed = manager.stop()
    return {"changed": changed, **manager.status()}


@router.get("/status")
def status(manager=Depends(get_manager)):
    return manager.status()
