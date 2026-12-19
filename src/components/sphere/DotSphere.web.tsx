import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import {
  createDotSphereScene,
  DotSphereController,
  SphereState,
} from './DotSphereScene';
import { DotSphereFallback, DotSphereProps } from './DotSphereFallback';

export type { DotSphereProps, SphereState };

/**
 * Web Three.js Dotted AI Sphere:
 * - Isolated WebGL canvas ref, zero React state churn inside render loop.
 * - Gentle mouse parallax across window.
 * - Graceful SVG fallback for mini status indicators (< 64px) or WebGL loss.
 */
export function DotSphere({ size = 240, state = 'idle', pulseKey = 0 }: DotSphereProps) {
  const { isDark } = useTheme();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<DotSphereController | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const useFallback = webglFailed || size < 64;

  useEffect(() => {
    if (useFallback) return;
    const node = mountRef.current;
    if (!node) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    try {
      const ctrl = createDotSphereScene({
        container: node,
        size,
        mobile: size < 190,
        isLightMode: !isDark,
        initialState: state,
        reducedMotion: Boolean(prefersReduced),
        onContextLost: () => setWebglFailed(true),
      });
      controllerRef.current = ctrl;

      const onPointerMove = (e: PointerEvent) => {
        if (window.innerWidth < 768) return;
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        ctrl.setPointer(nx, ny);
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        ctrl.dispose();
        controllerRef.current = null;
      };
    } catch {
      setWebglFailed(true);
    }
    // Mount WebGL renderer once; state/size/theme sync below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useFallback]);

  useEffect(() => {
    controllerRef.current?.setState(state);
  }, [state]);

  useEffect(() => {
    controllerRef.current?.setThemeMode(!isDark);
  }, [isDark]);

  useEffect(() => {
    controllerRef.current?.setSize(size);
  }, [size]);

  useEffect(() => {
    if (pulseKey > 0) {
      controllerRef.current?.triggerSubmitPulse();
    }
  }, [pulseKey]);

  if (useFallback) {
    return <DotSphereFallback size={size} state={state} pulseKey={pulseKey} />;
  }

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <div
        ref={mountRef}
        style={{
          width: size,
          height: size,
          pointerEvents: 'none',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
