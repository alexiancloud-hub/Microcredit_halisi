from __future__ import annotations

from functools import lru_cache

from ..config import get_settings
from .base import HalisiClient
from .live import LiveHalisiClient
from .mock import MockHalisiClient


@lru_cache(maxsize=1)
def get_halisi_client() -> HalisiClient:
    settings = get_settings()
    if settings.halisi_mode == "live":
        return LiveHalisiClient(settings)
    return MockHalisiClient(settings.mock_scenario)
