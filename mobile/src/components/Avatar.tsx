import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE } from '../config';
import { colors } from '../theme';
import { useApp } from '../state/AppContext';

/** Photo du profil (selfie d'inscription servi par le backend), ou icône si indisponible. */
export function Avatar({ size = 58, ring = true }: { size?: number; ring?: boolean }) {
  const { user, token } = useApp();
  const [failed, setFailed] = useState(false);
  const showPhoto = !!user && !!token && !failed;
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: ring ? 2.5 : 0, borderColor: user ? '#4FC3FF' : 'rgba(255,255,255,0.18)',
      }}
    >
      {showPhoto ? (
        <Image
          source={{ uri: `${API_BASE}/users/me/avatar?u=${user!.id}`, headers: { Authorization: `Bearer ${token}` } }}
          style={{ width: size, height: size }}
          onError={() => setFailed(true)}
          accessibilityLabel="Photo de profil"
        />
      ) : (
        <Ionicons name="person-outline" size={size * 0.48} color={colors.white} />
      )}
    </View>
  );
}
