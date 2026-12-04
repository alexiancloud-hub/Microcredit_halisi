export type User = {
  id: string;
  full_name: string;
  first_name: string;
  birth_date: string;
  phone: string;
  address: string;
  verified: boolean;
  created_at: string;
};

export type RiskLevel = 'low' | 'medium' | 'high';

export type QuestionId =
  | 'q001'
  | 'q002'
  | 'q003'
  | 'q004'
  | 'q005'
  | 'q006'
  | 'q007'
  | 'q008'
  | 'q009'
  | 'q010';

export type Credit = {
  id: string;
  status: string;
  loan_type: string;
  currency: 'USD';
  loan_amount: number;
  annual_income: number;
  answers: Partial<Record<QuestionId, string>>;
  risk_level: RiskLevel;
  final_risk_level: string;
  final_interest_rate: string;
  financial_risk_floor: string | null;
  decision_reason: string;
  advisory: string;
  application?: Record<string, unknown>;
  created_at: string;
};

export type CreditInput = {
  currency: 'USD';
  loan_amount: number;
  annual_income: number;
  answers: Record<QuestionId, string>;
  verification_token?: string;
};

export type VerifyFaceResponse = {
  status: string;
  match: boolean;
  score: number;
  message: string;
  verification_token: string | null;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isAdvice?: boolean;
  error?: boolean;
};

export type RegisterDraft = {
  full_name: string;
  birth_date: string;
  phone: string;
  address: string;
  consent: boolean;
};
