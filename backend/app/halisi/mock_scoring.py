"""Évaluation de risque simulée conforme aux règles HALISI Finance API v1.0 (Section 07).

Règles vérifiables du guide :
- Produit fixé : Small Business Growth (USD)
- Ratio prêt/revenu (q011) :
    < 20 %        : aucun plancher imposé
    20 % à 40 %   : impose au minimum un risque moyen (medium)
    > 40 %        : impose un risque élevé (high)
- Taux indicatifs : low -> 16%, medium -> 22%, high -> 28%
- Exemples de test (réponses optimales section 05, revenu annuel 1 000 USD) :
    100 USD -> low (16 %)
    300 USD -> medium (22 %)
    500 USD -> high (28 %)
"""
from __future__ import annotations

from ..services.loan import ACCEPTED_ANSWERS, LOAN_TYPE, RISK_LABELS_EN, RISK_RATES
from .base import ScoringInput, ScoringResult

_RANK = {"low": 0, "medium": 1, "high": 2}
_BY_RANK = ("low", "medium", "high")


def _income_category(annual_income: float) -> str:
    if annual_income < 500:
        return "Under $500"
    if annual_income < 2000:
        return "$500-$1,999"
    if annual_income < 5000:
        return "$2,000-$4,999"
    return "$5,000+"


def compute_score(inp: ScoringInput) -> ScoringResult:
    # Chaque question attribue 0 (meilleure option), 1 (moyenne) ou 2 (risquée) points de risque.
    # On normalise par rapport au nombre d'options pour que les meilleures réponses donnent "low".
    risk_points = 0.0
    for qid, accepted in ACCEPTED_ANSWERS.items():
        val = inp.answers[qid]
        idx = accepted.index(val)
        max_idx = max(1, len(accepted) - 1)
        risk_points += idx / max_idx  # 0.0 à 1.0 par question (total 0 à 10)

    if risk_points <= 2.5:
        base_risk = "low"
    elif risk_points <= 5.5:
        base_risk = "medium"
    else:
        base_risk = "high"

    ratio = inp.loan_amount / inp.annual_income
    floor: str | None = None
    if ratio > 0.40:
        floor = "high"
    elif ratio >= 0.20:
        floor = "medium"

    if floor is not None and _RANK[floor] > _RANK[base_risk]:
        final_risk = floor
        reason = (
            f"Risk level elevated by loan-to-income ratio ({round(ratio * 100, 1)}%)."
        )
    else:
        final_risk = base_risk
        reason = "Risk level determined by knowledge-based scoring."

    return ScoringResult(
        loan_type=LOAN_TYPE,
        risk_level=final_risk,
        final_risk_level=RISK_LABELS_EN[final_risk],
        final_interest_rate=RISK_RATES[final_risk],
        financial_risk_floor=floor,
        decision_reason=reason,
        advisory="Prototype assessment only; not a loan approval or rejection.",
        application={
            "currency": inp.currency,
            "loan_amount": inp.loan_amount,
            "annual_income": inp.annual_income,
            "q011": round(ratio, 4),
            "q012": _income_category(inp.annual_income),
        },
    )
