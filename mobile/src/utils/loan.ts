// Doit rester exactement aligné avec backend/app/services/loan.py et la doc HALISI Finance API v1.0 (Section 06).
import { QuestionId } from '../types';

export const CURRENCY = 'USD' as const;
export const LOAN_TYPE = 'Small Business Growth' as const;
export const LOAN_TYPE_FR = 'Développement d’une petite entreprise' as const;
export const QUICK_AMOUNTS_USD = [100, 300, 500, 1000] as const;

export type QuestionOption = {
  labelFr: string;
  valueEn: string;
};

export type QuestionDef = {
  id: QuestionId;
  section: 'general' | 'activity';
  labelFr: string;
  options: readonly QuestionOption[];
};

export const QUESTIONS: readonly QuestionDef[] = [
  {
    id: 'q001',
    section: 'general',
    labelFr: 'Durée du prêt',
    options: [
      { labelFr: 'Moins de 12 mois', valueEn: 'less than 12 months' },
      { labelFr: '12 à 24 mois', valueEn: '12-24 months' },
      { labelFr: 'Plus de 24 mois', valueEn: 'Over 24 months' },
    ],
  },
  {
    id: 'q002',
    section: 'general',
    labelFr: 'Statut résidentiel',
    options: [
      { labelFr: 'Propriétaire', valueEn: 'Owner' },
      { labelFr: 'Locataire', valueEn: 'Tenant' },
    ],
  },
  {
    id: 'q003',
    section: 'general',
    labelFr: 'Historique de remboursement des prêts',
    options: [
      { labelFr: 'Toujours remboursés à temps', valueEn: 'Always repaid on time' },
      { labelFr: 'Retards occasionnels', valueEn: 'Occasional late repayments' },
      { labelFr: 'Défaut de paiement antérieur', valueEn: 'Previous default' },
    ],
  },
  {
    id: 'q004',
    section: 'general',
    labelFr: 'Dettes existantes',
    options: [
      { labelFr: 'Aucune dette', valueEn: 'No existing debt' },
      { labelFr: 'Endettement modéré', valueEn: 'Moderate existing debt' },
      { labelFr: 'Endettement élevé', valueEn: 'High existing debt' },
    ],
  },
  {
    id: 'q005',
    section: 'general',
    labelFr: 'Stabilité des revenus',
    options: [
      { labelFr: 'Stables toute l’année', valueEn: 'Stable throughout the year' },
      { labelFr: 'Saisonniers mais prévisibles', valueEn: 'Seasonal but predictable' },
      { labelFr: 'Irréguliers ou imprévisibles', valueEn: 'Irregular or unpredictable' },
    ],
  },
  {
    id: 'q006',
    section: 'general',
    labelFr: 'Épargne ou réserve d’urgence',
    options: [
      { labelFr: 'Plus de 6 mois de dépenses', valueEn: 'More than 6 months of expenses' },
      { labelFr: '1 à 6 mois de dépenses', valueEn: '1-6 months of expenses' },
      { labelFr: 'Pas de réserve significative', valueEn: 'No meaningful reserve' },
    ],
  },
  {
    id: 'q007',
    section: 'general',
    labelFr: 'Diversification des revenus',
    options: [
      { labelFr: 'Plusieurs sources indépendantes', valueEn: 'Multiple independent income sources' },
      { labelFr: 'Deux sources de revenus', valueEn: 'Two income sources' },
      { labelFr: 'Une seule source de revenus', valueEn: 'Single income source' },
    ],
  },
  {
    id: 'q008',
    section: 'activity',
    labelFr: 'Évolution du chiffre d’affaires',
    options: [
      { labelFr: 'En hausse', valueEn: 'Increasing' },
      { labelFr: 'Stable', valueEn: 'Stable' },
      { labelFr: 'En baisse', valueEn: 'Declining' },
    ],
  },
  {
    id: 'q009',
    section: 'activity',
    labelFr: 'Flux de trésorerie d’exploitation',
    options: [
      { labelFr: 'Toujours positifs', valueEn: 'Consistently positive' },
      { labelFr: 'Variables mais généralement positifs', valueEn: 'Variable but generally positive' },
      { labelFr: 'Souvent négatifs', valueEn: 'Frequently negative' },
    ],
  },
  {
    id: 'q010',
    section: 'activity',
    labelFr: 'Concentration de la clientèle',
    options: [
      { labelFr: 'Clientèle diversifiée', valueEn: 'Diversified customer base' },
      { labelFr: 'Clientèle modérément concentrée', valueEn: 'Moderately concentrated' },
      { labelFr: 'Forte dépendance à un ou quelques clients', valueEn: 'Highly dependent on one or few customers' },
    ],
  },
] as const;

export function loanToIncomeRatio(loanAmount: number, annualIncome: number): number {
  return annualIncome > 0 ? loanAmount / annualIncome : 0;
}
