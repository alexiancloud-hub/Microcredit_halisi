import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatBubble, GREETING } from '../components/ChatBubble';
import { BackHeader } from '../components/Common';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, fonts, radius } from '../theme';

const DEFAULT_SUGGESTIONS = [
  'Quels sont les documents nécessaires ?',
  'Comment fonctionne le remboursement ?',
  'Comment améliorer mon score ?',
  'Conseils pour mon exploitation',
];

export function Chat() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { chat, chatBusy, sendChat, suggestions } = useApp();
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);
  const data = [GREETING, ...chat];

  useEffect(() => {
    const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [chat.length, chatBusy]);

  const send = (value?: string) => {
    const t = (value ?? text).trim();
    if (!t || chatBusy) return;
    setText('');
    sendChat(t);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <BackHeader
        title="Assistant Halisi"
        onBack={nav.pop}
        right={<View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.sky, marginRight: 6 }} />}
      />
      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <ChatBubble message={item} />}
        contentContainerStyle={{ padding: 20, paddingBottom: 10 }}
        ListFooterComponent={chatBusy ? <View style={{ alignSelf: 'flex-start', marginLeft: 40 }}><ActivityIndicator color={colors.navy800} /></View> : undefined}
        keyboardShouldPersistTaps="handled"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 8 }} keyboardShouldPersistTaps="handled">
        {(suggestions.length ? suggestions : DEFAULT_SUGGESTIONS).map((s) => (
          <Pressable key={s} onPress={() => send(s)} style={styles.suggestion} accessibilityRole="button">
            <T w="semibold" size={13} color={colors.navy800}>{s}</T>
          </Pressable>
        ))}
      </ScrollView>
      <View style={[styles.inputRow, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => send()}
          returnKeyType="send"
          placeholder="Écrivez un message..."
          placeholderTextColor={colors.faint}
          style={styles.input}
          maxLength={600}
          accessibilityLabel="Votre message"
        />
        <Pressable onPress={() => send()} style={[styles.send, (chatBusy || !text.trim()) && { opacity: 0.55 }]} accessibilityRole="button" accessibilityLabel="Envoyer">
          <Ionicons name="send" size={20} color={colors.white} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  suggestion: { paddingHorizontal: 14, height: 38, borderRadius: radius.pill, backgroundColor: colors.tint, borderWidth: 1, borderColor: '#C3D9FF', alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8 },
  input: { flex: 1, height: 52, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1.2, borderColor: colors.border, paddingHorizontal: 18, fontFamily: fonts.regular, fontSize: 15, color: colors.ink },
  send: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
});
