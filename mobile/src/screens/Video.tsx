import React from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { BackHeader } from '../components/Common';
import { T } from '../components/Text';
import { SESSIONS } from '../data/sessions';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';

export function Video({ id }: { id: string }) {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { watched, markWatched } = useApp();
  const session = SESSIONS.find((s) => s.id === id) ?? SESSIONS[0];

  // session.url peut être un fichier local (require) ou un lien en ligne : expo-video accepte les deux.
  const player = useVideoPlayer(session.url, (p) => {
    p.loop = false;
    p.play();
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const done = watched.includes(session.id);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackHeader title="Formation" onBack={nav.pop} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 16) + 20 }} showsVerticalScrollIndicator={false}>
        <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000', ...shadow }}>
          <VideoView player={player} style={{ width: '100%', aspectRatio: 16 / 9 }} nativeControls fullscreenOptions={{ enable: true }} />
        </View>
        {status === 'error' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', borderRadius: radius.md, padding: 14, marginTop: 14, borderWidth: 1, borderColor: '#FECACA' }}>
            <Ionicons name="alert-circle" size={22} color={colors.red} />
            <T size={13.5} color="#7F1D1D" style={{ flex: 1, marginLeft: 10 }}>
              Impossible de lire cette vidéo. Si elle est en ligne, vérifiez votre connexion ; si elle est locale, vérifiez le fichier (format MP4).
            </T>
          </View>
        ) : null}
        <T w="extrabold" size={21} style={{ marginTop: 20 }}>{session.title}</T>
        <T size={13.5} color={colors.muted} style={{ marginTop: 4 }}>{session.categories.join(' · ')} · {session.minutes} min</T>
        <T size={15} style={{ marginTop: 14, lineHeight: 22 }}>{session.description}</T>

        <T w="bold" size={16} style={{ marginTop: 22, marginBottom: 10 }}>Ce que vous allez retenir</T>
        {session.points.map((p) => (
          <View key={p} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
            <T size={14.5} style={{ flex: 1, marginLeft: 10 }}>{p}</T>
          </View>
        ))}

        <View style={{ marginTop: 18 }}>
          <Button
            label={done ? 'Session terminée ✓' : 'Marquer comme terminée'}
            variant={done ? 'outline' : 'primary'}
            onPress={() => { markWatched(session.id); nav.pop(); }}
          />
        </View>
      </ScrollView>
    </View>
  );
}
