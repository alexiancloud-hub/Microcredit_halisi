import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, shadow } from '../theme';
import { T } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'light' | 'outline';
  arrow?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
};

export function Button({ label, onPress, variant = 'primary', arrow, loading, disabled, style, small }: Props) {
  const bg = variant === 'primary' ? colors.navy800 : variant === 'light' ? colors.white : 'transparent';
  const fg = variant === 'primary' ? colors.white : colors.navy800;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        small && styles.small,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.88 : 1 },
        variant === 'outline' && { borderWidth: 1.5, borderColor: colors.navy800 },
        variant === 'primary' && shadow,
        style,
      ]}
    >
      {variant === 'primary' && (
        <LinearGradient colors={['#0A3FB0', '#1E6FF0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
      )}
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          <T w="bold" size={small ? 14 : 16} color={fg}>{label}</T>
          {arrow && <Ionicons name="arrow-forward" size={small ? 16 : 19} color={fg} style={{ marginLeft: 8 }} />}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, overflow: 'hidden' },
  small: { height: 40, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
