"""Contrat commun entre l'application et les API Halisi (simulées ou réelles).

Pour passer des API de test aux vraies API Halisi, il suffit d'adapter
`live.py` : le reste de l'application ne connaît que cette interface.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field


class HalisiUnavailable(Exception):
    """Service injoignable ou délai dépassé."""


class HalisiBadResponse(Exception):
    """Réponse inattendue (format, champs manquants)."""


class HalisiRejected(Exception):
    """La requête est refusée (ex. photo inexploitable)."""


@dataclass
class EnrollResult:
    face_id: str
    quality: float


@dataclass
class VerifyResult:
    match: bool
    confidence: float


@dataclass
class ScoringInput:
    amount: int
    duration_months: int
    monthly_payment: int
    purpose: str
    monthly_income: int
    monthly_expenses: int
    existing_debts: int
    activity_years: float


@dataclass
class Factor:
    label: str
    impact: str  # positive | negative | neutral
    detail: str


@dataclass
class ScoringResult:
    score: int  # 0-100, plus c'est haut, meilleure est la capacité de remboursement
    risk_level: str  # low | medium | high
    repay_probability: float
    recommendation: str
    max_recommended_amount: int
    factors: list[Factor] = field(default_factory=list)
    advice: list[str] = field(default_factory=list)


class HalisiClient(ABC):
    @abstractmethod
    def enroll_face(self, image: bytes) -> EnrollResult: ...

    @abstractmethod
    def verify_face(self, face_id: str, image: bytes) -> VerifyResult: ...

    @abstractmethod
    def score_credit(self, data: ScoringInput) -> ScoringResult: ...
