import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';
import { formatPhone } from '../utils/format';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Profile() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { user } = useApp();

  // Profil vide tant que la personne n'est pas inscrite.
  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <View style={styles.emptyRing}><Ionicons name="person-outline" size={54} color={colors.navy800} /></View>
        <T w="extrabold" size={22} align="center" style={{ marginTop: 26 }}>Profil non configuré</T>
        <T size={14.5} color={colors.muted} align="center" style={{ marginTop: 10, marginBottom: 28, lineHeight: 22 }}>
          Inscrivez-vous en 3 étapes simples pour vérifier votre identité et débloquer l’accès complet au microcrédit Halisi.
        </T>
        <Button label="S’inscrire maintenant" arrow onPress={() => nav.push({ name: 'register' })} style={{ alignSelf: 'stretch' }} />
        <T size={14} color={colors.muted} align="center" style={{ marginTop: 20 }}>
          Déjà inscrit ?{' '}
          <T w="bold" size={14} color={colors.blue700} onPress={() => nav.push({ name: 'login' })}>Se connecter</T>
        </T>
      </View>
    );
  }

  const items: { icon: IconName; label: string; onPress: () => void }[] = [
    { icon: 'document-text-outline', label: 'Mes demandes', onPress: () => nav.setTab('credits') },
    { icon: 'play-circle-outline', label: 'Mes sessions', onPress: () => nav.setTab('training') },
    { icon: 'settings-outline', label: 'Mes paramètres', onPress: () => nav.push({ name: 'settings' }) },
    { icon: 'help-circle-outline', label: 'Aide & Support', onPress: () => nav.push({ name: 'support' }) },
    { icon: 'information-circle-outline', label: 'À propos', onPress: () => nav.push({ name: 'about' }) },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T w="extrabold" size={26}>Mon profil</T>
        <Pressable onPress={() => nav.push({ name: 'settings' })} accessibilityRole="button" accessibilityLabel="Paramètres" style={styles.gear}>
          <Ionicons name="settings-outline" size={22} color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={{ backgroundColor: colors.navy800, borderRadius: 40 }}><Avatar size={84} /></View>
        <View style={{ flex: 1, marginLeft: 18 }}>
          <T w="extrabold" size={19}>{user.full_name}</T>
          <T size={14} color={colors.muted} style={{ marginTop: 2 }}>{formatPhone(user.phone)}</T>
          <View style={styles.badge}>
            <Ionicons name="shield-checkmark" size={14} color={colors.blue500} />
            <T w="bold" size={12.5} color={colors.blue500} style={{ marginLeft: 6 }}>Profil vérifié</T>
          </View>
        </View>
      </View>
      <T size={13} color={colors.muted} style={{ marginTop: 10, marginLeft: 6 }}>
        <Ionicons name="location-outline" size={13} color={colors.muted} /> {user.address}
      </T>

      <View style={styles.menu}>
        {items.map((it, i) => (
          <Pressable key={it.label} onPress={it.onPress} style={[styles.item, i < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]} accessibilityRole="button">
            <Ionicons name={it.icon} size={24} color={colors.blue700} />
            <T w="semibold" size={16} style={{ flex: 1, marginLeft: 16 }}>{it.label}</T>
            <Ionicons name="chevron-forward" size={20} color={colors.faint} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  emptyRing: { width: 132, height: 132, borderRadius: 66, backgroundColor: '#E8F1FF', borderWidth: 2, borderColor: '#C3D9FF', alignItems: 'center', justifyContent: 'center' },
  gear: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.xl, padding: 20, marginTop: 20, ...shadow },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#E8F1FF', paddingHorizontal: 12, height: 28, borderRadius: 14, marginTop: 10 },
  menu: { backgroundColor: colors.white, borderRadius: radius.xl, paddingHorizontal: 18, marginTop: 22, ...shadow },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
});
