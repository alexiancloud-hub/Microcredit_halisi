"""Client des vraies API HALISI Finance v1.0.

Conforme au Guide d'intégration HALISI Finance API v1.0 :
- Base URL : https://api.halisi.ai/v1
- Auth     : Ocp-Apim-Subscription-Key: YOUR_EVENT_API_KEY
- Endpoints:
  - POST /biometric-enrollment
  - POST /biometric-verification
  - POST /credit-risk-assessment
"""
from __future__ import annotations

import base64
import json
import logging
import math
import socket
import time
import urllib.error
import urllib.request

from ..config import Settings
from ..services.loan import CURRENCY, QUESTION_IDS, RISK_LEVELS
from .base import (
    EnrollResult,
    HalisiBadResponse,
    HalisiClient,
    HalisiRejected,
    HalisiUnavailable,
    ScoringInput,
    ScoringResult,
    VerifyResult,
)

logger = logging.getLogger("halisi.client")

_USER_400_MESSAGES = {
    "missing_image": "La photo est obligatoire. Reprenez un selfie JPEG.",
    "invalid_base64": "La photo est illisible. Reprenez un selfie.",
    "invalid_image_format": "Format d'image non supporté. Utilisez une photo JPEG.",
    "invalid_jpeg": "Image JPEG invalide. Reprenez une photo nette.",
    "image_too_large": "La photo est trop lourde (maximum 6 Mo). Reprenez un selfie.",
    "invalid_image_dimensions": "La résolution de la photo dépasse 16 millions de pixels.",
    "invalid_identifier": "Référence biométrique invalide. Veuillez vous réinscrire.",
    "invalid_signature": "Signature biométrique invalide. Veuillez vous réinscrire.",
    "invalid_currency": "Seule la devise USD est acceptée.",
    "invalid_number": "Montant ou revenu invalide : fournissez un nombre positif.",
    "invalid_ratio": "Le rapport entre le montant demandé et le revenu annuel est invalide.",
    "invalid_answers": "Les réponses au questionnaire sont invalides.",
    "invalid_question_ids": "Toutes les questions (q001 à q010) doivent être renseignées.",
    "invalid_answer": "Une réponse sélectionnée n'est pas reconnue par le service.",
}

_FACE_422_MESSAGE = (
    "Aucun visage détecté. Prenez une photo nette, de face, avec un seul visage centré et un bon éclairage."
)


def _encode_jpeg_b64(image: bytes, max_chars: int) -> str:
    if not image or not image.startswith(b"\xff\xd8\xff"):
        raise HalisiRejected("Format d'image non supporté. Utilisez une photo JPEG.", error_code="invalid_image_format")
    b64 = base64.b64encode(image).decode("ascii")
    if len(b64) > max_chars:
        raise HalisiRejected("La photo est trop lourde. Reprenez un selfie.", error_code="image_too_large")
    return b64


def _parse_int_list(value: object) -> list[int]:
    if not isinstance(value, list):
        return []
    out: list[int] = []
    for item in value:
        try:
            out.append(int(item))
        except (TypeError, ValueError):
            return []
    return out


