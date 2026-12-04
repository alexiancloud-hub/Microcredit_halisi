import React from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useGate } from '../navigation/useGate';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';
import { usd } from '../utils/format';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Home() {
  const nav = useNav();
  const gate = useGate();
  const insets = useSafeAreaInsets();
  const { user, credits, hasNewAdvice } = useApp();
  const verified = !!user;

  const tiles: { icon: IconName; label: string; dot?: boolean; onPress: () => void }[] = [
    { icon: 'cash-outline', label: 'Demande de crédit', onPress: () => gate(() => nav.push({ name: 'selfie', mode: 'verify' })) },
    { icon: 'school-outline', label: 'Formations', onPress: () => nav.setTab('training') },
    { icon: 'help-buoy-outline', label: 'Assistance', onPress: () => nav.push({ name: 'support' }) },
    { icon: 'chatbubble-ellipses-outline', label: 'Conseils', dot: hasNewAdvice, onPress: () => nav.push({ name: 'advice' }) },
  ];

  const steps = [
    { label: 'Inscription', done: verified },
    { label: 'Vérification', done: verified },
    { label: '1ʳᵉ demande', done: credits.length > 0 },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={['#062A80', '#0B46B8']} style={[styles.header, { paddingTop: insets.top + 22 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Avatar size={60} />
          <View style={{ flex: 1, marginLeft: 16 }}>
            <T w="medium" size={15} color="#9CC8FF">Bonjour,</T>
            <T w="extrabold" size={22} color={colors.white}>{user ? user.first_name : 'Invité'}</T>
          </View>
          <Pressable style={styles.bell} accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => nav.push({ name: 'advice' })}>
            <Ionicons name="notifications-outline" size={24} color={colors.white} />
          </Pressable>
        </View>

        {verified ? (
          <View style={[styles.status, { backgroundColor: '#1E6FF0' }]}>
            <View style={[styles.statusIcon, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
              <Ionicons name="shield-checkmark-outline" size={26} color={colors.white} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <T w="bold" size={16.5} color={colors.white}>Compte vérifié</T>
              <T size={13.5} color="rgba(255,255,255,0.92)">Votre identité est confirmée</T>
            </View>
            <Ionicons name="checkmark" size={30} color={colors.white} />
          </View>
        ) : (
          <Pressable style={[styles.status, { backgroundColor: colors.warnBg, borderWidth: 1.2, borderColor: '#B8962B' }]} onPress={() => nav.push({ name: 'register' })} accessibilityRole="button">
            <View style={[styles.statusIcon, { backgroundColor: 'rgba(228,183,46,0.25)' }]}>
              <Ionicons name="alert-circle-outline" size={28} color={colors.gold} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <T w="bold" size={16.5} color="#F8E27A">Compte non vérifié</T>
              <T size={13.5} color="rgba(255,255,255,0.88)">Appuyez ici pour finaliser l’inscription</T>
            </View>
            <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.8)" />
          </Pressable>
        )}

        <View style={styles.balance}>
          <View style={{ flex: 1 }}>
            <T w="medium" size={14.5} color="#9CC8FF">Solde disponible</T>
            <T w="extrabold" size={32} color={colors.white} style={{ marginTop: 2 }}>{usd(0)}</T>
          </View>
          <Pressable style={styles.more} onPress={() => nav.setTab('credits')} accessibilityRole="button" accessibilityLabel="Voir plus">
            <T w="bold" size={14.5} color={colors.navy800}>Voir plus</T>
            <Ionicons name="arrow-forward" size={15} color={colors.navy800} style={{ marginLeft: 6 }} />
          </Pressable>
        </View>
      </LinearGradient>

      <View style={{ paddingHorizontal: 20 }}>
        <T w="extrabold" size={19} style={{ marginTop: 24, marginBottom: 14 }}>Accès rapides</T>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {tiles.map((t) => (
            <Pressable key={t.label} style={styles.tileWrap} onPress={t.onPress} accessibilityRole="button" accessibilityLabel={t.label}>
              <View style={styles.tile}>
                <Ionicons name={t.icon} size={30} color={colors.blue500} />
                {t.dot ? <View style={styles.dot} /> : null}
              </View>
              <T w="semibold" size={13} color={colors.navy800} align="center" style={{ marginTop: 8 }}>{t.label}</T>
            </Pressable>
          ))}
        </View>

        {/* Parcours */}
        <View style={styles.journey}>
          <T w="bold" size={14.5} color={colors.navy800} style={{ marginBottom: 12 }}>Votre parcours</T>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {steps.map((s, i) => (
              <React.Fragment key={s.label}>
                <View style={{ alignItems: 'center', width: 78 }}>
                  <View style={[styles.stepCircle, s.done && { backgroundColor: colors.sky, borderColor: colors.sky }]}>
                    {s.done ? <Ionicons name="checkmark" size={16} color={colors.white} /> : <T w="bold" size={13} color={colors.faint}>{i + 1}</T>}
                  </View>
                  <T w="medium" size={11.5} color={s.done ? colors.navy800 : colors.muted} style={{ marginTop: 5 }}>{s.label}</T>
                </View>
                {i < steps.length - 1 ? <View style={[styles.stepLine, steps[i + 1].done && { backgroundColor: colors.sky }]} /> : null}
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* Bannière */}
        <Pressable onPress={() => nav.setTab('training')} accessibilityRole="button" accessibilityLabel="Découvrir les formations">
          <ImageBackground source={require('../../assets/images/home-banner.jpg')} style={styles.banner} imageStyle={{ borderRadius: radius.lg }} resizeMode="cover">
            <LinearGradient colors={['rgba(3,26,92,0.55)', 'rgba(3,26,92,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 0.8, y: 0.5 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }]} />
            <T w="extrabold" size={20} color={colors.white} style={{ maxWidth: '62%' }}>Cultivez vos rêves avec Halisi</T>
            <View style={styles.discover}>
              <T w="bold" size={13.5} color={colors.navy800}>Découvrir</T>
              <Ionicons name="arrow-forward" size={14} color={colors.navy800} style={{ marginLeft: 6 }} />
            </View>
          </ImageBackground>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.navy800, paddingHorizontal: 20, paddingBottom: 26, borderBottomLeftRadius: 38, borderBottomRightRadius: 38,
    shadowColor: '#031A5C', shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  bell: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 14, marginTop: 20 },
  statusIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  balance: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.darkCard, borderRadius: radius.lg, padding: 20, marginTop: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  more: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, paddingHorizontal: 18, height: 44, borderRadius: radius.pill },
  tileWrap: { width: '23%', alignItems: 'center' },
  tile: { width: 72, height: 72, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow },
  dot: { position: 'absolute', top: -2, right: -2, width: 13, height: 13, borderRadius: 7, backgroundColor: colors.blue500, borderWidth: 2, borderColor: colors.bg },
  journey: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginTop: 24, ...shadow },
  stepCircle: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#D5DCE3', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  stepLine: { flex: 1, height: 3, borderRadius: 2, backgroundColor: '#E1E7EC', marginBottom: 18 },
  banner: { height: 170, marginTop: 24, borderRadius: radius.lg, padding: 20, justifyContent: 'space-between', overflow: 'hidden' },
  discover: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.white, paddingHorizontal: 16, height: 38, borderRadius: radius.pill },
});
