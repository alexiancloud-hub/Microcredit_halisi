import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { ChatMessage } from '../types';
import { T } from './Text';

export function ChatBubble({ message }: { message: ChatMessage }) {
  const mine = message.role === 'user';
  return (
    <View style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
      {!mine && (
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center', marginRight: 8, marginTop: 2 }}>
          <Ionicons name="chatbubble-ellipses" size={16} color={colors.white} />
        </View>
      )}
      <View
        style={{
          maxWidth: '80%', paddingHorizontal: 15, paddingVertical: 11, borderRadius: 20,
          borderTopLeftRadius: mine ? 20 : 6, borderTopRightRadius: mine ? 6 : 20,
          backgroundColor: mine ? colors.navy800 : message.error ? '#FEF2F2' : colors.white,
          borderWidth: mine ? 0 : 1, borderColor: message.error ? '#FECACA' : colors.border,
        }}
      >
        <T size={14.5} color={mine ? colors.white : message.error ? '#7F1D1D' : colors.ink} style={{ lineHeight: 21 }}>{message.text}</T>
      </View>
    </View>
  );
}

export const GREETING: ChatMessage = {
  id: 'greeting',
  role: 'assistant',
  text: 'Bonjour ! 👋 Je suis votre assistant Halisi. Comment puis-je vous aider aujourd’hui ?',
};
