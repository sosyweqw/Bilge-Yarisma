import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import type { SphereState } from './DotSphereScene';

export interface DotSphereProps {
  size?: number;
  state?: SphereState;
  pulseKey?: number;
}

/**
 * Pure SVG/Reanimated Dotted AI Sphere fallback for native iOS/Android,
 * miniature status indicators (< 64px), or environments without WebGL.
 */
export function DotSphereFallback({ size = 180, state = 'idle' }: DotSphereProps) {
  const { isDark } = useTheme();
  const rot = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    const dur = state === 'thinking' ? 4200 : state === 'submitting' ? 7500 : 18000;
    rot.value = withRepeat(withTiming(360, { duration: dur, easing: Easing.linear }), -1, false);
  }, [rot, state]);

  useEffect(() => {
    const targetScale = state === 'submitting' ? 0.88 : state === 'thinking' ? 1.05 : 1.015;
    scale.value = withRepeat(
      withSequence(
        withTiming(targetScale, {
          duration: state === 'thinking' ? 680 : 1900,
          easing: Easing.inOut(Easing.quad),
        }),
        withTiming(1, {
          duration: state === 'thinking' ? 680 : 1900,
          easing: Easing.inOut(Easing.quad),
        })
      ),
      -1,
      false
    );
  }, [scale, state]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot.value}deg` }],
  }));
  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const dots = useMemo(() => {
    const count = size < 56 ? 34 : 110;
    const out: Array<{ cx: number; cy: number; r: number; isRed: boolean; op: number }> = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const x = Math.cos(theta) * rr;
      const z = Math.sin(theta) * rr;
      const proj = 42;
      const cx = 50 + x * proj;
      const cy = 50 + y * proj;
      const hash = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const isRed = hash > 0.76;
      const op = 0.28 + ((z + 1) / 2) * 0.72;
      const r = size < 56 ? 1.9 + ((z + 1) / 2) * 1.1 : 0.7 + ((z + 1) / 2) * 0.75;
      out.push({ cx, cy, r, isRed, op });
    }
    return out;
  }, [size]);

  const whiteHex = isDark ? '#F5F5F5' : '#161616';
  const redHex = state === 'thinking' ? '#F24E5A' : '#C1121F';

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View style={[StyleSheet.absoluteFillObject, scaleStyle]}>
        <Animated.View style={[StyleSheet.absoluteFillObject, spinStyle]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            {dots.map((d, i) => (
              <Circle
                key={i}
                cx={d.cx}
                cy={d.cy}
                r={d.r}
                fill={d.isRed ? redHex : whiteHex}
                opacity={d.isRed && state === 'thinking' ? Math.min(1, d.op + 0.2) : d.op}
              />
            ))}
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
