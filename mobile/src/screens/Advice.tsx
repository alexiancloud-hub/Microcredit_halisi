import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { BackHeader } from '../components/Common';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';

/** Conseils = réponses « conseil » de l'assistant + conseils de la dernière évaluation. */
export function Advice() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { chat, credits, markAdviceSeen } = useApp();

  useEffect(() => { markAdviceSeen(); }, [markAdviceSeen]);

  const fromChat = [...chat].filter((m) => m.role === 'assistant' && m.isAdvice).reverse();
  const unique = fromChat.filter((m, i, arr) => arr.findIndex((x) => x.text === m.text) === i).slice(0, 6);
  const lastCredit = credits[0];
  const empty = unique.length === 0 && !lastCredit;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackHeader title="Conseils" subtitle="Issus de vos échanges avec l’assistant et de vos évaluations" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 16) + 20 }} showsVerticalScrollIndicator={false}>
        {lastCredit ? (
          <>
            <T w="extrabold" size={18} style={{ marginBottom: 12 }}>Après votre dernière demande</T>
            <View style={styles.card}>
              <View style={styles.icon}><Ionicons name="bulb-outline" size={20} color={colors.blue700} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <T w="bold" size={14}>{lastCredit.final_risk_level} ({lastCredit.final_interest_rate})</T>
                <T size={13.5} color={colors.muted} style={{ marginTop: 2 }}>{lastCredit.decision_reason}</T>
              </View>
            </View>
          </>
        ) : null}

        {unique.length ? (
          <>
            <T w="extrabold" size={18} style={{ marginTop: lastCredit ? 18 : 0, marginBottom: 12 }}>Conseils de l’assistant</T>
            {unique.map((m) => (
              <View key={m.id} style={[styles.card, { alignItems: 'flex-start' }]}>
                <View style={styles.icon}><Ionicons name="chatbubble-ellipses-outline" size={19} color={colors.blue700} /></View>
                <T size={14} style={{ flex: 1, marginLeft: 12, lineHeight: 21 }}>{m.text}</T>
              </View>
            ))}
          </>
        ) : null}

        {empty ? (
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <View style={[styles.icon, { width: 72, height: 72, borderRadius: 24 }]}><Ionicons name="chatbubble-ellipses-outline" size={34} color={colors.blue500} /></View>
            <T w="bold" size={18} align="center" style={{ marginTop: 16 }}>Pas encore de conseils</T>
            <T size={14.5} color={colors.muted} align="center" style={{ marginTop: 6, marginBottom: 22 }}>Posez une question à l’assistant pour recevoir des conseils adaptés à votre activité.</T>
          </View>
        ) : null}

        <View style={{ marginTop: 18 }}>
          <Button label="Parler à l’assistant" onPress={() => nav.push({ name: 'chat' })} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md, padding: 14, marginBottom: 10, ...shadow },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
});
