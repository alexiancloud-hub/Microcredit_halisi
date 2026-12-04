import React, { useEffect, useRef, useState } from 'react';
import { Image, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Dots } from '../components/Dots';
import { HalisiLogo } from '../components/HalisiLogo';
import { T } from '../components/Text';
import { useNav } from '../navigation/Router';
import { useApp } from '../state/AppContext';
import { colors, radius, shadow } from '../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const FEATURES: { icon: IconName; label: string }[] = [
  { icon: 'stopwatch-outline', label: 'Traitement rapide' },
  { icon: 'shield-checkmark', label: 'Sécurité garantie' },
  { icon: 'people-outline', label: 'Accompagnement personnalisé' },
];

// Cadrage de la photo : elle occupe cette part de la hauteur de l'écran (comme sur la maquette)
const PHOTO_SHARE = 0.76;

/** Premier écran. Courbes, couleurs et positions mesurées sur la maquette (fractions de la largeur w et de la hauteur h). */
function SplashPage({ w, h }: { w: number; h: number }) {
  const X = (f: number) => (f * w).toFixed(1);
  const Y = (f: number) => (f * h).toFixed(1);

  // Photo 2:3 (1024x1536), collée en haut, centrée, jamais déformée
  const photoW = Math.max(w, (PHOTO_SHARE * h) / 1.5);
  const photoH = photoW * 1.5;

  // Bandes bleues translucides derrière le logo : une à gauche qui descend, une à droite qui remonte
  const leftBand = `M0 ${Y(0.535)} C ${X(0.12)} ${Y(0.58)}, ${X(0.28)} ${Y(0.66)}, ${X(0.42)} ${Y(0.705)} C ${X(0.3)} ${Y(0.715)}, ${X(0.12)} ${Y(0.675)}, 0 ${Y(0.628)} Z`;
  const rightBand = `M${w} ${Y(0.55)} C ${X(0.88)} ${Y(0.575)}, ${X(0.7)} ${Y(0.63)}, ${X(0.52)} ${Y(0.7)} C ${X(0.62)} ${Y(0.712)}, ${X(0.84)} ${Y(0.69)}, ${w} ${Y(0.637)} Z`;
  const leftBand2 = `M0 ${Y(0.648)} C ${X(0.1)} ${Y(0.685)}, ${X(0.22)} ${Y(0.725)}, ${X(0.36)} ${Y(0.745)} C ${X(0.24)} ${Y(0.755)}, ${X(0.1)} ${Y(0.725)}, 0 ${Y(0.7)} Z`;
  const rightBand2 = `M${w} ${Y(0.66)} C ${X(0.85)} ${Y(0.69)}, ${X(0.7)} ${Y(0.73)}, ${X(0.56)} ${Y(0.752)} C ${X(0.7)} ${Y(0.762)}, ${X(0.88)} ${Y(0.742)}, ${w} ${Y(0.722)} Z`;

  // Rubans du bas : grande courbe « sourire », bande intermédiaire, coin turquoise et coin blanc
  const ribbon1 = `M0 ${Y(0.865)} C ${X(0.22)} ${Y(0.898)}, ${X(0.45)} ${Y(0.95)}, ${X(0.7)} ${Y(0.953)} C ${X(0.82)} ${Y(0.955)}, ${X(0.93)} ${Y(0.92)}, ${w} ${Y(0.882)} L${w} ${h} L0 ${h} Z`;
  const ribbon2 = `M0 ${Y(0.905)} C ${X(0.2)} ${Y(0.925)}, ${X(0.42)} ${Y(0.968)}, ${X(0.65)} ${Y(0.978)} C ${X(0.8)} ${Y(0.984)}, ${X(0.92)} ${Y(0.96)}, ${w} ${Y(0.935)} L${w} ${h} L0 ${h} Z`;
  const ribbon3 = `M${X(0.45)} ${h} C ${X(0.6)} ${Y(0.992)}, ${X(0.82)} ${Y(0.975)}, ${w} ${Y(0.95)} L${w} ${h} Z`;
  const white = `M0 ${Y(0.908)} C ${X(0.2)} ${Y(0.93)}, ${X(0.4)} ${Y(0.965)}, ${X(0.58)} ${h} L0 ${h} Z`;

  // Un élément centré à la hauteur yc (fraction de h)
  const At = ({ yc, hh, children }: { yc: number; hh: number; children: React.ReactNode }) => (
    <View style={{ position: 'absolute', left: 0, right: 0, top: yc * h - hh / 2, height: hh, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </View>
  );

  return (
    <View style={{ width: w, height: h, backgroundColor: '#021348' }}>
      <Image
        source={require('../../assets/images/splash-woman.jpg')}
        style={{ position: 'absolute', top: 0, left: (w - photoW) / 2, width: photoW, height: photoH }}
        resizeMode="cover"
      />

      {/* voile bleu progressif : la photo se fond dans le bleu marine (opaque avant la fin de la photo) */}
      <LinearGradient
        colors={['rgba(14,72,205,0)', 'rgba(14,72,205,0.66)', '#0B3AA6', '#06277C', '#031A5C', '#021348']}
        locations={[0, 0.16, 0.3, 0.52, 0.76, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: h * 0.5, bottom: 0 }}
      />

      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <SvgGradient id="lb" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#1F72FF" stopOpacity="0.95" />
            <Stop offset="0.55" stopColor="#1250D8" stopOpacity="0.75" />
            <Stop offset="1" stopColor="#0A3FB5" stopOpacity="0" />
          </SvgGradient>
          <SvgGradient id="rb" x1="1" y1="0" x2="0" y2="0">
            <Stop offset="0" stopColor="#1F72FF" stopOpacity="0.95" />
            <Stop offset="0.55" stopColor="#1250D8" stopOpacity="0.75" />
            <Stop offset="1" stopColor="#0A3FB5" stopOpacity="0" />
          </SvgGradient>
          <SvgGradient id="lb2" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#1757D8" stopOpacity="0.6" />
            <Stop offset="1" stopColor="#0A3FB5" stopOpacity="0" />
          </SvgGradient>
          <SvgGradient id="rb2" x1="1" y1="0" x2="0" y2="0">
            <Stop offset="0" stopColor="#1757D8" stopOpacity="0.6" />
            <Stop offset="1" stopColor="#0A3FB5" stopOpacity="0" />
          </SvgGradient>
          <SvgGradient id="r1" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#17A3FF" />
            <Stop offset="0.45" stopColor="#0B58F0" />
            <Stop offset="1" stopColor="#1F78FF" />
          </SvgGradient>
          <SvgGradient id="r2" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#1E8CFF" />
            <Stop offset="1" stopColor="#0E5BEE" />
          </SvgGradient>
          <SvgGradient id="r3" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#3AA6FF" />
            <Stop offset="1" stopColor="#7FD6FF" />
          </SvgGradient>
        </Defs>
        <Path d={leftBand2} fill="url(#lb2)" />
        <Path d={rightBand2} fill="url(#rb2)" />
        <Path d={leftBand} fill="url(#lb)" />
        <Path d={rightBand} fill="url(#rb)" />
        <Path d={ribbon1} fill="url(#r1)" />
        <Path d={ribbon2} fill="url(#r2)" opacity={0.85} />
        <Path d={ribbon3} fill="url(#r3)" />
        <Path d={white} fill="#FFFFFF" />
      </Svg>

      {/* textes, positionnés comme sur la maquette */}
      <At yc={0.57} hh={h * 0.12}><HalisiLogo size={w * 0.36} word={false} /></At>
      <At yc={0.667} hh={w * 0.3}><T w="extrabold" size={Math.round(w * 0.21)} color={colors.white} numberOfLines={1} style={{ letterSpacing: -1 }}>Halisi</T></At>
      <At yc={0.722} hh={40}><T w="medium" size={Math.round(w * 0.056)} color="rgba(255,255,255,0.95)" align="center" numberOfLines={1} adjustsFontSizeToFit>Microcrédit • Simple • Rapide • Sécurisé</T></At>
      <At yc={0.765} hh={10}><View style={{ width: w * 0.22, height: 3, borderRadius: 2, backgroundColor: colors.sky }} /></At>
      <At yc={0.805} hh={w * 0.12}><T w="bold" size={Math.round(w * 0.075)} color={colors.white} align="center" numberOfLines={1} adjustsFontSizeToFit>Réalisez vos projets,</T></At>
      <At yc={0.839} hh={w * 0.12}><T w="bold" size={Math.round(w * 0.075)} color={colors.sky} align="center" numberOfLines={1} adjustsFontSizeToFit>bâtissez un meilleur avenir.</T></At>
      <At yc={0.904} hh={20}><Dots active={0} /></At>
    </View>
  );
}

export function Onboarding() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useApp();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState(0);
  const touched = useRef(false);
  const { width, height } = size;

  const onLayout = (e: LayoutChangeEvent) =>
    setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });

  // Le premier écran défile tout seul vers la présentation, sauf si la personne touche l'écran.
  useEffect(() => {
    if (!width) return;
    const t = setTimeout(() => {
      if (!touched.current) scroller.current?.scrollTo({ x: width, animated: true });
    }, 3200);
    return () => clearTimeout(t);
  }, [width]);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width) setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const start = () => {
    completeOnboarding();
    nav.reset({ name: 'tabs' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy900 }} onLayout={onLayout}>
      {width > 0 && (
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          bounces={false}
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={() => { touched.current = true; }}
          onMomentumScrollEnd={onEnd}
          onScrollEndDrag={onEnd}
          scrollEventThrottle={16}
        >
          {/* ---------- Interface 1 : splash ---------- */}
          <SplashPage w={width} h={height} />

          {/* ---------- Interface 2 : bienvenue ---------- */}
          <View style={{ width, height, backgroundColor: colors.white }}>
            <Image source={require('../../assets/images/welcome-banner.jpg')} style={{ width, height: height * 0.46 }} resizeMode="cover" />
            <Svg style={{ position: 'absolute', top: height * 0.46 - 104, left: 0, width, height: 136 }} viewBox="0 0 400 136" preserveAspectRatio="none">
              <Defs>
                <SvgGradient id="wc1" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor="#0A3FB0" />
                  <Stop offset="1" stopColor="#1E6FF0" />
                </SvgGradient>
              </Defs>
              <Path d="M0 24 C 70 -4, 150 36, 236 72 C 304 100, 362 78, 400 34 L400 136 L0 136 Z" fill="url(#wc1)" />
              <Path d="M0 54 C 92 30, 196 100, 286 100 C 346 100, 382 80, 400 58 L400 136 L0 136 Z" fill="#19B5FE" opacity={0.5} />
              <Path d="M0 84 C 120 58, 270 124, 400 66 L400 136 L0 136 Z" fill="#FFFFFF" />
            </Svg>
            <View style={{ flex: 1, paddingHorizontal: 26, paddingTop: 22, paddingBottom: Math.max(insets.bottom, 16) + 6, justifyContent: 'space-between' }}>
              <View>
                <T w="extrabold" size={37} color="#0B2A7A" style={{ lineHeight: 44 }}>Bienvenue sur{'\n'}Halisi !</T>
                <T size={17} color="#1B2A4A" style={{ marginTop: 12, lineHeight: 25 }}>
                  Obtenez un microcrédit facilement pour développer votre activité ou réaliser vos projets.
                </T>
              </View>

              <View style={styles.features}>
                {FEATURES.map((f) => (
                  <View key={f.label} style={styles.feature}>
                    <Ionicons name={f.icon} size={34} color={colors.blue500} />
                    <T w="semibold" size={12.5} align="center" style={{ marginTop: 8, lineHeight: 17, color: '#0B2A7A' }}>{f.label}</T>
                  </View>
                ))}
              </View>

              <View>
                <Button label="Commencer" arrow onPress={start} />
                <T
                  w="bold" size={16.5} color={colors.blue600} align="center"
                  style={{ marginTop: 16, paddingVertical: 6 }}
                  onPress={() => { completeOnboarding(); nav.push({ name: 'login' }); }}
                  accessibilityRole="link"
                >
                  Se connecter
                </T>
                <View style={{ marginTop: 8 }}>
                  <Dots active={Math.max(page, 1)} inactive="#D3DDF0" />
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  features: { flexDirection: 'row', gap: 10 },
  feature: {
    flex: 1, minHeight: 128, backgroundColor: colors.white, borderRadius: radius.md, alignItems: 'center',
    justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 14, ...shadow,
  },
});
