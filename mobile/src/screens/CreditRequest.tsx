import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { BackHeader, ErrorBanner, LoadingOverlay } from '../components/Common';
import { Field } from '../components/Field';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';
import { QuestionId } from '../types';
import { parseNumber, usd } from '../utils/format';
import { CURRENCY, LOAN_TYPE_FR, loanToIncomeRatio, QUESTIONS, QUICK_AMOUNTS_USD } from '../utils/loan';

export function CreditRequest({ verificationToken }: { verificationToken?: string }) {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { submitCredit } = useApp();

  const [loanAmountText, setLoanAmountText] = useState('100');
  const [annualIncomeText, setAnnualIncomeText] = useState('');
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, string>>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const parsedAmount = parseNumber(loanAmountText);
  const parsedIncome = parseNumber(annualIncomeText);
  const ratioPct =
    parsedAmount && parsedAmount > 0 && parsedIncome && parsedIncome > 0
      ? Math.round(loanToIncomeRatio(parsedAmount, parsedIncome) * 1000) / 10
      : null;

  const setAnswer = (qid: QuestionId, valueEn: string) => {
    setAnswers((prev) => ({ ...prev, [qid]: valueEn }));
    setErrors((prev) => {
      if (!prev[qid]) return prev;
      const copy = { ...prev };
      delete copy[qid];
      return copy;
    });
  };

  const submit = async () => {
    const e: Record<string, string> = {};
    const amount = parseNumber(loanAmountText);
    const income = parseNumber(annualIncomeText);
    if (amount === null || amount <= 0) e.loan_amount = 'Indiquez un montant positif en USD';
    if (income === null || income <= 0) e.annual_income = 'Indiquez votre revenu annuel positif en USD';
    for (const q of QUESTIONS) {
      if (!answers[q.id]) e[q.id] = 'Sélectionnez une réponse';
    }
    setErrors(e);
    setApiError(null);
    if (Object.keys(e).length) {
      setApiError('Veuillez compléter les champs financiers et les 10 questions obligatoires.');
      return;
    }

    setBusy(true);
    try {
      const credit = await submitCredit({
        currency: CURRENCY,
        loan_amount: amount!,
        annual_income: income!,
        answers: answers as Record<QuestionId, string>,
        verification_token: verificationToken,
      });
      nav.replace({ name: 'creditResult', id: credit.id });
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Une erreur est survenue. Réessayez.');
    } finally {
      setBusy(false);
    }
  };

  const generalQuestions = QUESTIONS.filter((q) => q.section === 'general');
  const activityQuestions = QUESTIONS.filter((q) => q.section === 'activity');

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <BackHeader title="Demande de prêt" subtitle={LOAN_TYPE_FR} onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.productBanner}>
          <Ionicons name="briefcase-outline" size={22} color={colors.blue700} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <T w="bold" size={14.5} color={colors.navy800}>{LOAN_TYPE_FR}</T>
            <T size={12.5} color="#27478F">Évaluation indicative en USD uniquement (aucune conversion).</T>
          </View>
        </View>

        <T w="bold" size={16} style={{ marginTop: 18, marginBottom: 8 }}>Données financières (USD)</T>
        <T size={13} color={colors.muted} style={{ marginBottom: 12 }}>
          Saisissez le montant demandé et votre revenu annuel (non mensuel) en USD.
        </T>

        <Field
          icon="cash-outline"
          label="Montant demandé (USD)"
          placeholder="Ex. 100"
          suffix="USD"
          value={loanAmountText}
          onChangeText={setLoanAmountText}
          keyboardType="decimal-pad"
          error={errors.loan_amount}
        />
        <View style={styles.presets}>
          {QUICK_AMOUNTS_USD.map((preset) => {
            const active = parsedAmount === preset;
            return (
              <Pressable
                key={preset}
                onPress={() => setLoanAmountText(String(preset))}
                style={[styles.presetChip, active && styles.presetChipActive]}
                accessibilityRole="button"
              >
                <T w="bold" size={13} color={active ? colors.white : colors.navy800}>{usd(preset)}</T>
              </Pressable>
            );
          })}
        </View>

        <Field
          icon="trending-up-outline"
          label="Revenu annuel (USD — non mensuel)"
          placeholder="Ex. 1000"
          suffix="USD/an"
          value={annualIncomeText}
          onChangeText={setAnnualIncomeText}
          keyboardType="decimal-pad"
          error={errors.annual_income}
        />

        {ratioPct !== null ? (
          <View style={styles.ratioBox}>
            <T size={13} color={colors.muted}>Ratio prêt / revenu annuel estimé</T>
            <T w="extrabold" size={15} color={colors.navy800}>{ratioPct}%</T>
          </View>
        ) : null}

        <T w="extrabold" size={17} style={{ marginTop: 22, marginBottom: 12 }}>Profil financier et ménage</T>
        {generalQuestions.map((q, idx) => (
          <QuestionBlock
            key={q.id}
            index={idx + 1}
            labelFr={q.labelFr}
            options={q.options}
            selected={answers[q.id]}
            error={errors[q.id]}
            onSelect={(val) => setAnswer(q.id, val)}
          />
        ))}

        <T w="extrabold" size={17} style={{ marginTop: 14, marginBottom: 12 }}>Questions spécifiques à l’activité</T>
        {activityQuestions.map((q, idx) => (
          <QuestionBlock
            key={q.id}
            index={generalQuestions.length + idx + 1}
            labelFr={q.labelFr}
            options={q.options}
            selected={answers[q.id]}
            error={errors[q.id]}
            onSelect={(val) => setAnswer(q.id, val)}
          />
        ))}

        <ErrorBanner message={apiError} onRetry={submit} />
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 16), paddingTop: 8 }}>
        <Button label="Évaluer ma demande" onPress={submit} loading={busy} />
      </View>

      <LoadingOverlay visible={busy} title="Évaluation en cours…" subtitle="Analyse indicative auprès de HALISI Finance." />
    </KeyboardAvoidingView>
  );
}

