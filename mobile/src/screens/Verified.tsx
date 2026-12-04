import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { colors } from '../theme';

export function Verified() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const scale = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
  }, [scale]);

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={['#0B46B8', '#062A80', '#031A5C']} style={StyleSheet.absoluteFill} />
      <View style={styles.center}>
        <Animated.View style={[styles.halo, { transform: [{ scale }] }]}>
          <View style={styles.circle}>
            <Ionicons name="checkmark" size={72} color={colors.white} />
          </View>
        </Animated.View>
        <T w="extrabold" size={32} color={colors.white} align="center" style={{ marginTop: 30 }}>Identité vérifiée !</T>
        <T size={16} color="rgba(255,255,255,0.85)" align="center" style={{ marginTop: 10, lineHeight: 24 }}>
          Votre profil Halisi est maintenant activé et prêt à être utilisé.
        </T>
      </View>
      <Svg style={styles.wave} viewBox="0 0 400 150" preserveAspectRatio="none">
        <Path d="M0 50 C 100 10, 250 30, 400 0 L400 150 L0 150 Z" fill="#1E6FF0" opacity={0.85} />
        <Path d="M0 80 C 110 50, 250 100, 400 40 L400 150 L0 150 Z" fill="#19B5FE" opacity={0.6} />
        <Path d="M0 100 C 120 70, 260 120, 400 70 L400 150 L0 150 Z" fill="#F7F9FD" />
      </Svg>
      <View style={{ position: 'absolute', left: 26, right: 26, bottom: Math.max(insets.bottom, 18) + 14 }}>
        <Button label="Accéder à mon espace" variant="light" arrow onPress={() => nav.reset({ name: 'tabs' })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36, paddingBottom: 80 },
  halo: { width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(25,181,254,0.2)', alignItems: 'center', justifyContent: 'center' },
  circle: { width: 126, height: 126, borderRadius: 63, backgroundColor: '#19B5FE', alignItems: 'center', justifyContent: 'center' },
  wave: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, width: '100%' },
});
