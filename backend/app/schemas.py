"""Schémas d'entrée. Tout est optionnel volontairement : la validation métier
(app/services) renvoie des messages d'erreur en français, cohérents pour l'application."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


class RegisterIn(BaseModel):
    full_name: str = ""
    birth_date: str = ""  # AAAA-MM-JJ
    phone: str = ""
    address: str = ""
    selfie_base64: str = ""
    consent: bool = True


class FaceLoginIn(BaseModel):
    phone: str = ""
    selfie_base64: str = ""


class VerifyFaceIn(BaseModel):
    selfie_base64: str = ""


class CreditIn(BaseModel):
    currency: str = "USD"
    loan_amount: Optional[float] = None
    annual_income: Optional[float] = None
    answers: Optional[dict[str, str]] = None
    verification_token: Optional[str] = None


class ChatIn(BaseModel):
    message: str = ""
