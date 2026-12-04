import unittest

from app.services.assistant import reply


class AssistantTests(unittest.TestCase):
    def test_documents_answer_has_no_id_card_requirement(self):
        r = reply("Quels sont les documents pour une demande de crédit ?")
        self.assertIn("selfie", r["reply"])
        self.assertIn("aucune carte d'identité", r["reply"])

    def test_accents_and_case_insensitive(self):
        self.assertTrue(reply("COMMENT AMÉLIORER MON SCORE")["is_advice"])

    def test_fallback(self):
        r = reply("xyzzy")
        self.assertFalse(r["is_advice"])
        self.assertTrue(r["suggestions"])


if __name__ == "__main__":
    unittest.main()
