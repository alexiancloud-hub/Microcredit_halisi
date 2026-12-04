"""Évaluation de risque simulée (remplacée plus tard par l'API de scoring Halisi)."""
from __future__ import annotations

from ..services.loan import ANNUAL_RATE, MAX_AMOUNT, MIN_AMOUNT
from .base import Factor, ScoringInput, ScoringResult


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def compute_score(inp: ScoringInput) -> ScoringResult:
    income = max(inp.monthly_income, 1)
    disposable = inp.monthly_income - inp.monthly_expenses - inp.existing_debts
    payment = max(inp.monthly_payment, 1)
    coverage = disposable / payment
    burden = payment / income
    debt_ratio = inp.existing_debts / income

    score = 50.0
    factors: list[Factor] = []
    advice: list[str] = []

    # 1) Capacité de remboursement : ce qu'il reste chaque mois face à la mensualité.
    if coverage >= 2.5:
        score += 30
        factors.append(Factor("Capacité de remboursement", "positive",
                              "Votre budget couvre largement la mensualité."))
    elif coverage >= 1.5:
        score += 20
        factors.append(Factor("Capacité de remboursement", "positive",
                              "Votre budget couvre confortablement la mensualité."))
    elif coverage >= 1.0:
        score += 8
        factors.append(Factor("Capacité de remboursement", "neutral",
                              "La mensualité est couverte, mais avec peu de marge."))
        advice.append("Prévoyez une petite réserve pour les imprévus (récolte tardive, baisse des ventes).")
    elif coverage >= 0.7:
        score -= 5
        factors.append(Factor("Capacité de remboursement", "negative",
                              "La mensualité dépasse légèrement ce qu'il vous reste chaque mois."))
        advice.append("Choisissez une durée plus longue ou un montant plus petit pour alléger la mensualité.")
    else:
        score -= 25
        factors.append(Factor("Capacité de remboursement", "negative",
                              "La mensualité est trop élevée par rapport à votre budget."))
        advice.append("Réduisez le montant demandé ou allongez la durée de remboursement.")

    # 2) Poids de la mensualité sur le revenu.
    if burden <= 0.20:
        score += 10
        factors.append(Factor("Poids de la mensualité", "positive",
                              "La mensualité représente une petite part de vos revenus."))
    elif burden <= 0.35:
        score += 4
        factors.append(Factor("Poids de la mensualité", "neutral",
                              "La mensualité reste raisonnable par rapport à vos revenus."))
    elif burden <= 0.50:
        score -= 6
        factors.append(Factor("Poids de la mensualité", "negative",
                              "La mensualité pèse lourd dans vos revenus."))
    else:
        score -= 15
        factors.append(Factor("Poids de la mensualité", "negative",
                              "La mensualité dépasse la moitié de vos revenus."))

    # 3) Expérience dans l'activité.
    if inp.activity_years >= 5:
        score += 10
        factors.append(Factor("Expérience de l'activité", "positive",
                              "Votre expérience est un vrai point fort."))
    elif inp.activity_years >= 2:
        score += 6
        factors.append(Factor("Expérience de l'activité", "positive",
                              "Votre activité a déjà fait ses preuves."))
    elif inp.activity_years >= 1:
        score += 2
        factors.append(Factor("Expérience de l'activité", "neutral",
                              "Votre activité est encore récente."))
    else:
        score -= 4
        factors.append(Factor("Expérience de l'activité", "negative",
                              "Votre activité démarre : le risque est plus élevé."))
        advice.append("Tenez un petit carnet de ventes : il rassure et renforce vos prochaines demandes.")

    # 4) Dettes en cours.
    if debt_ratio > 0.30:
        score -= 10
        factors.append(Factor("Remboursements en cours", "negative",
                              "Vos remboursements actuels sont déjà importants."))
        advice.append("Terminez un remboursement en cours avant de solliciter un nouveau crédit.")
    elif inp.existing_debts > 0:
        factors.append(Factor("Remboursements en cours", "neutral",
                              "Vous avez des remboursements en cours, ils restent gérables."))

    score_int = int(round(_clamp(score, 5, 98)))
    if score_int >= 70:
        risk, reco = "low", "Dossier solide : votre capacité de remboursement est bonne."
    elif score_int >= 45:
        risk, reco = "medium", "Dossier à renforcer : quelques ajustements amélioreront vos chances."
    else:
        risk, reco = "high", "Risque élevé : ajustez le montant ou la durée avant de continuer."

    # Montant recommandé : mensualité <= 40 % du budget disponible.
    max_payment = 0.40 * max(disposable, 0)
    months = inp.duration_months
    raw_max = max_payment * months / (1 + ANNUAL_RATE * months / 12)
    max_amount = int(raw_max // 5000 * 5000)
    max_amount = 0 if max_amount < MIN_AMOUNT else min(max_amount, MAX_AMOUNT)

    if inp.amount > max_amount > 0:
        advice.append(f"Un montant d'environ {max_amount:,} FC".replace(",", " ")
                      + " correspond mieux à votre budget actuel.")
    elif max_amount == 0:
        advice.append("Votre budget disponible est très serré : commencez par réduire vos dépenses mensuelles.")

    advice.append("Suivez les formations « Gestion financière » pour gagner en confiance.")
    if risk == "low":
        advice.insert(0, "Gardez vos habitudes : un remboursement régulier vous ouvrira des montants plus élevés.")

    return ScoringResult(
        score=score_int,
        risk_level=risk,
        repay_probability=round(score_int / 100, 2),
        recommendation=reco,
        max_recommended_amount=max_amount,
        factors=factors,
        advice=advice,
    )
