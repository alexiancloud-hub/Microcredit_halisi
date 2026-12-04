import base64
import unittest

from app.errors import AppError
from app.halisi.mock import MockHalisiClient
from app.services import credits, users
from tests.helpers import fake_selfie_b64, memory_conn, register_args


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


def credit_args(**over):
    args = dict(
        currency="USD",
        loan_amount=100,
        annual_income=1000,
        answers=dict(OPTIMAL_ANSWERS),
    )
    args.update(over)
    return args


class RegistrationAndVerificationTests(unittest.TestCase):
    def setUp(self):
        self.conn = memory_conn()
        self.client = MockHalisiClient("normal")

    def test_register_stores_identifier_and_signature_and_allows_login_and_verify(self):
        user, token = users.register(self.conn, self.client, **register_args())
        self.assertEqual(user["phone"], "+243971234567")
        self.assertEqual(user["first_name"], "Alexian")
        self.assertEqual(users.user_from_token(self.conn, token)["id"], user["id"])

        row = self.conn.execute("SELECT face_id, face_signature FROM users WHERE id = ?", (user["id"],)).fetchone()
        self.assertTrue(row["face_id"])
        self.assertEqual(len(row["face_signature"]), 128)

        user2, token2 = users.login_face(self.conn, self.client, phone="0971234567", selfie_b64=fake_selfie_b64(b"y"))
        self.assertEqual(user2["id"], user["id"])
        self.assertNotEqual(token, token2)

        ver = users.verify_face_for_user(self.conn, self.client, user["id"], selfie_b64=fake_selfie_b64(b"z"))
        self.assertTrue(ver["match"])
        self.assertEqual(ver["status"], "verified")
        self.assertTrue(ver["verification_token"])

    def test_verify_face_mismatch_returns_match_false(self):
        user, _ = users.register(self.conn, self.client, **register_args())
        ver = users.verify_face_for_user(self.conn, MockHalisiClient("mismatch"), user["id"], selfie_b64=fake_selfie_b64())
        self.assertFalse(ver["match"])
        self.assertEqual(ver["status"], "failed")
        self.assertIsNone(ver["verification_token"])

    def test_consent_required_on_register(self):
        with self.assertRaises(AppError) as ctx:
            users.register(self.conn, self.client, **register_args(consent=False))
        self.assertEqual(ctx.exception.code, "consent_required")

    def test_duplicate_phone(self):
        users.register(self.conn, self.client, **register_args())
        with self.assertRaises(AppError) as ctx:
            users.register(self.conn, self.client, **register_args())
        self.assertEqual(ctx.exception.code, "phone_exists")

    def test_missing_or_invalid_data(self):
        cases = [
            (dict(full_name=""), "invalid_name"),
            (dict(address=""), "invalid_address"),
            (dict(phone="12"), "invalid_phone"),
            (dict(birth_date="14/05/1994"), "invalid_birth_date"),
            (dict(birth_date="2015-01-01"), "underage"),
            (dict(selfie_b64=""), "missing_photo"),
        ]
        for over, code in cases:
            with self.subTest(code=code):
                with self.assertRaises(AppError) as ctx:
                    users.register(self.conn, self.client, **register_args(**over))
                self.assertEqual(ctx.exception.code, code)

    def test_png_and_unreadable_photo_are_rejected(self):
        png_b64 = base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"x" * 3000).decode()
        with self.assertRaises(AppError) as ctx_png:
            users.register(self.conn, self.client, **register_args(selfie_b64=png_b64))
        self.assertEqual(ctx_png.exception.code, "invalid_image_format")

        bad = base64.b64encode(b"not an image at all" * 200).decode()
        with self.assertRaises(AppError) as ctx_bad:
            users.register(self.conn, self.client, **register_args(selfie_b64=bad))
        self.assertEqual(ctx_bad.exception.code, "invalid_image_format")

    def test_data_uri_jpeg_accepted(self):
        user, _ = users.register(
            self.conn,
            self.client,
            **register_args(selfie_b64="data:image/jpeg;base64," + fake_selfie_b64()),
        )
        self.assertTrue(user["id"])

    def test_unknown_phone_and_mismatch_share_generic_error(self):
        users.register(self.conn, self.client, **register_args())
        with self.assertRaises(AppError) as a:
            users.login_face(self.conn, self.client, phone="+243991234567", selfie_b64=fake_selfie_b64())
        with self.assertRaises(AppError) as b:
            users.login_face(self.conn, MockHalisiClient("mismatch"), phone="+243971234567", selfie_b64=fake_selfie_b64())
        self.assertEqual(a.exception.message, b.exception.message)
        self.assertEqual(b.exception.status_code, 401)

    def test_invalid_token(self):
        with self.assertRaises(AppError) as ctx:
            users.user_from_token(self.conn, "nope")
        self.assertEqual(ctx.exception.status_code, 401)

    def test_halisi_timeout_and_unexpected_response(self):
        with self.assertRaises(AppError) as t:
            users.register(self.conn, MockHalisiClient("timeout"), **register_args())
        self.assertEqual(t.exception.status_code, 503)
        with self.assertRaises(AppError) as u:
            users.register(self.conn, MockHalisiClient("unexpected"), **register_args())
        self.assertEqual(u.exception.status_code, 502)
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM users").fetchone()[0], 0)


