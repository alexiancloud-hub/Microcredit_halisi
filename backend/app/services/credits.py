"""Demandes d'évaluation du risque de crédit (Small Business Growth, USD)."""
from __future__ import annotations

import json
import math
import sqlite3
import uuid

from ..errors import AppError
from ..halisi.base import HalisiBadResponse, HalisiClient, HalisiRejected, HalisiUnavailable, ScoringInput
from ..security import iso, utcnow
from . import loan
from .users import consume_verification_token, map_halisi_error


def _positive_number(value, field: str, label: str) -> float:
    if isinstance(value, bool):
        raise AppError(422, f"invalid_{field}", f"{label} : valeur manquante ou invalide.")
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise AppError(422, f"invalid_{field}", f"{label} : valeur manquante ou invalide.")
    if not math.isfinite(number) or number <= 0:
        raise AppError(422, f"invalid_{field}", f"{label} doit être un nombre positif en USD.")
    return round(number, 2)


def serialize(row: sqlite3.Row) -> dict:
    extra = json.loads(row["result_json"]) if row["result_json"] else {}
    answers = json.loads(row["answers_json"]) if row["answers_json"] else {}
    return {
        "id": row["id"],
        "status": "evaluated",
        "loan_type": row["loan_type"],
        "currency": row["currency"],
        "loan_amount": row["loan_amount"],
        "annual_income": row["annual_income"],
        "answers": answers,
        "risk_level": row["risk_level"],
        "final_risk_level": row["final_risk_level"],
        "final_interest_rate": row["final_interest_rate"],
        "financial_risk_floor": extra.get("financial_risk_floor"),
        "decision_reason": row["decision_reason"],
        "advisory": row["advisory"],
        "application": extra.get("application", {}),
        "created_at": row["created_at"],
    }


def create_request(
    conn: sqlite3.Connection,
    client: HalisiClient,
    user_id: str,
    *,
    currency: str = loan.CURRENCY,
    loan_amount,
    annual_income,
    answers: dict[str, str] | None,
    verification_token: str | None = None,
) -> dict:
    clean_currency = (currency or "").strip().upper()
    if clean_currency != loan.CURRENCY:
        raise AppError(422, "invalid_currency", "Seule la devise USD est acceptée (aucune conversion).")

    amount = _positive_number(loan_amount, "loan_amount", "Montant demandé (USD)")
    income = _positive_number(annual_income, "annual_income", "Revenu annuel (USD)")

    if not isinstance(answers, dict):
        raise AppError(422, "invalid_answers", "Veuillez répondre aux 10 questions du formulaire.")

    missing = [qid for qid in loan.QUESTION_IDS if qid not in answers or not str(answers[qid]).strip()]
    extra_keys = [k for k in answers.keys() if k not in loan.ACCEPTED_ANSWERS]
    if missing or extra_keys:
        raise AppError(
            422,
            "invalid_question_ids",
            "Toutes les questions (q001 à q010) sont obligatoires, sans champ supplémentaire.",
        )

    clean_answers: dict[str, str] = {}
    for qid in loan.QUESTION_IDS:
        val = answers[qid]
        if not isinstance(val, str) or val not in loan.ACCEPTED_ANSWERS[qid]:
            q_label = loan.QUESTIONS_BY_ID[qid].label_fr
            raise AppError(422, "invalid_answer", f"Réponse invalide pour « {q_label} » ({qid}).")
        clean_answers[qid] = val

    consume_verification_token(conn, user_id, verification_token)

    try:
        scoring = client.score_credit(
            ScoringInput(
                currency=loan.CURRENCY,
                loan_amount=amount,
                annual_income=income,
                answers=clean_answers,
            )
        )
    except (HalisiRejected, HalisiUnavailable, HalisiBadResponse) as exc:
        raise map_halisi_error(exc)

    request_id = uuid.uuid4().hex
    extra = {
        "financial_risk_floor": scoring.financial_risk_floor,
        "application": scoring.application,
    }
    conn.execute(
        """INSERT INTO credit_requests(
            id, user_id, loan_type, currency, loan_amount, annual_income,
            answers_json, risk_level, final_risk_level, final_interest_rate,
            decision_reason, advisory, result_json, created_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (
            request_id,
            user_id,
            scoring.loan_type,
            loan.CURRENCY,
            amount,
            income,
            json.dumps(clean_answers, ensure_ascii=False),
            scoring.risk_level,
            scoring.final_risk_level,
            scoring.final_interest_rate,
            scoring.decision_reason,
            scoring.advisory,
            json.dumps(extra, ensure_ascii=False),
            iso(utcnow()),
        ),
    )
    row = conn.execute("SELECT * FROM credit_requests WHERE id = ?", (request_id,)).fetchone()
    return serialize(row)


def list_requests(conn: sqlite3.Connection, user_id: str) -> list[dict]:
    rows = conn.execute(
        "SELECT * FROM credit_requests WHERE user_id = ? ORDER BY created_at DESC, rowid DESC",
        (user_id,),
    ).fetchall()
    return [serialize(r) for r in rows]


def get_request(conn: sqlite3.Connection, user_id: str, request_id: str) -> dict:
    row = conn.execute(
        "SELECT * FROM credit_requests WHERE id = ? AND user_id = ?",
        (request_id, user_id),
    ).fetchone()
    if row is None:
        raise AppError(404, "not_found", "Demande introuvable.")
    return serialize(row)
