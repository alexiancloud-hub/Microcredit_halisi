import React from 'react';
import { View } from 'react-native';
import { colors } from '../theme';

/** Trois points ronds : le point actif est bleu ciel (comme sur la maquette). */
export function Dots({ active, total = 3, inactive = 'rgba(20,70,170,0.9)' }: { active: number; total?: number; inactive?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'center' }}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: i === active ? colors.sky : inactive }} />
      ))}
    </View>
  );
}
