import React from 'react';
import { KeyboardTypeOptions, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius } from '../theme';
import { T } from './Text';

type Props = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  label?: string;
  error?: string | null;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  suffix?: string;
};

export function Field({ icon, value, onChangeText, placeholder, label, error, keyboardType, maxLength, autoCapitalize = 'sentences', suffix }: Props) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <T w="semibold" size={13} color={colors.muted} style={{ marginBottom: 6, marginLeft: 6 }}>{label}</T> : null}
      <View style={[styles.box, !!error && { borderColor: colors.red }]}>
        <Ionicons name={icon} size={21} color={colors.faint} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          keyboardType={keyboardType}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          accessibilityLabel={label ?? placeholder}
        />
        {suffix ? <T w="semibold" size={13} color={colors.muted}>{suffix}</T> : null}
      </View>
      {error ? <T size={12.5} color={colors.red} style={{ marginTop: 5, marginLeft: 8 }}>{error}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row', alignItems: 'center', height: 58, borderRadius: radius.pill, backgroundColor: colors.white,
    borderWidth: 1.2, borderColor: colors.border, paddingHorizontal: 20,
  },
  input: { flex: 1, marginLeft: 14, fontFamily: fonts.medium, fontSize: 15.5, color: colors.ink, paddingVertical: 0 },
});
