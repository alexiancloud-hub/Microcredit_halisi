import io
import json
import unittest
import urllib.error
from unittest.mock import patch

from app.config import Settings
from app.halisi.base import HalisiBadResponse, HalisiRejected, HalisiUnavailable, ScoringInput
from app.halisi.live import LiveHalisiClient
from app.halisi.mock_scoring import compute_score
from app.services import loan
from tests.helpers import FAKE_JPEG


OPTIMAL_ANSWERS = {
    "q001": "less than 12 months",
    "q002": "Owner",
    "q003": "Always repaid on time",
    "q004": "No existing debt",
    "q005": "Stable throughout the year",
    "q006": "More than 6 months of expenses",
    "q007": "Multiple independent income sources",
    "q008": "Increasing",
    "q009": "Consistently positive",
    "q010": "Diversified customer base",
}


def make_input(loan_amount=100, annual_income=1000, **answer_overrides):
    answers = dict(OPTIMAL_ANSWERS)
    answers.update(answer_overrides)
    return ScoringInput(currency="USD", loan_amount=loan_amount, annual_income=annual_income, answers=answers)


def live_settings() -> Settings:
    return Settings(
        database_path=":memory:",
        halisi_mode="live",
        mock_scenario="normal",
        halisi_base_url="https://api.halisi.ai/v1",
        halisi_api_key="test-event-key",
        halisi_auth_header="Ocp-Apim-Subscription-Key",
        halisi_auth_prefix="",
        enroll_path="/biometric-enrollment",
        verify_path="/biometric-verification",
        scoring_path="/credit-risk-assessment",
        halisi_timeout=10.0,
        session_days=30,
        cors_origins=["*"],
    )


class _FakeResp:
    def __init__(self, body: dict):
        self._raw = json.dumps(body).encode("utf-8")

    def read(self) -> bytes:
        return self._raw

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False


class QuestionnaireAndScoringTests(unittest.TestCase):
    def test_guide_section_07_reference_examples(self):
        # Exemples de test exacts de la page 6 du guide :
        # revenu annuel 1 000 USD -> 100 USD = low (16%), 300 USD = medium (22%), 500 USD = high (28%)
        r_low = compute_score(make_input(loan_amount=100, annual_income=1000))
        self.assertEqual(r_low.risk_level, "low")
        self.assertEqual(r_low.final_risk_level, "Low Risk")
        self.assertEqual(r_low.final_interest_rate, "16%")
        self.assertIsNone(r_low.financial_risk_floor)

        r_med = compute_score(make_input(loan_amount=300, annual_income=1000))
        self.assertEqual(r_med.risk_level, "medium")
        self.assertEqual(r_med.final_risk_level, "Medium Risk")
        self.assertEqual(r_med.final_interest_rate, "22%")
        self.assertEqual(r_med.financial_risk_floor, "medium")

        r_high = compute_score(make_input(loan_amount=500, annual_income=1000))
        self.assertEqual(r_high.risk_level, "high")
        self.assertEqual(r_high.final_risk_level, "High Risk")
        self.assertEqual(r_high.final_interest_rate, "28%")
        self.assertEqual(r_high.financial_risk_floor, "high")

    def test_ratio_boundaries(self):
        # 20% inclus impose minimum medium ; <20% aucun minimum ; >40% high
        self.assertEqual(compute_score(make_input(loan_amount=199, annual_income=1000)).risk_level, "low")
        self.assertEqual(compute_score(make_input(loan_amount=200, annual_income=1000)).risk_level, "medium")
        self.assertEqual(compute_score(make_input(loan_amount=400, annual_income=1000)).risk_level, "medium")
        self.assertEqual(compute_score(make_input(loan_amount=401, annual_income=1000)).risk_level, "high")

    def test_questionnaire_has_exact_ten_questions(self):
        self.assertEqual(loan.QUESTION_IDS, tuple(f"q00{i}" if i < 10 else "q010" for i in range(1, 11)))
        self.assertEqual(loan.ACCEPTED_ANSWERS["q001"], ("less than 12 months", "12-24 months", "Over 24 months"))
        self.assertEqual(loan.ACCEPTED_ANSWERS["q002"], ("Owner", "Tenant"))


