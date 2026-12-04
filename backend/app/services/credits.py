"""Demandes de microcrédit : validation, scoring Halisi, historique."""
from __future__ import annotations

import json
import sqlite3
import uuid
from dataclasses import asdict

from ..errors import AppError
from ..halisi.base import (HalisiBadResponse, HalisiClient, HalisiRejected, HalisiUnavailable,
                           ScoringInput)
from ..security import iso, utcnow
from . import loan
from .users import map_halisi_error


def _int(value, field: str, label: str, minimum: int = 0) -> int:
    try:
        number = int(round(float(value)))
    except (TypeError, ValueError):
        raise AppError(422, f"invalid_{field}", f"{label} : valeur manquante ou invalide.")
    if number < minimum:
        raise AppError(422, f"invalid_{field}", f"{label} : valeur trop basse.")
    return number


def serialize(row: sqlite3.Row) -> dict:
    result = json.loads(row["result_json"])
    return {
        "id": row["id"],
        "status": "evaluated",
        "amount": row["amount"],
        "duration_months": row["duration_months"],
        "purpose": row["purpose"],
        "monthly_payment": row["monthly_payment"],
        "total_to_repay": loan.total_to_repay(row["amount"], row["duration_months"]),
        "score": row["score"],
        "risk_level": row["risk_level"],
        "repay_probability": row["repay_probability"],
        "recommendation": result["recommendation"],
        "max_recommended_amount": result["max_recommended_amount"],
        "factors": result["factors"],
        "advice": result["advice"],
        "created_at": row["created_at"],
    }


def create_request(conn: sqlite3.Connection, client: HalisiClient, user_id: str, *, amount, duration_months,
                   purpose, monthly_income, monthly_expenses, existing_debts=0, activity_years=0) -> dict:
    amount = _int(amount, "amount", "Montant")
    if not loan.MIN_AMOUNT <= amount <= loan.MAX_AMOUNT:
        raise AppError(422, "invalid_amount",
                       f"Le montant doit être compris entre {loan.MIN_AMOUNT:,} et {loan.MAX_AMOUNT:,} FC.".replace(",", " "))
    months = _int(duration_months, "duration", "Durée")
    if months not in loan.DURATIONS:
        raise AppError(422, "invalid_duration", "La durée doit être de 3, 6 ou 12 mois.")
    purpose = (purpose or "").strip()
    if purpose not in loan.PURPOSES:
        raise AppError(422, "invalid_purpose", "Choisissez le motif de la demande.")
    income = _int(monthly_income, "income", "Revenu mensuel", minimum=1)
    expenses = _int(monthly_expenses, "expenses", "Dépenses mensuelles")
    debts = _int(existing_debts or 0, "debts", "Remboursements en cours")
    try:
        years = float(activity_years or 0)
    except (TypeError, ValueError):
        raise AppError(422, "invalid_years", "Années d'activité : valeur invalide.")
    if years < 0 or years > 80:
        raise AppError(422, "invalid_years", "Années d'activité : valeur invalide.")

    payment = loan.monthly_payment(amount, months)
    try:
        scoring = client.score_credit(ScoringInput(
            amount=amount, duration_months=months, monthly_payment=payment, purpose=purpose,
            monthly_income=income, monthly_expenses=expenses, existing_debts=debts, activity_years=years))
    except (HalisiRejected, HalisiUnavailable, HalisiBadResponse) as exc:
        raise map_halisi_error(exc)

    request_id = uuid.uuid4().hex
    result = {
        "recommendation": scoring.recommendation,
        "max_recommended_amount": scoring.max_recommended_amount,
        "factors": [asdict(f) for f in scoring.factors],
        "advice": scoring.advice,
    }
    conn.execute(
        """INSERT INTO credit_requests(id, user_id, amount, duration_months, purpose, monthly_income,
           monthly_expenses, existing_debts, activity_years, monthly_payment, score, risk_level,
           repay_probability, result_json, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (request_id, user_id, amount, months, purpose, income, expenses, debts, years, payment,
         scoring.score, scoring.risk_level, scoring.repay_probability, json.dumps(result, ensure_ascii=False),
         iso(utcnow())))
    row = conn.execute("SELECT * FROM credit_requests WHERE id = ?", (request_id,)).fetchone()
    return serialize(row)


def list_requests(conn: sqlite3.Connection, user_id: str) -> list[dict]:
    rows = conn.execute("SELECT * FROM credit_requests WHERE user_id = ? ORDER BY created_at DESC, rowid DESC",
                        (user_id,)).fetchall()
    return [serialize(r) for r in rows]


def get_request(conn: sqlite3.Connection, user_id: str, request_id: str) -> dict:
    row = conn.execute("SELECT * FROM credit_requests WHERE id = ? AND user_id = ?",
                       (request_id, user_id)).fetchone()
    if row is None:
        raise AppError(404, "not_found", "Demande introuvable.")
    return serialize(row)
