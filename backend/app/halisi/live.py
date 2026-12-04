"""Client des VRAIES API Halisi.

⚠️  À adapter avec la documentation officielle (fournie le jour du hackathon) :
    - chemins des endpoints  -> variables HALISI_*_PATH dans .env
    - authentification       -> HALISI_AUTH_HEADER / HALISI_AUTH_PREFIX / HALISI_API_KEY
    - format des requêtes    -> fonctions _build_* ci-dessous
    - format des réponses    -> fonctions _parse_* ci-dessous

Seules ces fonctions changent : routes, base de données et application mobile
restent identiques. Aucune clé n'est écrite dans le code (fichier .env uniquement).
"""
from __future__ import annotations

import base64
import json
import socket
import urllib.error
import urllib.request

from ..config import Settings
from .base import (EnrollResult, Factor, HalisiBadResponse, HalisiClient, HalisiRejected,
                   HalisiUnavailable, ScoringInput, ScoringResult, VerifyResult)


class LiveHalisiClient(HalisiClient):
    def __init__(self, settings: Settings):
        if not settings.halisi_base_url or not settings.halisi_api_key:
            raise HalisiUnavailable("HALISI_BASE_URL / HALISI_API_KEY non configurés")
        self.s = settings

    # ---------- transport ----------
    def _post(self, path: str, payload: dict) -> dict:
        url = self.s.halisi_base_url + path
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            self.s.halisi_auth_header: f"{self.s.halisi_auth_prefix} {self.s.halisi_api_key}".strip(),
        }
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=self.s.halisi_timeout) as resp:
                raw = resp.read()
        except urllib.error.HTTPError as exc:
            if 400 <= exc.code < 500:
                raise HalisiRejected(f"Requête refusée par Halisi (HTTP {exc.code})") from exc
            raise HalisiUnavailable(f"Halisi indisponible (HTTP {exc.code})") from exc
        except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError) as exc:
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
        data = self._post(self.s.enroll_path, {"image": base64.b64encode(image).decode()})  # À ADAPTER
        try:
            return EnrollResult(face_id=str(data["face_id"]), quality=float(data.get("quality", 1.0)))  # À ADAPTER
        except (KeyError, TypeError, ValueError) as exc:
            raise HalisiBadResponse("Champ face_id manquant") from exc

    def verify_face(self, face_id: str, image: bytes) -> VerifyResult:
        data = self._post(self.s.verify_path,
                          {"face_id": face_id, "image": base64.b64encode(image).decode()})  # À ADAPTER
        try:
            return VerifyResult(match=bool(data["match"]), confidence=float(data.get("confidence", 0)))  # À ADAPTER
        except (KeyError, TypeError, ValueError) as exc:
            raise HalisiBadResponse("Champ match manquant") from exc

    # ---------- scoring ----------
    def score_credit(self, data: ScoringInput) -> ScoringResult:
        payload = {  # À ADAPTER aux noms de champs Halisi
            "amount": data.amount,
            "duration_months": data.duration_months,
            "purpose": data.purpose,
            "monthly_income": data.monthly_income,
            "monthly_expenses": data.monthly_expenses,
            "existing_debts": data.existing_debts,
            "activity_years": data.activity_years,
        }
        res = self._post(self.s.scoring_path, payload)
        try:
            score = int(res["score"])  # À ADAPTER
            risk = str(res["risk_level"])  # low | medium | high
            if risk not in ("low", "medium", "high"):
                raise ValueError(risk)
            return ScoringResult(
                score=max(0, min(100, score)),
                risk_level=risk,
                repay_probability=float(res.get("repay_probability", score / 100)),
                recommendation=str(res.get("recommendation", "")),
                max_recommended_amount=int(res.get("max_recommended_amount", 0)),
                factors=[Factor(str(f["label"]), str(f.get("impact", "neutral")), str(f.get("detail", "")))
                         for f in res.get("factors", [])],
                advice=[str(a) for a in res.get("advice", [])],
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise HalisiBadResponse("Réponse de scoring invalide") from exc
