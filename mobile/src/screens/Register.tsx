import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { BackHeader } from '../components/Common';
import { Field } from '../components/Field';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { colors, radius } from '../theme';
import { formatPhone, maskDate, normalizePhone, parseBirthDate } from '../utils/format';

export function Register() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    const cleanName = name.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 3 || !cleanName.includes(' ')) e.name = 'Entrez votre prénom et votre nom';
    const d = parseBirthDate(dob);
    if (!d.iso) e.dob = d.error ?? 'Date invalide';
    const p = normalizePhone(phone);
    if (!p) e.phone = 'Numéro invalide. Exemple : +243 97 123 4567';
    if (address.trim().length < 5) e.address = 'Entrez votre adresse (avenue, quartier, ville)';
    if (!consent) e.consent = 'Veuillez accepter le consentement biométrique pour continuer';
    setErrors(e);
    if (Object.keys(e).length) return;
    nav.push({
      name: 'selfie',
      mode: 'register',
      draft: { full_name: cleanName, birth_date: d.iso!, phone: p!, address: address.trim(), consent: true },
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <BackHeader title="Inscription" subtitle="Renseignez vos informations personnelles" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <Field icon="person-outline" label="Nom complet" placeholder="Prénom et nom" value={name} onChangeText={setName} autoCapitalize="words" error={errors.name} />
        <Field icon="calendar-outline" label="Date de naissance" placeholder="JJ/MM/AAAA" value={dob} onChangeText={(v) => setDob(maskDate(v))} keyboardType="number-pad" maxLength={10} error={errors.dob} />
        <Field icon="call-outline" label="Téléphone" placeholder="+243 97 123 4567" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={errors.phone} />
        {phone && normalizePhone(phone) ? <T size={12.5} color={colors.blue500} style={{ marginTop: -8, marginBottom: 12, marginLeft: 8 }}>{formatPhone(normalizePhone(phone)!)}</T> : null}
        <Field icon="location-outline" label="Adresse" placeholder="Avenue, quartier, ville" value={address} onChangeText={setAddress} autoCapitalize="words" error={errors.address} />

        <Pressable
          onPress={() => setConsent((v) => !v)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: consent }}
          style={[styles.consentBox, !!errors.consent && { borderColor: colors.red }]}
        >
          <View style={[styles.checkbox, consent && styles.checkboxOn]}>
            {consent ? <Ionicons name="checkmark" size={16} color={colors.white} /> : null}
          </View>
          <T size={13} color={colors.ink} style={{ flex: 1, marginLeft: 12, lineHeight: 19 }}>
            J’accepte la capture de mon visage pour créer et vérifier ma référence biométrique lors de mes demandes de crédit (prototype de démonstration).
          </T>
        </Pressable>
        {errors.consent ? <T size={12.5} color={colors.red} style={{ marginTop: 5, marginLeft: 8 }}>{errors.consent}</T> : null}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 16), paddingTop: 8 }}>
        <Button label="Continuer" arrow onPress={submit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  consentBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1.2,
    borderColor: colors.border,
    padding: 14,
    marginTop: 6,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.blue500,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxOn: {
    backgroundColor: colors.blue500,
  },
});
