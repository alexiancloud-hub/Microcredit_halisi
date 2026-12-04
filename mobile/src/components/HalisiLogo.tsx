import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';
import { T } from './Text';

/** Logo Halisi : un « i » (feuilles) et un « H » traversé d'un trait vert-jaune, avec dégradés. */
export function HalisiMark({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <SvgGradient id="hmL" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.35" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#C9E52A" />
        </SvgGradient>
        <SvgGradient id="hmR" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.4" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#25C4C0" />
        </SvgGradient>
        <SvgGradient id="hmS" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#B9E02A" />
          <Stop offset="1" stopColor="#E7F23B" />
        </SvgGradient>
      </Defs>
      <Circle cx={30} cy={27} r={9.5} fill="#FFFFFF" />
      <Rect x={20.5} y={40} width={19} height={46} rx={9.5} fill="url(#hmL)" />
      <Rect x={60} y={14} width={20} height={72} rx={10} fill="url(#hmR)" />
      <Path d="M30 76 C 42 70, 54 60, 72 47" stroke="url(#hmS)" strokeWidth={13} strokeLinecap="round" fill="none" />
      <Path d="M68 49 C 71 40, 79 36, 87 38 C 86 47, 78 52, 68 49 Z" fill="#1FA39A" />
      <Path d="M18 22 C 15 12, 23 5, 32 6 C 32 14, 26 20, 18 22 Z" fill="#1E9E94" />
      <Path d="M31 8 C 37 3, 45 5, 47 12 C 41 16, 35 14, 31 8 Z" fill="#2DB5A0" />
    </Svg>
  );
}

export function HalisiLogo({ size = 64, word = true, wordSize = 46 }: { size?: number; word?: boolean; wordSize?: number }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <HalisiMark size={size} />
      {word && <T w="extrabold" size={wordSize} color={colors.white} style={{ marginTop: 2, letterSpacing: -0.5 }}>Halisi</T>}
    </View>
  );
}
