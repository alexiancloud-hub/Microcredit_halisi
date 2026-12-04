import unittest

from app.errors import AppError
from app.halisi.mock import MockHalisiClient
from app.services import credits, users
from tests.helpers import FAKE_JPEG, fake_selfie_b64, memory_conn, register_args
import base64


def credit_args(**over):
    args = dict(amount=250_000, duration_months=3, purpose="Développement agricole",
                monthly_income=600_000, monthly_expenses=250_000, existing_debts=0, activity_years=3)
    args.update(over)
    return args


class RegistrationTests(unittest.TestCase):
    def setUp(self):
        self.conn = memory_conn()
        self.client = MockHalisiClient("normal")

    def test_register_then_login_with_face(self):
        user, token = users.register(self.conn, self.client, **register_args())
        self.assertEqual(user["phone"], "+243971234567")
        self.assertEqual(user["first_name"], "Alexian")
        self.assertEqual(users.user_from_token(self.conn, token)["id"], user["id"])
        user2, token2 = users.login_face(self.conn, self.client, phone="0971234567", selfie_b64=fake_selfie_b64(b"y"))
        self.assertEqual(user2["id"], user["id"])
        self.assertNotEqual(token, token2)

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

    def test_unreadable_photo_is_rejected(self):
        bad = base64.b64encode(b"not an image at all" * 200).decode()
        with self.assertRaises(AppError) as ctx:
            users.register(self.conn, self.client, **register_args(selfie_b64=bad))
        self.assertEqual(ctx.exception.code, "face_rejected")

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
        # rien n'a été enregistré après ces échecs
        self.assertEqual(self.conn.execute("SELECT COUNT(*) FROM users").fetchone()[0], 0)


class CreditTests(unittest.TestCase):
    def setUp(self):
        self.conn = memory_conn()
        self.client = MockHalisiClient("normal")
        self.user, _ = users.register(self.conn, self.client, **register_args())

    def test_create_list_get(self):
        c = credits.create_request(self.conn, self.client, self.user["id"], **credit_args())
        self.assertEqual(c["monthly_payment"], 85_000)
        self.assertIn(c["risk_level"], ("low", "medium", "high"))
        self.assertTrue(c["factors"] and c["advice"])
        listed = credits.list_requests(self.conn, self.user["id"])
        self.assertEqual([x["id"] for x in listed], [c["id"]])
        self.assertEqual(credits.get_request(self.conn, self.user["id"], c["id"])["score"], c["score"])

    def test_other_user_cannot_read_request(self):
        c = credits.create_request(self.conn, self.client, self.user["id"], **credit_args())
        other, _ = users.register(self.conn, self.client, **register_args(phone="+243 81 555 0000"))
        with self.assertRaises(AppError) as ctx:
            credits.get_request(self.conn, other["id"], c["id"])
        self.assertEqual(ctx.exception.status_code, 404)

    def test_validation(self):
        cases = [
            (dict(amount=10_000), "invalid_amount"),
            (dict(amount=2_000_000), "invalid_amount"),
            (dict(amount=None), "invalid_amount"),
            (dict(duration_months=5), "invalid_duration"),
            (dict(purpose="n'importe quoi"), "invalid_purpose"),
            (dict(monthly_income=0), "invalid_income"),
            (dict(monthly_income=None), "invalid_income"),
            (dict(monthly_expenses=-5), "invalid_expenses"),
            (dict(activity_years=-1), "invalid_years"),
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
