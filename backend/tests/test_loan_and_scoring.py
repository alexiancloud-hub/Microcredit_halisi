import unittest

from app.halisi.base import ScoringInput
from app.halisi.mock_scoring import compute_score
from app.services import loan


def make(amount=250_000, months=3, income=600_000, expenses=250_000, debts=0, years=4):
    return ScoringInput(amount=amount, duration_months=months, monthly_payment=loan.monthly_payment(amount, months),
                        purpose="Développement agricole", monthly_income=income, monthly_expenses=expenses,
                        existing_debts=debts, activity_years=years)


class LoanTests(unittest.TestCase):
    def test_reference_example_from_mockup(self):
        self.assertEqual(loan.monthly_payment(250_000, 3), 85_000)

    def test_other_durations(self):
        self.assertEqual(loan.total_interest(250_000, 6), 10_000)
        self.assertEqual(loan.monthly_payment(250_000, 6), 43_333)
        self.assertEqual(loan.monthly_payment(250_000, 12), 22_500)


class ScoringTests(unittest.TestCase):
    def test_strong_profile_is_low_risk(self):
        r = compute_score(make(income=900_000, expenses=300_000, years=6))
        self.assertEqual(r.risk_level, "low")
        self.assertGreaterEqual(r.score, 70)
        self.assertTrue(r.advice)

    def test_tight_budget_is_high_risk(self):
        r = compute_score(make(amount=800_000, income=300_000, expenses=260_000, years=0))
        self.assertEqual(r.risk_level, "high")
        self.assertLess(r.score, 45)

    def test_medium_profile(self):
        r = compute_score(make(amount=500_000, months=6, income=400_000, expenses=250_000, years=2))
        self.assertIn(r.risk_level, ("medium", "low"))

    def test_score_bounds_and_recommended_amount(self):
        for income in (1, 50_000, 5_000_000):
            r = compute_score(make(income=income, expenses=0))
            self.assertTrue(5 <= r.score <= 98)
            self.assertTrue(r.max_recommended_amount == 0 or loan.MIN_AMOUNT <= r.max_recommended_amount <= loan.MAX_AMOUNT)

    def test_no_budget_gives_zero_recommended_amount(self):
        r = compute_score(make(income=200_000, expenses=200_000))
        self.assertEqual(r.max_recommended_amount, 0)


if __name__ == "__main__":
    unittest.main()
