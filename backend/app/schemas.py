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


class FaceLoginIn(BaseModel):
    phone: str = ""
    selfie_base64: str = ""


class CreditIn(BaseModel):
    amount: Optional[float] = None
    duration_months: Optional[int] = None
    purpose: str = ""
    monthly_income: Optional[float] = None
    monthly_expenses: Optional[float] = None
    existing_debts: Optional[float] = 0
    activity_years: Optional[float] = 0


class ChatIn(BaseModel):
    message: str = ""
