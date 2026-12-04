import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { BackHeader } from '../components/Common';
import { Field } from '../components/Field';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius } from '../theme';
import { formatPhone, normalizePhone } from '../utils/format';

export function Login() {
  const nav = useNav();
  const { lastPhone } = useApp();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState(lastPhone ? formatPhone(lastPhone) : '');
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    const p = normalizePhone(phone);
    if (!p) return setError('Numéro invalide. Exemple : +243 97 123 4567');
    setError(null);
    nav.push({ name: 'selfie', mode: 'login', phone: p });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <BackHeader title="Se connecter" subtitle="Entrez votre numéro, puis confirmez avec un selfie" onBack={nav.pop} />
      <View style={{ flex: 1, padding: 20 }}>
        <Field icon="call-outline" label="Téléphone" placeholder="+243 97 123 4567" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={error} />
        <View style={{ flexDirection: 'row', backgroundColor: colors.tint, borderRadius: radius.md, padding: 16, borderWidth: 1, borderColor: '#C3D9FF' }}>
          <Ionicons name="happy-outline" size={26} color={colors.blue700} />
          <T size={13} color="#27478F" style={{ flex: 1, marginLeft: 12 }}>Pas de mot de passe à retenir : votre visage vous reconnaît.</T>
        </View>
        <T size={14} color={colors.muted} align="center" style={{ marginTop: 24 }}>
          Pas encore de compte ?{' '}
          <T w="bold" size={14} color={colors.blue700} onPress={() => nav.replace({ name: 'register' })}>S’inscrire</T>
        </T>
      </View>
      <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 16) }}>
        <Button label="Continuer" arrow onPress={next} />
      </View>
    </KeyboardAvoidingView>
  );
}