class CreditTests(unittest.TestCase):
    def setUp(self):
        self.conn = memory_conn()
        self.client = MockHalisiClient("normal")
        self.user, _ = users.register(self.conn, self.client, **register_args())

    def test_create_list_get_with_verification_token(self):
        ver = users.verify_face_for_user(self.conn, self.client, self.user["id"], selfie_b64=fake_selfie_b64())
        c = credits.create_request(
            self.conn,
            self.client,
            self.user["id"],
            verification_token=ver["verification_token"],
            **credit_args(),
        )
        self.assertEqual(c["loan_type"], "Small Business Growth")
        self.assertEqual(c["currency"], "USD")
        self.assertEqual(c["risk_level"], "low")
        self.assertEqual(c["final_interest_rate"], "16%")
        self.assertTrue(c["advisory"])
        listed = credits.list_requests(self.conn, self.user["id"])
        self.assertEqual([x["id"] for x in listed], [c["id"]])
        self.assertEqual(credits.get_request(self.conn, self.user["id"], c["id"])["final_risk_level"], "Low Risk")

        # Le jeton de vérification est à usage unique
        with self.assertRaises(AppError) as reused:
            credits.create_request(
                self.conn,
                self.client,
                self.user["id"],
                verification_token=ver["verification_token"],
                **credit_args(),
            )
        self.assertEqual(reused.exception.code, "verification_required")

    def test_other_user_cannot_read_request(self):
        c = credits.create_request(self.conn, self.client, self.user["id"], **credit_args())
        other, _ = users.register(self.conn, self.client, **register_args(phone="+243 81 555 0000"))
        with self.assertRaises(AppError) as ctx:
            credits.get_request(self.conn, other["id"], c["id"])
        self.assertEqual(ctx.exception.status_code, 404)

    def test_validation(self):
        bad_answers_missing = dict(OPTIMAL_ANSWERS)
        del bad_answers_missing["q010"]
        bad_answers_extra = dict(OPTIMAL_ANSWERS)
        bad_answers_extra["q011"] = "0.1"
        bad_answers_val = dict(OPTIMAL_ANSWERS)
        bad_answers_val["q002"] = "Propriétaire"  # doit être en anglais "Owner"

        cases = [
            (dict(currency="CDF"), "invalid_currency"),
            (dict(loan_amount=0), "invalid_loan_amount"),
            (dict(loan_amount=-10), "invalid_loan_amount"),
            (dict(loan_amount=None), "invalid_loan_amount"),
            (dict(annual_income=0), "invalid_annual_income"),
            (dict(annual_income=None), "invalid_annual_income"),
            (dict(answers=None), "invalid_answers"),
            (dict(answers=bad_answers_missing), "invalid_question_ids"),
            (dict(answers=bad_answers_extra), "invalid_question_ids"),
            (dict(answers=bad_answers_val), "invalid_answer"),
        ]
        for over, code in cases:
            with self.subTest(code=code, over=over):
                with self.assertRaises(AppError) as ctx:
                    credits.create_request(self.conn, self.client, self.user["id"], **credit_args(**over))
                self.assertEqual(ctx.exception.code, code)

    def test_scoring_service_down(self):
        with self.assertRaises(AppError) as ctx:
            credits.create_request(self.conn, MockHalisiClient("timeout"), self.user["id"], **credit_args())
        self.assertEqual(ctx.exception.status_code, 503)
        self.assertEqual(credits.list_requests(self.conn, self.user["id"]), [])


if __name__ == "__main__":
    unittest.main()
