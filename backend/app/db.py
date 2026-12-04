"""Accès SQLite (stdlib uniquement, aucune dépendance)."""
from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from typing import Iterator

from .config import get_settings

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    address TEXT NOT NULL,
    face_id TEXT NOT NULL,
    face_signature TEXT NOT NULL DEFAULT '',
    consent_accepted INTEGER NOT NULL DEFAULT 1,
    avatar BLOB,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS biometric_verifications (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS credit_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    loan_type TEXT NOT NULL,
    currency TEXT NOT NULL,
    loan_amount REAL NOT NULL,
    annual_income REAL NOT NULL,
    answers_json TEXT NOT NULL,
    risk_level TEXT NOT NULL,
    final_risk_level TEXT NOT NULL,
    final_interest_rate TEXT NOT NULL,
    decision_reason TEXT NOT NULL,
    advisory TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_credit_user ON credit_requests(user_id, created_at DESC);
"""


def _table_columns(conn: sqlite3.Connection, table: str) -> set[str]:
    rows = conn.execute(f"PRAGMA table_info({table})").fetchall()
    return {r["name"] for r in rows}


def _migrate(conn: sqlite3.Connection) -> None:
    user_cols = _table_columns(conn, "users")
    if user_cols:
        if "face_signature" not in user_cols:
            conn.execute("ALTER TABLE users ADD COLUMN face_signature TEXT NOT NULL DEFAULT ''")
        if "consent_accepted" not in user_cols:
            conn.execute("ALTER TABLE users ADD COLUMN consent_accepted INTEGER NOT NULL DEFAULT 1")

    credit_cols = _table_columns(conn, "credit_requests")
    if credit_cols and "loan_amount" not in credit_cols:
        # Migration douce d'une base existante v0 (FC) vers le schéma HALISI v1.0 (USD)
        legacy_rows = conn.execute("SELECT * FROM credit_requests").fetchall()
        conn.execute("DROP TABLE credit_requests")
        conn.executescript(SCHEMA)
        for r in legacy_rows:
            try:
                old_res = json.loads(r["result_json"]) if r["result_json"] else {}
            except ValueError:
                old_res = {}
            risk = r["risk_level"] if r["risk_level"] in ("low", "medium", "high") else "medium"
            rate = {"low": "16%", "medium": "22%", "high": "28%"}[risk]
            label = {"low": "Low Risk", "medium": "Medium Risk", "high": "High Risk"}[risk]
            reason = str(old_res.get("recommendation") or "Migrated legacy assessment.")
            advisory = "Prototype assessment only; not a loan approval or rejection."
            result_payload = {
                "financial_risk_floor": None,
                "application": {
                    "currency": "USD",
                    "loan_amount": float(r["amount"]),
                    "annual_income": float(r["monthly_income"]) * 12,
                },
            }
            conn.execute(
                """INSERT INTO credit_requests(
                    id, user_id, loan_type, currency, loan_amount, annual_income,
                    answers_json, risk_level, final_risk_level, final_interest_rate,
                    decision_reason, advisory, result_json, created_at
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    r["id"],
                    r["user_id"],
                    "Small Business Growth",
                    "USD",
                    float(r["amount"]),
                    float(r["monthly_income"]) * 12,
                    "{}",
                    risk,
                    label,
                    rate,
                    reason,
                    advisory,
                    json.dumps(result_payload, ensure_ascii=False),
                    r["created_at"],
                ),
            )


def connect(path: str | None = None) -> sqlite3.Connection:
    path = path or get_settings().database_path
    if path != ":memory:":
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(path: str | None = None) -> None:
    conn = connect(path)
    try:
        conn.executescript(SCHEMA)
        _migrate(conn)
        conn.commit()
    finally:
        conn.close()


@contextmanager
def get_conn(path: str | None = None) -> Iterator[sqlite3.Connection]:
    conn = connect(path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
