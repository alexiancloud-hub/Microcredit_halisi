"""Contrat commun entre l'application et les API HALISI Finance v1.0 (simulées ou réelles)."""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field


class HalisiUnavailable(Exception):
    """Service injoignable, erreur serveur persistante ou configuration d'accès invalide."""


class HalisiBadResponse(Exception):
    """Réponse inattendue (format, champs manquants)."""


class HalisiRejected(Exception):
    """Requête refusée pour une erreur corrigeable par l'utilisateur (photo, visage, champs)."""

    def __init__(self, message: str, *, error_code: str = "rejected", field: str | None = None):
        super().__init__(message)
        self.error_code = error_code
        self.field = field


@dataclass
class EnrollResult:
    identifier: str
    signature: str
    status: str = "enrolled"
    bbox: list[int] = field(default_factory=list)
    detection_score: float = 1.0


@dataclass
class VerifyResult:
    match: bool
    status: str
    score: float = 0.0
    bbox: list[int] = field(default_factory=list)
    detection_score: float = 0.0
    message: str = ""


@dataclass
class ScoringInput:
    currency: str
    loan_amount: float
    annual_income: float
    answers: dict[str, str]


@dataclass
class ScoringResult:
    loan_type: str
    risk_level: str  # low | medium | high
    final_risk_level: str
    final_interest_rate: str
    financial_risk_floor: str | None
    decision_reason: str
    advisory: str
    application: dict = field(default_factory=dict)


class HalisiClient(ABC):
    @abstractmethod
    def enroll_face(self, image: bytes) -> EnrollResult: ...

    @abstractmethod
    def verify_face(self, identifier: str, signature: str, image: bytes) -> VerifyResult: ...

    @abstractmethod
    def score_credit(self, data: ScoringInput) -> ScoringResult: ...
