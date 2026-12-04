import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../api/client';
import { Button } from '../components/Button';
import { ErrorBanner } from '../components/Common';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useGate } from '../navigation/useGate';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';
import { Credit } from '../types';
import { formatDateFr, usd } from '../utils/format';

export const RISK_META = {
  low: { label: 'Risque faible', color: '#15803D', bg: '#DCFCE7' },
  medium: { label: 'Risque moyen', color: '#B45309', bg: '#FEF3C7' },
  high: { label: 'Risque élevé', color: '#B91C1C', bg: '#FEE2E2' },
} as const;

export function Credits() {
  const nav = useNav();
  const gate = useGate();
  const insets = useSafeAreaInsets();
  const { credits, refreshCredits, user } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = credits.reduce((s, c) => s + c.loan_amount, 0);
  const newRequest = () => gate(() => nav.push({ name: 'selfie', mode: 'verify' }));

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      await refreshCredits();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Impossible d’actualiser la liste.');
    } finally {
      setRefreshing(false);
    }
  }, [refreshCredits]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={user ? refresh : undefined} tintColor={colors.navy800} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <T w="extrabold" size={26}>Mes Crédits</T>
          <T size={13.5} color={colors.muted}>Évaluations indicatives (USD)</T>
        </View>
        <Pressable onPress={newRequest} style={styles.newBtn} accessibilityRole="button">
          <T w="bold" size={13.5} color={colors.white}>+ Nouvelle demande</T>
        </Pressable>
      </View>

      <LinearGradient colors={['#0B46B8', '#1257D8', '#1E7BF0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.summary}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <T w="medium" size={14.5} color="rgba(255,255,255,0.88)">Solde crédit actif</T>
            <T w="extrabold" size={34} color={colors.white} style={{ marginTop: 2 }}>{usd(0)}</T>
          </View>
          <View style={styles.count}>
            <T w="semibold" size={13} color={colors.white}>{credits.length} évaluation(s)</T>
          </View>
        </View>
        <View style={styles.sep} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T size={14.5} color="rgba(255,255,255,0.9)">Total sollicité :</T>
          <T w="bold" size={14.5} color={colors.white}>{usd(total)}</T>
        </View>
      </LinearGradient>

      <T w="extrabold" size={19} style={{ marginTop: 26, marginBottom: 14 }}>Historique des évaluations</T>
      <ErrorBanner message={error} onRetry={refresh} />

      {credits.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}><Ionicons name="cash-outline" size={30} color={colors.blue500} /></View>
          <T w="bold" size={18} align="center" style={{ marginTop: 16 }}>Aucune évaluation en cours</T>
          <T size={14.5} color={colors.muted} align="center" style={{ marginTop: 6, marginBottom: 20 }}>
            Vérifiez votre visage et lancez votre première évaluation pour petite entreprise.
          </T>
          <Button label="+ Nouvelle demande de crédit" onPress={newRequest} small />
        </View>
      ) : (
        credits.map((c) => <CreditRow key={c.id} credit={c} onPress={() => nav.push({ name: 'creditResult', id: c.id })} />)
      )}
    </ScrollView>
  );
}

function CreditRow({ credit, onPress }: { credit: Credit; onPress: () => void }) {
  const risk = RISK_META[credit.risk_level];
  return (
    <Pressable onPress={onPress} style={styles.row} accessibilityRole="button">
      <View style={styles.rowIcon}><Ionicons name="briefcase-outline" size={22} color={colors.blue500} /></View>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <T w="bold" size={16}>{usd(credit.loan_amount)}</T>
        <T size={12.5} color={colors.muted} numberOfLines={1}>Petite entreprise · Taux indicatif {credit.final_interest_rate}</T>
        <T size={12} color={colors.faint}>{formatDateFr(credit.created_at)}</T>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <View style={[styles.badge, { backgroundColor: risk.bg }]}>
          <T w="bold" size={11.5} color={risk.color}>{risk.label}</T>
        </View>
        <T size={12} color={colors.muted} style={{ marginTop: 6 }}>{credit.final_risk_level}</T>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.faint} style={{ marginLeft: 8 }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  newBtn: { backgroundColor: colors.navy800, height: 44, paddingHorizontal: 16, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  summary: { borderRadius: radius.xl, padding: 22, marginTop: 22, ...shadow },
  count: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  sep: { height: 1, backgroundColor: 'rgba(255,255,255,0.28)', marginVertical: 18 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D6DDE3', borderRadius: radius.xl, padding: 30, alignItems: 'center', backgroundColor: colors.white, minHeight: 300, justifyContent: 'center' },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginBottom: 12, ...shadow },
  rowIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  badge: { paddingHorizontal: 10, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
