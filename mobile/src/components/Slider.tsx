import React, { useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';
import { colors } from '../theme';

type Props = { min: number; max: number; step: number; value: number; onChange: (v: number) => void };
const THUMB = 30;

/** Curseur sans dépendance : toute la zone est tactile, un appui ou un glissement règle la valeur. */
export function Slider({ min, max, step, value, onChange }: Props) {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const startX = useRef(0);
  const cb = useRef({ min, max, step, onChange });
  cb.current = { min, max, step, onChange };

  const update = (x: number) => {
    const w = widthRef.current - THUMB;
    if (w <= 0) return;
    const ratio = Math.min(1, Math.max(0, (x - THUMB / 2) / w));
    const { min: lo, max: hi, step: st, onChange: fn } = cb.current;
    const raw = lo + ratio * (hi - lo);
    fn(Math.min(hi, Math.max(lo, Math.round(raw / st) * st)));
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        startX.current = e.nativeEvent.locationX;
        update(startX.current);
      },
      onPanResponderMove: (_e, g) => update(startX.current + g.dx),
    }),
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };

  const ratio = (value - min) / (max - min);
  const left = ratio * Math.max(0, width - THUMB);

  return (
    <View
      style={styles.zone}
      onLayout={onLayout}
      {...pan.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityValue={{ min, max, now: value }}
    >
      <View pointerEvents="none" style={styles.track} />
      <View pointerEvents="none" style={[styles.fill, { width: left + THUMB / 2 }]} />
      <View pointerEvents="none" style={[styles.thumb, { left }]}>
        <View style={styles.thumbDot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: { height: 44, justifyContent: 'center' },
  track: { position: 'absolute', left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: '#E3E9EE' },
  fill: { position: 'absolute', left: 0, height: 8, borderRadius: 4, backgroundColor: '#9DBCF5' },
  thumb: {
    position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  thumbDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.navy800 },
});
