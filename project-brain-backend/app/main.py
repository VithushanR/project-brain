from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

import app.models  # noqa: F401
from app.api.routes import chat, iq, notes, projects, workspace
from app.core.config import get_settings
from app.db.database import Base, engine
from app.services.iq_service import get_iq_status

settings = get_settings()
logger = logging.getLogger(__name__)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'"
        return response


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects.router, prefix="/api/v1")
app.include_router(notes.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(workspace.router, prefix="/api/v1")
app.include_router(iq.router, prefix="/api/v1")


@app.exception_handler(Exception)
async def unhandled_exception(_request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled backend error", exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "An internal server error occurred."})


@app.get("/health")
def health() -> dict:
    iq_status = get_iq_status()
    return {
        "status": "ok",
        "ai_mode": "mock" if settings.ai_mock_mode else settings.ai_provider,
        "iq_configured_provider": iq_status["configured_provider"],
        "iq_effective_provider": iq_status["effective_provider"],
        "iq_message": iq_status["message"],
    }
