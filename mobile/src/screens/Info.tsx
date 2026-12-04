import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { BackHeader } from '../components/Common';
import { HalisiMark } from '../components/HalisiLogo';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';
import { formatPhone } from '../utils/format';

const FAQ = [
  { q: 'Dois-je fournir une carte d’identité ?', a: 'Non. Votre visage suffit : un selfie crée votre identité numérique, puis un nouveau selfie confirme votre identité avant chaque demande.' },
  { q: 'Comment fonctionne l’évaluation du risque ?', a: 'Elle utilise vos montants en USD (montant demandé et revenu annuel) et les 10 questions sur votre petite entreprise. Les taux indicatifs vont de 16 % (risque faible) à 28 % (risque élevé).' },
  { q: 'Que signifie mon résultat ?', a: 'Il indique votre niveau de risque indicatif (faible, moyen ou élevé) et un taux indicatif. Ce n’est ni une offre, ni une approbation automatique.' },
  { q: 'Mes données sont-elles protégées ?', a: 'Oui. Votre selfie sert uniquement à créer et vérifier votre référence biométrique et reste associé à votre compte seul.' },
  { q: 'Que faire si la connexion est coupée ?', a: 'Vos informations restent saisies. Reprenez simplement l’action une fois le réseau revenu.' },
];

export function Support() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackHeader title="Assistance" subtitle="Questions fréquentes et aide de l’assistant" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 16) + 20 }} showsVerticalScrollIndicator={false}>
        {FAQ.map((f, i) => (
          <Pressable key={f.q} onPress={() => setOpen(open === i ? null : i)} style={styles.faq} accessibilityRole="button" accessibilityState={{ expanded: open === i }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T w="bold" size={15} style={{ flex: 1 }}>{f.q}</T>
              <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
            </View>
            {open === i ? <T size={14} color={colors.muted} style={{ marginTop: 8, lineHeight: 21 }}>{f.a}</T> : null}
          </Pressable>
        ))}
        <View style={{ marginTop: 14 }}>
          <Button label="Discuter avec l’assistant" onPress={() => nav.push({ name: 'chat' })} />
        </View>
      </ScrollView>
    </View>
  );
}

export function Settings() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { user, logout } = useApp();

  const leave = (title: string, message: string, action: string) =>
    Alert.alert(title, message, [
      { text: 'Annuler', style: 'cancel' },
      { text: action, style: 'destructive', onPress: async () => { await logout(); nav.reset({ name: 'tabs' }); nav.setTab('home'); } },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackHeader title="Paramètres" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 16) + 20 }}>
        {user ? (
          <View style={styles.faq}>
            <T w="bold" size={15}>{user.full_name}</T>
            <T size={13.5} color={colors.muted}>{formatPhone(user.phone)}</T>
            <T size={13.5} color={colors.muted}>{user.address}</T>
          </View>
        ) : null}
        <View style={{ gap: 12, marginTop: 6 }}>
          <Button label="Se déconnecter" variant="outline" onPress={() => leave('Se déconnecter', 'Vous pourrez vous reconnecter avec votre selfie.', 'Se déconnecter')} />
          <Button label="Effacer les données de cet appareil" variant="outline" onPress={() => leave('Effacer les données', 'Votre session, vos conversations et votre historique local seront supprimés de ce téléphone.', 'Effacer')} />
        </View>
      </ScrollView>
    </View>
  );
}

export function About() {
  const nav = useNav();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackHeader title="À propos" onBack={nav.pop} />
      <View style={{ padding: 24, alignItems: 'center' }}>
        <View style={{ width: 96, height: 96, borderRadius: 30, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center', marginTop: 20 }}>
          <HalisiMark size={64} />
        </View>
        <T w="extrabold" size={26} style={{ marginTop: 16 }}>Halisi</T>
        <T size={14} color={colors.muted}>Version 1.0.0 · Prototype</T>
        <T size={14.5} align="center" style={{ marginTop: 20, lineHeight: 22 }}>
          Un parcours de microcrédit simple, rapide et accessible : inscription par le visage, évaluation du risque et conseils pour avancer en confiance.
        </T>
        <T size={12.5} color={colors.faint} align="center" style={{ marginTop: 18 }}>Application de démonstration — tous les montants et données sont fictifs.</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  faq: { backgroundColor: colors.white, borderRadius: radius.md, padding: 16, marginBottom: 10, ...shadow },
});
