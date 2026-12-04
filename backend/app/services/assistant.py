"""Assistant Halisi (règles simples en français).

Remplaçable plus tard par un vrai modèle : seule la fonction `reply` change.
"""
from __future__ import annotations

import unicodedata


def _norm(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


SUGGESTIONS = [
    "Quels sont les documents nécessaires ?",
    "Comment fonctionne le remboursement ?",
    "Comment améliorer mon score ?",
    "Conseils pour mon exploitation",
]

_RULES: list[tuple[tuple[str, ...], str, bool]] = [
    (("document", "dossier", "papier", "piece", "carte", "identite"),
     "Pour une demande de crédit, vous avez besoin de :\n"
     "• Votre visage : la vérification se fait par selfie, aucune carte d'identité n'est demandée\n"
     "• Une description de votre activité (agricole ou commerciale)\n"
     "• Vos revenus et dépenses mensuels, même approximatifs",
     False),
    (("rembours", "mensualite", "echeance", "taux", "interet"),
     "Le remboursement est mensuel et fixe. Le taux est de 8 % par an, calculé sur la durée choisie "
     "(3, 6 ou 12 mois). Exemple : 250 000 FC sur 3 mois = 85 000 FC par mois.\n"
     "Conseil : gardez votre mensualité sous 35 % de vos revenus.",
     True),
    (("score", "risque", "evaluation", "ameliorer", "chance", "accept"),
     "Pour améliorer votre évaluation :\n"
     "• Demandez un montant adapté à votre budget\n"
     "• Choisissez une durée plus longue si la mensualité est lourde\n"
     "• Notez vos ventes et dépenses chaque semaine\n"
     "• Terminez vos remboursements en cours avant une nouvelle demande",
     True),
    (("agricul", "champ", "culture", "semence", "recolte", "engrais", "elevage", "exploitation"),
     "Quelques bonnes pratiques agricoles :\n"
     "• Planifiez vos achats de semences avant la saison\n"
     "• Gardez une petite réserve pour les imprévus climatiques\n"
     "• Séparez l'argent de la ferme de l'argent de la famille\n"
     "• Suivez la formation « Bonnes pratiques agricoles »",
     True),
    (("gestion", "budget", "epargne", "comptab", "depense", "argent"),
     "Pour mieux gérer votre argent :\n"
     "• Notez chaque entrée et chaque sortie\n"
     "• Mettez de côté une petite part de chaque vente\n"
     "• Fixez un budget mensuel et comparez-le à la réalité\n"
     "• Suivez la formation « Gestion financière de votre exploitation »",
     True),
    (("securite", "visage", "biometr", "photo", "selfie", "donnee"),
     "Votre selfie sert uniquement à créer et vérifier votre identité, comme un Face ID. "
     "Vos données sont protégées et n'apparaissent jamais dans l'application d'autres personnes.",
     False),
    (("bonjour", "salut", "bonsoir", "hello", "coucou"),
     "Bonjour ! 👋 Je suis votre assistant Halisi. Je peux vous aider sur le microcrédit, "
     "le remboursement et la gestion de votre activité.",
     False),
    (("merci",), "Avec plaisir ! N'hésitez pas si vous avez d'autres questions.", False),
]

FALLBACK = ("Je n'ai pas bien compris, mais je peux vous aider sur : les documents nécessaires, "
            "le remboursement, l'amélioration de votre score ou la gestion de votre exploitation.")


def reply(message: str) -> dict:
    text = _norm(message)
    for keywords, answer, is_advice in _RULES:
        if any(k in text for k in keywords):
            return {"reply": answer, "is_advice": is_advice, "suggestions": SUGGESTIONS}
    return {"reply": FALLBACK, "is_advice": False, "suggestions": SUGGESTIONS}
