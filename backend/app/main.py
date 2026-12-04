from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings
from .db import init_db
from .errors import AppError
from .routes.api import router


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="Halisi API", version="1.0.0", lifespan=lifespan)
settings = get_settings()
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


@app.exception_handler(AppError)
async def app_error_handler(_: Request, exc: AppError):
    return _error(exc.status_code, exc.code, exc.message)


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    return _error(422, "validation", "Données manquantes ou invalides. Vérifiez les champs et réessayez.")


@app.exception_handler(Exception)
async def unhandled_handler(_: Request, exc: Exception):
    return _error(500, "internal_error", "Une erreur est survenue côté serveur. Réessayez.")


@app.get("/health")
def health():
    s = get_settings()
    return {"status": "ok", "halisi_mode": s.halisi_mode, "scenario": s.mock_scenario if s.halisi_mode == "mock" else None}