class LiveClientContractTests(unittest.TestCase):
    def test_enroll_verify_and_credit_payloads_and_headers(self):
        client = LiveHalisiClient(live_settings())
        seen = []

        def fake_urlopen(req, timeout=0):
            seen.append((req.full_url, dict(req.header_items()), json.loads(req.data.decode())))
            if req.full_url.endswith("/biometric-enrollment"):
                return _FakeResp({
                    "status": "enrolled",
                    "identifier": "00000000-0000-4000-8000-000000000001",
                    "signature": "a" * 128,
                    "bbox": [52, 27, 131, 106],
                    "detection_score": 0.999,
                })
            if req.full_url.endswith("/biometric-verification"):
                return _FakeResp({
                    "status": "verified",
                    "match": True,
                    "score": 0.89,
                    "bbox": [52, 27, 131, 106],
                    "detection_score": 0.99,
                    "message": "Face matched.",
                })
            return _FakeResp({
                "loan_type": "Small Business Growth",
                "riskLevel": "low",
                "final_risk_level": "Low Risk",
                "final_interest_rate": "16%",
                "financial_risk_floor": None,
                "decision_reason": "Risk level determined by knowledge-based scoring.",
                "advisory": "Prototype assessment only; not a loan approval or rejection.",
            })

        with patch("urllib.request.urlopen", side_effect=fake_urlopen):
            enrolled = client.enroll_face(FAKE_JPEG)
            verified = client.verify_face(enrolled.identifier, enrolled.signature, FAKE_JPEG)
            credit = client.score_credit(make_input())

        self.assertEqual(enrolled.identifier, "00000000-0000-4000-8000-000000000001")
        self.assertEqual(enrolled.signature, "a" * 128)
        self.assertTrue(verified.match)
        self.assertEqual(credit.final_interest_rate, "16%")

        # Vérifie URL, en-tête Ocp-Apim-Subscription-Key sans préfixe, et clés JSON exactes
        self.assertEqual(seen[0][0], "https://api.halisi.ai/v1/biometric-enrollment")
        self.assertEqual(list(seen[0][2].keys()), ["image"])
        headers_lower = {k.lower(): v for k, v in seen[0][1].items()}
        self.assertEqual(headers_lower["ocp-apim-subscription-key"], "test-event-key")

        self.assertEqual(seen[1][0], "https://api.halisi.ai/v1/biometric-verification")
        self.assertEqual(set(seen[1][2].keys()), {"image", "identifier", "signature"})

        self.assertEqual(seen[2][0], "https://api.halisi.ai/v1/credit-risk-assessment")
        self.assertEqual(set(seen[2][2].keys()), {"currency", "loan_amount", "annual_income", "answers"})

    def test_error_mapping_and_single_retry_on_500(self):
        client = LiveHalisiClient(live_settings())

        def http_err(code: int, body: dict):
            return urllib.error.HTTPError(
                "https://api.halisi.ai/v1/biometric-enrollment",
                code,
                "err",
                {"X-Request-ID": "req-123"},
                io.BytesIO(json.dumps(body).encode()),
            )

        # 422 face_not_detected -> HalisiRejected (aucune reprise)
        with patch("urllib.request.urlopen", side_effect=http_err(422, {"status": "retry_required", "error": "face_not_detected"})) as m:
            with self.assertRaises(HalisiRejected):
                client.enroll_face(FAKE_JPEG)
            self.assertEqual(m.call_count, 1)

        # 401 clé invalide -> HalisiUnavailable (pas face_rejected, aucune reprise)
        with patch("urllib.request.urlopen", side_effect=http_err(401, {"statusCode": 401, "message": "Access denied"})) as m:
            with self.assertRaises(HalisiUnavailable):
                client.enroll_face(FAKE_JPEG)
            self.assertEqual(m.call_count, 1)

        # 500 -> exactement 1 reprise puis succès
        calls = [0]

        def fail_once_then_ok(req, timeout=0):
            calls[0] += 1
            if calls[0] == 1:
                raise http_err(500, {"error": "processing_failed", "request_id": "req-1"})
            return _FakeResp({"status": "enrolled", "identifier": "id-1", "signature": "b" * 128})

        with patch("time.sleep"), patch("urllib.request.urlopen", side_effect=fail_once_then_ok):
            res = client.enroll_face(FAKE_JPEG)
            self.assertEqual(res.identifier, "id-1")
            self.assertEqual(calls[0], 2)

        # 400 unsupported_loan_type -> HalisiBadResponse
        with patch("urllib.request.urlopen", side_effect=http_err(400, {"error": "unsupported_loan_type"})):
            with self.assertRaises(HalisiBadResponse):
                client.score_credit(make_input())


if __name__ == "__main__":
    unittest.main()
