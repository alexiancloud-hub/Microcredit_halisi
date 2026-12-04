from __future__ import annotations

import hashlib
import secrets
from datetime import datetime, timedelta, timezone


def new_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat(timespec="seconds")


def expiry(days: int) -> str:
    return iso(utcnow() + timedelta(days=days))
