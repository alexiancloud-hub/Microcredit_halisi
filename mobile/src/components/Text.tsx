import React from 'react';
import { Text, TextProps } from 'react-native';
import { colors, fonts } from '../theme';

type Props = TextProps & {
  w?: keyof typeof fonts;
  size?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
};

export function T({ w = 'regular', size = 15, color = colors.ink, align, style, children, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[{ fontFamily: fonts[w], fontSize: size, color, textAlign: align, lineHeight: Math.round(size * 1.38) }, style]}
    >
      {children}
    </Text>
  );
}
