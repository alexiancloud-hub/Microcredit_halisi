"""Simulateur local des API HALISI Finance v1.0 (biométrie faciale + évaluation crédit).

Scénarios (HALISI_MOCK_SCENARIO) pour tester les cas limites du guide :
  normal      parcours normal
  timeout     service injoignable ("connexion interrompue")
  unexpected  réponse inattendue de l'API
  no_face     photo inexploitable (HTTP 422 face_not_detected)
  mismatch    le visage ne correspond pas lors de la vérification (match=false)
"""
from __future__ import annotations

import math
import re
import secrets
import uuid

from ..services.loan import ACCEPTED_ANSWERS, CURRENCY, QUESTION_IDS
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
from .mock_scoring import compute_score

MIN_IMAGE_BYTES = 2_000
SIGNATURE_RE = re.compile(r"^[0-9a-fA-F]{128}$")


def looks_like_jpeg(data: bytes) -> bool:
    return data.startswith(b"\xff\xd8\xff")


class MockHalisiClient(HalisiClient):
    def __init__(self, scenario: str = "normal"):
        self.scenario = scenario
        self._enrolled: dict[str, str] = {}

    def _check_scenario(self) -> None:
        if self.scenario == "timeout":
            raise HalisiUnavailable("Délai dépassé (simulation)")
        if self.scenario == "unexpected":
            raise HalisiBadResponse("Réponse inattendue (simulation)")

    @staticmethod
    def _check_image(image: bytes) -> None:
        if not looks_like_jpeg(image):
            raise HalisiRejected(
                "Format d'image non supporté. Utilisez une photo JPEG.",
                error_code="invalid_image_format",
            )
        if len(image) < MIN_IMAGE_BYTES:
            raise HalisiRejected(
                "La photo est inexploitable. Placez votre visage bien en face, dans un endroit éclairé.",
                error_code="invalid_jpeg",
            )

    def enroll_face(self, image: bytes) -> EnrollResult:
        self._check_scenario()
        self._check_image(image)
        if self.scenario == "no_face":
            raise HalisiRejected(
                "Aucun visage détecté. Prenez une photo nette, de face, avec un seul visage centré et un bon éclairage.",
                error_code="face_not_detected",
            )
        identifier = str(uuid.uuid4())
        signature = secrets.token_hex(64)  # 128 caractères hexadécimaux
        self._enrolled[identifier] = signature
        return EnrollResult(
            identifier=identifier,
            signature=signature,
            status="enrolled",
            bbox=[52, 27, 131, 106],
            detection_score=0.9998,
        )

    def verify_face(self, identifier: str, signature: str, image: bytes) -> VerifyResult:
        self._check_scenario()
        self._check_image(image)
        if self.scenario == "no_face":
            raise HalisiRejected(
                "Aucun visage détecté. Prenez une photo nette, de face, avec un seul visage centré et un bon éclairage.",
                error_code="face_not_detected",
            )
        try:
            uuid.UUID(identifier)
        except (ValueError, TypeError) as exc:
            raise HalisiRejected("Identifiant biométrique invalide.", error_code="invalid_identifier") from exc
        if not SIGNATURE_RE.match(signature or ""):
            raise HalisiRejected("Signature biométrique invalide.", error_code="invalid_signature")

        if self.scenario == "mismatch":
            return VerifyResult(
                match=False,
                status="failed",
                score=0.6484375,
                bbox=[67, 19, 153, 105],
                detection_score=0.999,
                message="Face did not match the enrollment reference. Check the reference and retake the photo if appropriate.",
            )
        return VerifyResult(
            match=True,
            status="verified",
            score=0.89,
            bbox=[52, 27, 131, 106],
            detection_score=0.99,
            message="Face matched.",
        )

    def score_credit(self, data: ScoringInput) -> ScoringResult:
        self._check_scenario()
        if data.currency != CURRENCY:
            raise HalisiRejected("Seule la devise USD est acceptée.", error_code="invalid_currency", field="currency")
        if not math.isfinite(data.loan_amount) or data.loan_amount <= 0:
            raise HalisiRejected("Le montant demandé doit être un nombre positif en USD.", error_code="invalid_number", field="loan_amount")
        if not math.isfinite(data.annual_income) or data.annual_income <= 0:
            raise HalisiRejected("Le revenu annuel doit être un nombre positif en USD.", error_code="invalid_number", field="annual_income")
        if set(data.answers.keys()) != set(QUESTION_IDS):
            raise HalisiRejected("Toutes les questions q001 à q010 sont obligatoires.", error_code="invalid_question_ids", field="answers")
        for qid in QUESTION_IDS:
            if data.answers[qid] not in ACCEPTED_ANSWERS[qid]:
                raise HalisiRejected(
                    f"Réponse invalide pour {qid}.",
                    error_code="invalid_answer",
                    field=f"answers.{qid}",
                )
        return compute_score(data)
