"""Inscription, connexion par le visage, vérification et sessions."""
from __future__ import annotations

import base64
import binascii
import re
import sqlite3
import uuid
from datetime import date, datetime, timedelta

from ..config import get_settings
from ..errors import AppError
from ..halisi.base import HalisiBadResponse, HalisiClient, HalisiRejected, HalisiUnavailable
from ..security import expiry, hash_token, iso, new_token, utcnow

PHONE_RE = re.compile(r"^\+243[89]\d{8}$")
GENERIC_LOGIN_ERROR = "Numéro ou visage non reconnu. Vérifiez votre numéro et reprenez un selfie net."


def map_halisi_error(exc: Exception) -> AppError:
    if isinstance(exc, HalisiRejected):
        return AppError(422, getattr(exc, "error_code", "face_rejected") or "face_rejected", str(exc))
    if isinstance(exc, HalisiUnavailable):
        return AppError(
            503,
            "service_unavailable",
            "Le service Halisi est momentanément indisponible. Réessayez dans un instant.",
        )
    if isinstance(exc, HalisiBadResponse):
        return AppError(
            502,
            "bad_upstream_response",
            "Le service Halisi a renvoyé une réponse inattendue. Réessayez plus tard.",
        )
    return AppError(500, "internal_error", "Une erreur est survenue. Réessayez.")


def decode_image(b64: str) -> bytes:
    if not b64 or not b64.strip():
        raise AppError(422, "missing_photo", "Le selfie est obligatoire.")
    raw_input = b64.strip()
    if len(raw_input) > get_settings().max_image_b64_chars:
        raise AppError(413, "photo_too_large", "La photo est trop lourde. Reprenez un selfie.")

    payload = raw_input
    if "," in raw_input[:80]:
        header, payload = raw_input.split(",", 1)
        header_low = header.lower()
        if not (header_low.startswith("data:image/jpeg;") or header_low.startswith("data:image/jpg;")):
            raise AppError(422, "invalid_image_format", "Format d'image non supporté. Utilisez une photo JPEG.")

    clean_b64 = re.sub(r"\s+", "", payload)
    if not clean_b64:
        raise AppError(422, "missing_photo", "Le selfie est obligatoire.")

    try:
        data = base64.b64decode(clean_b64, validate=True)
    except (binascii.Error, ValueError):
        raise AppError(422, "invalid_photo", "La photo est illisible. Reprenez un selfie.")

    if len(data) > get_settings().max_image_bytes:
        raise AppError(413, "photo_too_large", "La photo est trop lourde. Reprenez un selfie.")
    if not data.startswith(b"\xff\xd8\xff"):
        raise AppError(422, "invalid_image_format", "Format d'image non supporté. Utilisez une photo JPEG.")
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
    conn.execute(
        "INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?,?,?)",
        (hash_token(token), user_id, expiry(get_settings().session_days)),
    )
    return token


def user_from_token(conn: sqlite3.Connection, token: str | None) -> sqlite3.Row:
    if not token:
        raise AppError(401, "unauthorized", "Session expirée. Veuillez vous reconnecter.")
    row = conn.execute(
        "SELECT u.*, s.expires_at AS exp FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
        (hash_token(token),),
    ).fetchone()
    if row is None or row["exp"] < iso(utcnow()):
        raise AppError(401, "unauthorized", "Session expirée. Veuillez vous reconnecter.")
    return row


def register(
    conn: sqlite3.Connection,
    client: HalisiClient,
    *,
    full_name: str,
    birth_date: str,
    phone: str,
    address: str,
    selfie_b64: str,
    consent: bool = True,
) -> tuple[dict, str]:
    if not consent:
        raise AppError(422, "consent_required", "Votre consentement biométrique est requis pour continuer.")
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
        """INSERT INTO users(
            id, full_name, birth_date, phone, address,
            face_id, face_signature, consent_accepted, avatar, created_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?)""",
        (
            user_id,
            full_name,
            birth_date,
            phone,
            address,
            enrolled.identifier,
            enrolled.signature,
            1,
            image,
            iso(utcnow()),
        ),
    )
    token = create_session(conn, user_id)
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return user_public(row), token


def login_face(
    conn: sqlite3.Connection,
    client: HalisiClient,
    *,
    phone: str,
    selfie_b64: str,
) -> tuple[dict, str]:
    phone = normalize_phone(phone)
    image = decode_image(selfie_b64)
    row = conn.execute("SELECT * FROM users WHERE phone = ?", (phone,)).fetchone()
    if row is None or not row["face_id"] or not row["face_signature"]:
        raise AppError(401, "face_mismatch", GENERIC_LOGIN_ERROR)
    try:
        result = client.verify_face(row["face_id"], row["face_signature"], image)
    except (HalisiRejected, HalisiUnavailable, HalisiBadResponse) as exc:
        raise map_halisi_error(exc)
    if not result.match:
        raise AppError(401, "face_mismatch", GENERIC_LOGIN_ERROR)
    return user_public(row), create_session(conn, row["id"])


def verify_face_for_user(
    conn: sqlite3.Connection,
    client: HalisiClient,
    user_id: str,
    *,
    selfie_b64: str,
) -> dict:
    image = decode_image(selfie_b64)
    row = conn.execute("SELECT face_id, face_signature FROM users WHERE id = ?", (user_id,)).fetchone()
    if row is None or not row["face_id"] or not row["face_signature"]:
        raise AppError(422, "biometric_not_enrolled", "Référence biométrique introuvable. Veuillez vous réinscrire.")
    try:
        result = client.verify_face(row["face_id"], row["face_signature"], image)
    except (HalisiRejected, HalisiUnavailable, HalisiBadResponse) as exc:
        raise map_halisi_error(exc)

    if not result.match:
        return {
            "status": result.status or "failed",
            "match": False,
            "score": result.score,
            "message": "Le visage ne correspond pas à la référence enregistrée. Reprenez une photo nette, de face.",
            "verification_token": None,
        }

    v_token = new_token()
    now = utcnow()
    expires = iso(now + timedelta(minutes=15))
    conn.execute(
        "INSERT INTO biometric_verifications(token_hash, user_id, expires_at, created_at) VALUES (?,?,?,?)",
        (hash_token(v_token), user_id, expires, iso(now)),
    )
    return {
        "status": result.status or "verified",
        "match": True,
        "score": result.score,
        "message": "Identité vérifiée.",
        "verification_token": v_token,
    }


def consume_verification_token(conn: sqlite3.Connection, user_id: str, token: str | None) -> None:
    if not token:
        return
    row = conn.execute(
        "SELECT token_hash, expires_at FROM biometric_verifications WHERE token_hash = ? AND user_id = ?",
        (hash_token(token), user_id),
    ).fetchone()
    if row is None or row["expires_at"] < iso(utcnow()):
        raise AppError(401, "verification_required", "Vérification biométrique expirée. Reprenez un selfie.")
    conn.execute("DELETE FROM biometric_verifications WHERE token_hash = ?", (row["token_hash"],))
