import React, { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GREETING } from '../components/ChatBubble';
import { T } from '../components/Text';
import { Category, SESSIONS } from '../data/sessions';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, fonts, radius, shadow } from '../theme';

const FILTERS: ('Tous' | Category)[] = ['Tous', 'Finance', 'Gestion'];

export function Training() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { chat, chatBusy, sendChat, watched } = useApp();
  const [filter, setFilter] = useState<'Tous' | Category>('Tous');
  const [text, setText] = useState('');

  const last = [...chat].reverse().find((m) => m.role === 'assistant') ?? GREETING;
  const list = SESSIONS.filter((s) => filter === 'Tous' || s.categories.includes(filter));

  const send = () => {
    const t = text.trim();
    if (!t || chatBusy) return;
    setText('');
    sendChat(t);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 20, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <T w="extrabold" size={25} align="center">Sessions préparatoires</T>
        <T size={14} color={colors.muted} align="center" style={{ marginTop: 6 }}>Apprenez, préparez-vous et développez vos compétences</T>

        {/* Assistant */}
        <View style={styles.chatCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={styles.botIcon}><Ionicons name="chatbubble-ellipses-outline" size={26} color={colors.white} /></View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <T w="bold" size={16}>Assistant Halisi</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <View style={styles.online} />
                <T w="medium" size={13} color={colors.blue500} style={{ marginLeft: 6 }}>En ligne</T>
              </View>
            </View>
            <Pressable onPress={() => nav.push({ name: 'chat' })} style={styles.full} accessibilityRole="button" accessibilityLabel="Ouvrir en plein écran">
              <T w="bold" size={13} color={colors.white}>Plein écran</T>
              <Ionicons name="expand-outline" size={13} color={colors.white} style={{ marginLeft: 6 }} />
            </Pressable>
          </View>
          <View style={styles.preview}>
            <T size={14.5} numberOfLines={4} color={last.error ? '#7F1D1D' : colors.ink}>{last.text}</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={send}
              returnKeyType="send"
              placeholder="Demandez un conseil préparatoire..."
              placeholderTextColor={colors.faint}
              style={styles.input}
              accessibilityLabel="Votre question"
            />
            <Pressable onPress={send} style={[styles.send, chatBusy && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel="Envoyer">
              {chatBusy ? <ActivityIndicator color={colors.white} /> : <Ionicons name="send" size={20} color={colors.white} />}
            </Pressable>
          </View>
        </View>

        {/* Filtres */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 20 }} contentContainerStyle={{ gap: 10 }}>
          {FILTERS.map((f) => {
            const on = filter === f;
            return (
              <Pressable key={f} onPress={() => setFilter(f)} style={[styles.filter, on && { backgroundColor: colors.navy800 }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <T w="bold" size={15} color={on ? colors.white : colors.muted}>{f}</T>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Vidéos */}
        <View style={{ marginTop: 16 }}>
          {list.map((s) => (
            <Pressable key={s.id} onPress={() => nav.push({ name: 'video', id: s.id })} style={styles.session} accessibilityRole="button" accessibilityLabel={`Lire : ${s.title}`}>
              <Image source={s.thumb} style={styles.thumb} />
              <View style={{ flex: 1, marginHorizontal: 14 }}>
                <T w="bold" size={15.5} numberOfLines={3}>{s.title}</T>
                <T size={13.5} color={colors.muted} style={{ marginTop: 4 }}>Durée : {s.minutes} min{watched.includes(s.id) ? '  ·  ✓ Vu' : ''}</T>
              </View>
              <View style={styles.play}><Ionicons name="play" size={20} color={colors.white} style={{ marginLeft: 2 }} /></View>
            </Pressable>
          ))}
          {list.length === 0 ? <T color={colors.muted} align="center" style={{ marginTop: 20 }}>Aucune session dans cette catégorie.</T> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chatCard: { marginTop: 22, borderRadius: 30, padding: 18, backgroundColor: '#F0F6FF', borderWidth: 1.4, borderColor: '#C3D9FF' },
  botIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center' },
  online: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.sky },
  full: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.navy800, paddingHorizontal: 16, height: 42, borderRadius: radius.pill },
  preview: { backgroundColor: colors.white, borderRadius: 22, padding: 16, marginTop: 14 },
  input: { flex: 1, height: 52, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1.2, borderColor: '#CFE0FF', paddingHorizontal: 18, fontFamily: fonts.regular, fontSize: 14.5, color: colors.ink },
  send: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  filter: { height: 46, paddingHorizontal: 22, borderRadius: radius.pill, backgroundColor: '#EDF1F6', alignItems: 'center', justifyContent: 'center' },
  session: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, padding: 12, marginBottom: 14, ...shadow },
  thumb: { width: 88, height: 60, borderRadius: 14 },
  play: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center' },
});
