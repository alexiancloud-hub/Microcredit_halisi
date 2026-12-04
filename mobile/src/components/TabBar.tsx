import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tab } from '../navigation/Router';
import { colors } from '../theme';
import { T } from './Text';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const TABS: { key: Tab; label: string; icon: IconName; iconOn: IconName }[] = [
  { key: 'home', label: 'Accueil', icon: 'home-outline', iconOn: 'home' },
  { key: 'credits', label: 'Crédits', icon: 'card-outline', iconOn: 'card' },
  { key: 'training', label: 'Formations', icon: 'school-outline', iconOn: 'school' },
  { key: 'profile', label: 'Profil', icon: 'person-outline', iconOn: 'person' },
];

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {TABS.map((t) => {
        const on = tab === t.key;
        return (
          <Pressable key={t.key} style={styles.item} onPress={() => onChange(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
            <Ionicons name={on ? t.iconOn : t.icon} size={25} color={on ? colors.navy800 : '#8A97B0'} />
            <T w={on ? 'bold' : 'medium'} size={12} color={on ? colors.navy800 : '#8A97B0'} style={{ marginTop: 3 }}>{t.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', backgroundColor: colors.white, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border,
  },
  item: { flex: 1, alignItems: 'center' },
});
