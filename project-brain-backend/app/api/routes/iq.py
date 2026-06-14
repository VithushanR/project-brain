from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.api.routes.projects import get_project_or_404
from app.core.config import get_settings
from app.db.database import get_db
from app.services.foundry_iq_service import FoundryIQError, FoundryIQUploadRejected, sync_project
from app.services.iq_service import get_iq_status

router = APIRouter(prefix="/projects/{project_id}/iq", tags=["project-iq"])


@router.get("/status")
def iq_status(project_id: int, db: Session = Depends(get_db)) -> dict:
    get_project_or_404(project_id, db)
    status = get_iq_status()
    return {
        "provider": status["configured_provider"],
        "configured": status["configured"],
        "effective_provider": status["effective_provider"],
        "index_name": (
            get_settings().azure_search_index_name
            if status["configured_provider"] == "foundry" and status["configured"]
            else None
        ),
        "message": status["message"],
    }


@router.post("/sync")
def sync_iq(project_id: int, db: Session = Depends(get_db)) -> dict:
    project = get_project_or_404(project_id, db)
    if get_settings().iq_provider.strip().lower() != "foundry":
        return {
            "provider": "local",
            "project_id": project_id,
            "synced": False,
            "items_indexed": 0,
            "sources": {},
            "message": "Local Project IQ does not require external sync.",
        }
    try:
        return sync_project(db, project)
    except FoundryIQUploadRejected as exc:
        return JSONResponse(
            status_code=502,
            content={
                "provider": "foundry",
                "configured": True,
                "synced": False,
                "message": str(exc),
            },
        )
    except FoundryIQError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
