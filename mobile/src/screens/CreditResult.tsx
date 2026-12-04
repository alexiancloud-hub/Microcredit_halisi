import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { BackHeader } from '../components/Common';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';
import { formatDateFr, usd } from '../utils/format';
import { RISK_META } from './Credits';

export function CreditResult({ id }: { id: string }) {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { credits } = useApp();
  const credit = credits.find((c) => c.id === id);

  const backToCredits = () => {
    nav.reset({ name: 'tabs' });
    nav.setTab('credits');
  };

  if (!credit) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <BackHeader title="Résultat" onBack={backToCredits} />
        <T align="center" color={colors.muted} style={{ marginTop: 40 }}>Cette demande est introuvable.</T>
      </View>
    );
  }

  const risk = RISK_META[credit.risk_level];
  const appData = credit.application ?? {};
  const q011 = typeof appData.q011 === 'number' ? `${Math.round(appData.q011 * 1000) / 10}%` : null;
  const q012 = typeof appData.q012 === 'string' ? appData.q012 : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackHeader title="Évaluation indicative" subtitle={formatDateFr(credit.created_at)} onBack={backToCredits} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 16) + 90 }} showsVerticalScrollIndicator={false}>
        <View style={styles.gaugeCard}>
          <View style={[styles.badge, { backgroundColor: risk.bg }]}>
            <T w="bold" size={14} color={risk.color}>{risk.label} · {credit.final_risk_level}</T>
          </View>
          <T size={13.5} color={colors.muted} style={{ marginTop: 16 }}>Taux indicatif annuel</T>
          <T w="extrabold" size={44} color={colors.navy800} style={{ marginTop: 2 }}>{credit.final_interest_rate}</T>
          <T size={12.5} color={colors.muted} align="center">Taux indicatif uniquement — ne constitue pas une offre de prêt</T>
          <T size={14.5} color={colors.ink} align="center" style={{ marginTop: 14 }}>{credit.decision_reason}</T>
        </View>

        <View style={styles.summary}>
          <Item label="Produit" value={credit.loan_type} />
          <Item label="Montant demandé" value={usd(credit.loan_amount)} />
          <Item label="Revenu annuel" value={usd(credit.annual_income)} />
          {q011 ? <Item label="Ratio prêt / revenu (q011)" value={q011} /> : null}
          {q012 ? <Item label="Catégorie de revenu (q012)" value={q012} /> : null}
          <Item label="Plancher financier" value={credit.financial_risk_floor ?? 'Aucun'} last />
        </View>

        <View style={styles.advisory}>
          <Ionicons name="information-circle" size={22} color={colors.amber} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <T w="bold" size={13.5} color="#78350F">Avertissement prototype</T>
            <T size={13} color="#78350F" style={{ marginTop: 2 }}>{credit.advisory}</T>
            <T size={12.5} color="#78350F" style={{ marginTop: 4 }}>
              Aucun niveau de risque ne constitue une approbation ou un refus automatique de prêt.
            </T>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Button label="Voir mes crédits" onPress={backToCredits} />
      </View>
    </View>
  );
}

function Item({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.item, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <T size={14} color={colors.muted}>{label}</T>
      <T w="bold" size={14.5}>{value}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  gaugeCard: { backgroundColor: colors.white, borderRadius: radius.xl, padding: 22, alignItems: 'center', ...shadow },
  badge: { paddingHorizontal: 16, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  summary: { backgroundColor: colors.white, borderRadius: radius.lg, paddingHorizontal: 18, marginTop: 16, ...shadow },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  advisory: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FEF3C7', borderRadius: radius.md, padding: 14, marginTop: 16 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 10, backgroundColor: 'rgba(250,250,248,0.96)' },
});
