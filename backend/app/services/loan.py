"""Règles de calcul du microcrédit (fictif).

Taux forfaitaire : 8 % par an, appliqué au prorata de la durée.
Exemple : 250 000 FC sur 3 mois -> 5 000 FC d'intérêts -> 85 000 FC / mois.
"""
from __future__ import annotations

ANNUAL_RATE = 0.08
MIN_AMOUNT = 50_000
MAX_AMOUNT = 1_000_000
DURATIONS = (3, 6, 12)
PURPOSES = (
    "Développement agricole",
    "Commerce et approvisionnement",
    "Élevage",
    "Équipement et matériel",
    "Transport",
    "Autre projet",
)


def total_interest(amount: int, months: int) -> int:
    return round(amount * ANNUAL_RATE * months / 12)


def total_to_repay(amount: int, months: int) -> int:
    return amount + total_interest(amount, months)


def monthly_payment(amount: int, months: int) -> int:
    return round(total_to_repay(amount, months) / months)
