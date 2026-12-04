"""Simulateur local des API Halisi (biométrie faciale + scoring de crédit).

Scénarios (HALISI_MOCK_SCENARIO) pour tester les cas limites du guide :
  normal      parcours normal
  timeout     service injoignable ("connexion interrompue")
  unexpected  réponse inattendue de l'API
  no_face     photo inexploitable (aucun visage net)
  mismatch    le visage ne correspond pas lors de la vérification
"""
from __future__ import annotations

import uuid

from .base import (EnrollResult, HalisiBadResponse, HalisiClient, HalisiRejected,
                   HalisiUnavailable, ScoringInput, ScoringResult, VerifyResult)
from .mock_scoring import compute_score

MIN_IMAGE_BYTES = 2_000


def looks_like_image(data: bytes) -> bool:
    return data.startswith(b"\xff\xd8\xff") or data.startswith(b"\x89PNG\r\n\x1a\n")


class MockHalisiClient(HalisiClient):
    def __init__(self, scenario: str = "normal"):
        self.scenario = scenario
        self._enrolled: dict[str, int] = {}

    def _check_scenario(self) -> None:
        if self.scenario == "timeout":
            raise HalisiUnavailable("Délai dépassé (simulation)")
        if self.scenario == "unexpected":
            raise HalisiBadResponse("Réponse inattendue (simulation)")

    @staticmethod
    def _check_image(image: bytes) -> None:
        if not looks_like_image(image) or len(image) < MIN_IMAGE_BYTES:
            raise HalisiRejected("La photo est inexploitable. Placez votre visage bien en face, dans un endroit éclairé.")

    def enroll_face(self, image: bytes) -> EnrollResult:
        self._check_scenario()
        self._check_image(image)
        if self.scenario == "no_face":
            raise HalisiRejected("Aucun visage net détecté. Retirez lunettes de soleil ou casquette et réessayez.")
        face_id = "hf_" + uuid.uuid4().hex
        self._enrolled[face_id] = len(image)
        quality = round(min(1.0, 0.6 + len(image) / 400_000), 2)
        return EnrollResult(face_id=face_id, quality=quality)

    def verify_face(self, face_id: str, image: bytes) -> VerifyResult:
        self._check_scenario()
        self._check_image(image)
        if self.scenario == "no_face":
            raise HalisiRejected("Aucun visage net détecté. Retirez lunettes de soleil ou casquette et réessayez.")
        if self.scenario == "mismatch" or not face_id.startswith("hf_"):
            return VerifyResult(match=False, confidence=0.12)
        return VerifyResult(match=True, confidence=0.97)

    def score_credit(self, data: ScoringInput) -> ScoringResult:
        self._check_scenario()
        return compute_score(data)
