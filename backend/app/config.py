"""Configuration lue depuis les variables d'environnement (et un fichier .env optionnel)."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv() -> None:
    env_file = BASE_DIR / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


_load_dotenv()


@dataclass(frozen=True)
class Settings:
    database_path: str
    halisi_mode: str
    mock_scenario: str
    halisi_base_url: str
    halisi_api_key: str
    halisi_auth_header: str
    halisi_auth_prefix: str
    enroll_path: str
    verify_path: str
    scoring_path: str
    halisi_timeout: float
    session_days: int
    cors_origins: list[str]
    max_image_bytes: int = 6 * 1024 * 1024
    max_image_b64_chars: int = 8_000_000
    max_image_pixels: int = 16_000_000


def get_settings() -> Settings:
    """Lit l'environnement à chaque appel (pratique pour les tests)."""
    db = os.getenv("HALISI_DB", "data/halisi.db")
    if not os.path.isabs(db):
        db = str(BASE_DIR / db)
    return Settings(
        database_path=db,
        halisi_mode=os.getenv("HALISI_MODE", "mock").lower(),
        mock_scenario=os.getenv("HALISI_MOCK_SCENARIO", "normal").lower(),
        halisi_base_url=os.getenv("HALISI_BASE_URL", "https://api.halisi.ai/v1").rstrip("/"),
        halisi_api_key=os.getenv("HALISI_API_KEY", ""),
        halisi_auth_header=os.getenv("HALISI_AUTH_HEADER", "Ocp-Apim-Subscription-Key"),
        halisi_auth_prefix=os.getenv("HALISI_AUTH_PREFIX", ""),
        enroll_path=os.getenv("HALISI_ENROLL_PATH", "/biometric-enrollment"),
        verify_path=os.getenv("HALISI_VERIFY_PATH", "/biometric-verification"),
        scoring_path=os.getenv("HALISI_SCORING_PATH", "/credit-risk-assessment"),
        halisi_timeout=float(os.getenv("HALISI_TIMEOUT", "30")),
        session_days=int(os.getenv("SESSION_DAYS", "30")),
        cors_origins=[o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()],
    )
