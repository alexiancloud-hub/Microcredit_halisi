"""Règles officielles HALISI Finance API v1.0 : produit Small Business Growth (USD)."""
from __future__ import annotations

from dataclasses import dataclass

CURRENCY = "USD"
LOAN_TYPE = "Small Business Growth"
RISK_LEVELS = ("low", "medium", "high")
RISK_RATES = {"low": "16%", "medium": "22%", "high": "28%"}
RISK_LABELS_EN = {"low": "Low Risk", "medium": "Medium Risk", "high": "High Risk"}


@dataclass(frozen=True)
class QuestionOption:
    label_fr: str
    value_en: str


@dataclass(frozen=True)
class QuestionDef:
    id: str
    section: str  # "general" | "activity"
    label_fr: str
    options: tuple[QuestionOption, ...]


QUESTIONS: tuple[QuestionDef, ...] = (
    QuestionDef(
        id="q001",
        section="general",
        label_fr="Durée du prêt",
        options=(
            QuestionOption("Moins de 12 mois", "less than 12 months"),
            QuestionOption("12 à 24 mois", "12-24 months"),
            QuestionOption("Plus de 24 mois", "Over 24 months"),
        ),
    ),
    QuestionDef(
        id="q002",
        section="general",
        label_fr="Statut résidentiel",
        options=(
            QuestionOption("Propriétaire", "Owner"),
            QuestionOption("Locataire", "Tenant"),
        ),
    ),
    QuestionDef(
        id="q003",
        section="general",
        label_fr="Historique de remboursement des prêts",
        options=(
            QuestionOption("Toujours remboursés à temps", "Always repaid on time"),
            QuestionOption("Retards occasionnels", "Occasional late repayments"),
            QuestionOption("Défaut de paiement antérieur", "Previous default"),
        ),
    ),
    QuestionDef(
        id="q004",
        section="general",
        label_fr="Dettes existantes",
        options=(
            QuestionOption("Aucune dette", "No existing debt"),
            QuestionOption("Endettement modéré", "Moderate existing debt"),
            QuestionOption("Endettement élevé", "High existing debt"),
        ),
    ),
    QuestionDef(
        id="q005",
        section="general",
        label_fr="Stabilité des revenus",
        options=(
            QuestionOption("Stables toute l’année", "Stable throughout the year"),
            QuestionOption("Saisonniers mais prévisibles", "Seasonal but predictable"),
            QuestionOption("Irréguliers ou imprévisibles", "Irregular or unpredictable"),
        ),
    ),
    QuestionDef(
        id="q006",
        section="general",
        label_fr="Épargne ou réserve d’urgence",
        options=(
            QuestionOption("Plus de 6 mois de dépenses", "More than 6 months of expenses"),
            QuestionOption("1 à 6 mois de dépenses", "1-6 months of expenses"),
            QuestionOption("Pas de réserve significative", "No meaningful reserve"),
        ),
    ),
    QuestionDef(
        id="q007",
        section="general",
        label_fr="Diversification des revenus",
        options=(
            QuestionOption("Plusieurs sources indépendantes", "Multiple independent income sources"),
            QuestionOption("Deux sources de revenus", "Two income sources"),
            QuestionOption("Une seule source de revenus", "Single income source"),
        ),
    ),
    QuestionDef(
        id="q008",
        section="activity",
        label_fr="Évolution du chiffre d’affaires",
        options=(
            QuestionOption("En hausse", "Increasing"),
            QuestionOption("Stable", "Stable"),
            QuestionOption("En baisse", "Declining"),
        ),
    ),
    QuestionDef(
        id="q009",
        section="activity",
        label_fr="Flux de trésorerie d’exploitation",
        options=(
            QuestionOption("Toujours positifs", "Consistently positive"),
            QuestionOption("Variables mais généralement positifs", "Variable but generally positive"),
            QuestionOption("Souvent négatifs", "Frequently negative"),
        ),
    ),
    QuestionDef(
        id="q010",
        section="activity",
        label_fr="Concentration de la clientèle",
        options=(
            QuestionOption("Clientèle diversifiée", "Diversified customer base"),
            QuestionOption("Clientèle modérément concentrée", "Moderately concentrated"),
            QuestionOption("Forte dépendance à un ou quelques clients", "Highly dependent on one or few customers"),
        ),
    ),
)

QUESTION_IDS: tuple[str, ...] = tuple(q.id for q in QUESTIONS)
QUESTIONS_BY_ID: dict[str, QuestionDef] = {q.id: q for q in QUESTIONS}
ACCEPTED_ANSWERS: dict[str, tuple[str, ...]] = {
    q.id: tuple(opt.value_en for opt in q.options) for q in QUESTIONS
}


def loan_to_income_ratio(loan_amount: float, annual_income: float) -> float:
    return loan_amount / annual_income
