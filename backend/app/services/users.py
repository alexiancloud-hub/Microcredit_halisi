"""Inscription, connexion par le visage et sessions (logique métier, sans dépendance web)."""
from __future__ import annotations

import base64
import binascii
import re
import sqlite3
import uuid
from datetime import date, datetime

from ..config import get_settings
from ..errors import AppError
from ..halisi.base import (HalisiBadResponse, HalisiClient, HalisiRejected, HalisiUnavailable)
from ..security import expiry, hash_token, iso, new_token, utcnow

PHONE_RE = re.compile(r"^\+243[89]\d{8}$")
GENERIC_LOGIN_ERROR = "Numéro ou visage non reconnu. Vérifiez votre numéro et reprenez un selfie net."


def map_halisi_error(exc: Exception) -> AppError:
    if isinstance(exc, HalisiRejected):
        return AppError(422, "face_rejected", str(exc))
    if isinstance(exc, HalisiUnavailable):
        return AppError(503, "service_unavailable",
                        "Le service Halisi est momentanément indisponible. Réessayez dans un instant.")
    if isinstance(exc, HalisiBadResponse):
        return AppError(502, "bad_upstream_response",
                        "Le service Halisi a renvoyé une réponse inattendue. Réessayez plus tard.")
    return AppError(500, "internal_error", "Une erreur est survenue. Réessayez.")


def decode_image(b64: str) -> bytes:
    if not b64:
        raise AppError(422, "missing_photo", "Le selfie est obligatoire.")
    if "," in b64[:80]:  # data:image/jpeg;base64,xxxx
        b64 = b64.split(",", 1)[1]
    try:
        data = base64.b64decode(b64, validate=False)
    except (binascii.Error, ValueError):
        raise AppError(422, "invalid_photo", "La photo est illisible. Reprenez un selfie.")
    if len(data) > get_settings().max_image_bytes:
        raise AppError(413, "photo_too_large", "La photo est trop lourde. Reprenez un selfie.")
    return data


def normalize_phone(raw: str) -> str:
    digits = re.sub(r"[\s().-]", "", raw or "")
    if digits.startswith("00243"):
        digits = "+" + digits[2:]
    elif digits.startswith("243") and len(digits) == 12:
        digits = "+" + digits
    elif digits.startswith("0") and len(digits) == 10:
        digits = "+243" + digits[1:]
    elif len(digits) == 9 and digits[0] in "89":
        digits = "+243" + digits
    if not PHONE_RE.match(digits):
        raise AppError(422, "invalid_phone", "Numéro invalide. Exemple : +243 97 123 4567.")
    return digits


def parse_birth_date(raw: str) -> str:
    try:
        d = datetime.strptime(raw, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        raise AppError(422, "invalid_birth_date", "Date de naissance invalide (JJ/MM/AAAA).")
    today = date.today()
    age = today.year - d.year - ((today.month, today.day) < (d.month, d.day))
    if age < 18:
        raise AppError(422, "underage", "Vous devez avoir au moins 18 ans pour demander un microcrédit.")
    if age > 110:
        raise AppError(422, "invalid_birth_date", "Date de naissance invalide.")
    return raw


def user_public(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "full_name": row["full_name"],
        "first_name": row["full_name"].split()[0] if row["full_name"].strip() else "",
        "birth_date": row["birth_date"],
        "phone": row["phone"],
        "address": row["address"],
        "verified": True,
        "created_at": row["created_at"],
    }


def create_session(conn: sqlite3.Connection, user_id: str) -> str:
    token = new_token()
    conn.execute("INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?,?,?)",
                 (hash_token(token), user_id, expiry(get_settings().session_days)))
    return token


def user_from_token(conn: sqlite3.Connection, token: str | None) -> sqlite3.Row:
    if not token:
        raise AppError(401, "unauthorized", "Session expirée. Veuillez vous reconnecter.")
    row = conn.execute(
        "SELECT u.*, s.expires_at AS exp FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
        (hash_token(token),)).fetchone()
    if row is None or row["exp"] < iso(utcnow()):
        raise AppError(401, "unauthorized", "Session expirée. Veuillez vous reconnecter.")
    return row


def register(conn: sqlite3.Connection, client: HalisiClient, *, full_name: str, birth_date: str,
             phone: str, address: str, selfie_b64: str) -> tuple[dict, str]:
    full_name = (full_name or "").strip()
    address = (address or "").strip()
    if len(full_name) < 3 or " " not in full_name:
        raise AppError(422, "invalid_name", "Entrez votre prénom et votre nom.")
    if len(address) < 5:
        raise AppError(422, "invalid_address", "Entrez votre adresse (quartier, avenue, ville).")
    birth_date = parse_birth_date(birth_date)
    phone = normalize_phone(phone)
    image = decode_image(selfie_b64)

    if conn.execute("SELECT 1 FROM users WHERE phone = ?", (phone,)).fetchone():
        raise AppError(409, "phone_exists", "Ce numéro est déjà inscrit. Utilisez « Se connecter ».")

    try:
        enrolled = client.enroll_face(image)
    except (HalisiRejected, HalisiUnavailable, HalisiBadResponse) as exc:
        raise map_halisi_error(exc)

    user_id = uuid.uuid4().hex
    conn.execute(
        "INSERT INTO users(id, full_name, birth_date, phone, address, face_id, avatar, created_at) VALUES (?,?,?,?,?,?,?,?)",
        (user_id, full_name, birth_date, phone, address, enrolled.face_id, image, iso(utcnow())))
    token = create_session(conn, user_id)
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return user_public(row), token


def login_face(conn: sqlite3.Connection, client: HalisiClient, *, phone: str, selfie_b64: str) -> tuple[dict, str]:
    phone = normalize_phone(phone)
    image = decode_image(selfie_b64)
    row = conn.execute("SELECT * FROM users WHERE phone = ?", (phone,)).fetchone()
    if row is None:
        raise AppError(401, "face_mismatch", GENERIC_LOGIN_ERROR)
    try:
        result = client.verify_face(row["face_id"], image)
    except (HalisiRejected, HalisiUnavailable, HalisiBadResponse) as exc:
        raise map_halisi_error(exc)
    if not result.match:
        raise AppError(401, "face_mismatch", GENERIC_LOGIN_ERROR)
    return user_public(row), create_session(conn, row["id"])
