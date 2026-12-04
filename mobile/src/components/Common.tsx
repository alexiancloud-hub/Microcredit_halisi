import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { T } from './Text';

export function BackHeader({ title, subtitle, onBack, right }: { title: string; subtitle?: string; onBack: () => void; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Retour" style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>
        <T w="extrabold" size={20} align="center" style={{ flex: 1 }}>{title}</T>
        <View style={{ width: 46, alignItems: 'flex-end' }}>{right}</View>
      </View>
      {subtitle ? <T size={14} color={colors.muted} align="center" style={{ marginTop: 14 }}>{subtitle}</T> : null}
    </View>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string | null; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <View style={styles.error} accessibilityRole="alert">
      <Ionicons name="alert-circle" size={22} color={colors.red} />
      <T size={13.5} color="#7F1D1D" style={{ flex: 1, marginLeft: 10 }}>{message}</T>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={10}>
          <T w="bold" size={13.5} color={colors.red}>Réessayer</T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function LoadingOverlay({ visible, title, subtitle }: { visible: boolean; title: string; subtitle?: string }) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <ActivityIndicator size="large" color={colors.navy800} />
          <T w="bold" size={17} align="center" style={{ marginTop: 16 }}>{title}</T>
          {subtitle ? <T size={13.5} color={colors.muted} align="center" style={{ marginTop: 6 }}>{subtitle}</T> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  error: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA',
    borderRadius: radius.md, padding: 14, marginBottom: 14,
  },
  overlay: { flex: 1, backgroundColor: 'rgba(3,26,92,0.55)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  sheet: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 28, width: '100%', maxWidth: 340 },
});