function QuestionBlock({
  index,
  labelFr,
  options,
  selected,
  error,
  onSelect,
}: {
  index: number;
  labelFr: string;
  options: readonly { labelFr: string; valueEn: string }[];
  selected?: string;
  error?: string;
  onSelect: (valueEn: string) => void;
}) {
  return (
    <View style={[styles.qCard, !!error && { borderColor: colors.red, borderWidth: 1.2 }]}>
      <T w="bold" size={14.5} style={{ marginBottom: 10 }}>{index}. {labelFr}</T>
      {options.map((opt) => {
        const on = selected === opt.valueEn;
        return (
          <Pressable
            key={opt.valueEn}
            onPress={() => onSelect(opt.valueEn)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.optRow, on && styles.optRowOn]}
          >
            <View style={[styles.radio, on && styles.radioOn]}>
              {on ? <View style={styles.radioDot} /> : null}
            </View>
            <T w={on ? 'bold' : 'medium'} size={14} color={on ? colors.navy800 : colors.ink} style={{ flex: 1, marginLeft: 10 }}>
              {opt.labelFr}
            </T>
          </Pressable>
        );
      })}
      {error ? <T size={12.5} color={colors.red} style={{ marginTop: 4 }}>{error}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  productBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#C3D9FF',
    padding: 14,
  },
  presets: {
    flexDirection: 'row',
    gap: 8,
    marginTop: -4,
    marginBottom: 16,
  },
  presetChip: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: '#EDF1F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: colors.blue500,
  },
  ratioBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#EAF1FF',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  qCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    ...shadow,
  },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: '#F7F9FD',
    marginBottom: 8,
  },
  optRowOn: {
    backgroundColor: '#EAF1FF',
    borderWidth: 1,
    borderColor: '#8FB7FF',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: {
    borderColor: colors.blue500,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.blue500,
  },
});