class LiveHalisiClient(HalisiClient):
    def __init__(self, settings: Settings):
        if not settings.halisi_base_url or not settings.halisi_api_key:
            raise HalisiUnavailable("HALISI_BASE_URL / HALISI_API_KEY non configurés")
        self.s = settings

    def _auth_header_value(self) -> str:
        prefix = self.s.halisi_auth_prefix.strip()
        key = self.s.halisi_api_key.strip()
        return f"{prefix} {key}".strip() if prefix else key

    def _log_diag(self, status: int | str, endpoint: str, error_code: str, request_id: str | None, detail: str = "") -> None:
        # Ne jamais journaliser d'images, signatures, clés ou données financières sensibles.
        logger.warning(
            "Halisi API error status=%s endpoint=%s error=%s request_id=%s%s",
            status,
            endpoint,
            error_code,
            request_id or "-",
            f" detail={detail}" if detail else "",
        )

    def _handle_http_error(self, exc: urllib.error.HTTPError, path: str) -> None:
        raw = b""
        try:
            raw = exc.read()
        except Exception:
            pass
        req_id = exc.headers.get("X-Request-ID") if exc.headers else None
        payload: dict = {}
        if raw:
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, dict):
                    payload = parsed
            except ValueError:
                payload = {}

        err_code = str(payload.get("error") or f"http_{exc.code}")
        req_id = str(payload.get("request_id") or req_id or "") or None
        field = str(payload["field"]) if payload.get("field") else None
        self._log_diag(exc.code, path, err_code, req_id)

        if exc.code == 401:
            raise HalisiUnavailable("Clé d'abonnement HALISI absente, invalide ou inactive.") from exc
        if exc.code == 404:
            raise HalisiBadResponse("Route API HALISI introuvable.") from exc
        if exc.code == 422 or err_code == "face_not_detected" or payload.get("status") == "retry_required":
            raise HalisiRejected(_FACE_422_MESSAGE, error_code="face_not_detected", field=field) from exc
        if exc.code == 429:
            raise HalisiUnavailable("Trop de requêtes vers HALISI. Réessayez dans un instant.") from exc
        if exc.code == 400:
            if err_code in _USER_400_MESSAGES:
                raise HalisiRejected(_USER_400_MESSAGES[err_code], error_code=err_code, field=field) from exc
            if err_code in ("invalid_json", "unsupported_loan_type", "unsupported_species", "invalid_rect"):
                raise HalisiBadResponse(f"Requête incompatible avec HALISI ({err_code}).") from exc
            raise HalisiRejected("Données refusées par le service HALISI. Vérifiez les champs.", error_code=err_code, field=field) from exc
        if 400 <= exc.code < 500:
            raise HalisiRejected(f"Requête refusée par HALISI (HTTP {exc.code}).", error_code=err_code, field=field) from exc
        raise HalisiUnavailable(f"Service HALISI indisponible (HTTP {exc.code}).") from exc

    # ---------- transport ----------
    def _post(self, path: str, payload: dict) -> dict:
        url = self.s.halisi_base_url + path
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            self.s.halisi_auth_header: self._auth_header_value(),
        }
        body = json.dumps(payload).encode("utf-8")

        # Politique de reprise conforme au guide (section 08) :
        # - Pas de reprise sur 400 / 401 / 404 / 422
        # - 1 reprise après un court délai sur 500
        # - Reprises limitées avec attente croissante sur 502 / 503 / 504 / réseau
        backoffs = (0.4, 0.8)
        attempt = 0
        while True:
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=self.s.halisi_timeout) as resp:
                    raw = resp.read()
                break
            except urllib.error.HTTPError as exc:
                if exc.code == 500 and attempt < 1:
                    self._log_diag(exc.code, path, "processing_failed_retry", exc.headers.get("X-Request-ID") if exc.headers else None)
                    time.sleep(backoffs[0])
                    attempt += 1
                    continue
                if exc.code in (502, 503, 504) and attempt < len(backoffs):
                    self._log_diag(exc.code, path, "gateway_retry", exc.headers.get("X-Request-ID") if exc.headers else None)
                    time.sleep(backoffs[attempt])
                    attempt += 1
                    continue
                self._handle_http_error(exc, path)
            except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError) as exc:
                reason = str(getattr(exc, "reason", exc))[:160]
                is_timeout = isinstance(exc, (socket.timeout, TimeoutError)) or "timed out" in reason.lower()
                max_net_retries = 1 if is_timeout else len(backoffs)
                if attempt < max_net_retries:
                    self._log_diag("network", path, "network_retry", None, reason)
                    time.sleep(backoffs[attempt])
                    attempt += 1
                    continue
                self._log_diag("network", path, "network_failed", None, reason)
                raise HalisiUnavailable("Halisi injoignable") from exc

        try:
            data = json.loads(raw)
        except ValueError as exc:
            raise HalisiBadResponse("Réponse Halisi non JSON") from exc
        if not isinstance(data, dict):
            raise HalisiBadResponse("Réponse Halisi inattendue")
        return data

    # ---------- biométrie ----------
    def enroll_face(self, image: bytes) -> EnrollResult:
        b64 = _encode_jpeg_b64(image, self.s.max_image_b64_chars)
        data = self._post(self.s.enroll_path, {"image": b64})
        if data.get("status") == "retry_required" or data.get("error") == "face_not_detected":
            raise HalisiRejected(_FACE_422_MESSAGE, error_code="face_not_detected")
        try:
            status = str(data.get("status", ""))
            identifier = str(data["identifier"]).strip()
            signature = str(data["signature"]).strip()
            if status != "enrolled" or not identifier or not signature:
                raise ValueError("invalid enrollment fields")
            return EnrollResult(
                identifier=identifier,
                signature=signature,
                status=status,
                bbox=_parse_int_list(data.get("bbox")),
                detection_score=float(data.get("detection_score", 1.0)),
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise HalisiBadResponse("Réponse d'inscription biométrique invalide") from exc

    def verify_face(self, identifier: str, signature: str, image: bytes) -> VerifyResult:
        if not identifier or not signature:
            raise HalisiRejected("Référence biométrique manquante. Veuillez vous réinscrire.", error_code="invalid_identifier")
        b64 = _encode_jpeg_b64(image, self.s.max_image_b64_chars)
        data = self._post(
            self.s.verify_path,
            {"image": b64, "identifier": identifier, "signature": signature},
        )
        status = str(data.get("status", ""))
        if status == "retry_required" or data.get("error") == "face_not_detected":
            raise HalisiRejected(_FACE_422_MESSAGE, error_code="face_not_detected")
        if "match" not in data or not isinstance(data["match"], bool):
            raise HalisiBadResponse("Champ match manquant ou invalide")
        try:
            return VerifyResult(
                match=data["match"],
                status=status or ("verified" if data["match"] else "failed"),
                score=float(data.get("score") or 0.0),
                bbox=_parse_int_list(data.get("bbox")),
                detection_score=float(data.get("detection_score") or 0.0),
                message=str(data.get("message") or ""),
            )
        except (TypeError, ValueError) as exc:
            raise HalisiBadResponse("Réponse de vérification biométrique invalide") from exc

    # ---------- scoring ----------
    def score_credit(self, data: ScoringInput) -> ScoringResult:
        if data.currency != CURRENCY:
            raise HalisiRejected("Seule la devise USD est acceptée.", error_code="invalid_currency", field="currency")
        if not math.isfinite(data.loan_amount) or data.loan_amount <= 0:
            raise HalisiRejected("Le montant demandé doit être un nombre positif en USD.", error_code="invalid_number", field="loan_amount")
        if not math.isfinite(data.annual_income) or data.annual_income <= 0:
            raise HalisiRejected("Le revenu annuel doit être un nombre positif en USD.", error_code="invalid_number", field="annual_income")
        if set(data.answers.keys()) != set(QUESTION_IDS):
            raise HalisiRejected("Toutes les questions q001 à q010 sont obligatoires.", error_code="invalid_question_ids", field="answers")

        # Exactement les 4 champs de premier niveau exigés par la documentation (jamais loan_type, q011 ni q012)
        payload = {
            "currency": CURRENCY,
            "loan_amount": data.loan_amount,
            "annual_income": data.annual_income,
            "answers": {qid: str(data.answers[qid]) for qid in QUESTION_IDS},
        }
        res = self._post(self.s.scoring_path, payload)
        try:
            risk = str(res["riskLevel"]).lower()
            if risk not in RISK_LEVELS:
                raise ValueError(risk)
            floor = res.get("financial_risk_floor")
            application = res.get("application") if isinstance(res.get("application"), dict) else {}
            return ScoringResult(
                loan_type=str(res.get("loan_type") or "Small Business Growth"),
                risk_level=risk,
                final_risk_level=str(res.get("final_risk_level") or f"{risk.title()} Risk"),
                final_interest_rate=str(res.get("final_interest_rate") or ""),
                financial_risk_floor=str(floor) if floor is not None else None,
                decision_reason=str(res.get("decision_reason") or ""),
                advisory=str(res.get("advisory") or "Prototype assessment only; not a loan approval or rejection."),
                application=application,
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise HalisiBadResponse("Réponse d'évaluation de crédit invalide") from exc
