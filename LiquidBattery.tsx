import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Defs, ClipPath, Rect, Path, G, LinearGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withRepeat,
  withTiming,
  withSpring,
  Easing,
  interpolate,
  useDerivedValue,
} from 'react-native-reanimated';
import { COLORS } from '@/constants/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

const W = 160;
const H = 280;
const BORDER = 4;
const RADIUS = 18;
const TERM_W = 40;
const TERM_H = 14;
const AMPLITUDE = 8;

interface Props {
  progress: number; // 0–100
  isActive: boolean;
}

export default function LiquidBattery({ progress, isActive }: Props) {
  const fillLevel = useSharedValue(0);
  const wavePhase = useSharedValue(0);
  const shimmer = useSharedValue(0);

  useEffect(() => {
    fillLevel.value = withSpring(progress / 100, { damping: 14, stiffness: 60 });
  }, [progress]);

  useEffect(() => {
    if (isActive) {
      wavePhase.value = withRepeat(
        withTiming(2 * Math.PI, { duration: 2200, easing: Easing.linear }),
        -1,
        false
      );
      shimmer.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
    } else {
      wavePhase.value = withRepeat(
        withTiming(2 * Math.PI, { duration: 4000, easing: Easing.linear }),
        -1,
        false
      );
    }
  }, [isActive]);

  const fillY = useDerivedValue(() => H - H * fillLevel.value);

  const wavePath = useAnimatedProps(() => {
    const y = fillY.value;
    const amp = isActive
      ? AMPLITUDE + interpolate(shimmer.value, [0, 1], [0, 4])
      : AMPLITUDE * 0.5;
    const phase = wavePhase.value;

    const pts: string[] = [];
    const steps = 8;
    const stepW = W / steps;

    pts.push(`M 0 ${y + amp * Math.sin(phase)}`);
    for (let i = 0; i <= steps; i++) {
      const x = i * stepW;
      const waveY = y + amp * Math.sin(phase + (i / steps) * 2 * Math.PI);
      if (i === 0) {
        pts[0] = `M 0 ${waveY}`;
      } else {
        const cpX = x - stepW * 0.5;
        const cpY = y + amp * Math.sin(phase + ((i - 0.5) / steps) * 2 * Math.PI);
        pts.push(`Q ${cpX} ${cpY} ${x} ${waveY}`);
      }
    }
    pts.push(`L ${W} ${H} L 0 ${H} Z`);
    return { d: pts.join(' ') };
  });

  const overlayPath = useAnimatedProps(() => {
    const y = fillY.value;
    const amp = AMPLITUDE * 0.5;
    const phase = wavePhase.value + Math.PI * 0.4;

    const pts: string[] = [];
    const steps = 8;
    const stepW = W / steps;

    pts.push(`M 0 ${y + amp * Math.sin(phase)}`);
    for (let i = 0; i <= steps; i++) {
      const x = i * stepW;
      const waveY = y + amp * Math.sin(phase + (i / steps) * 2 * Math.PI);
      if (i === 0) {
        pts[0] = `M 0 ${waveY}`;
      } else {
        const cpX = x - stepW * 0.5;
        const cpY = y + amp * Math.sin(phase + ((i - 0.5) / steps) * 2 * Math.PI);
        pts.push(`Q ${cpX} ${cpY} ${x} ${waveY}`);
      }
    }
    pts.push(`L ${W} ${H} L 0 ${H} Z`);
    return { d: pts.join(' ') };
  });

  const pct = Math.round(progress);
  const glowColor =
    pct < 20 ? COLORS.error : pct < 50 ? COLORS.warning : COLORS.neonGreen;
  const fillColor =
    pct < 20 ? '#FF453A' : pct < 50 ? '#FF9F0A' : '#39FF14';

  return (
    <View style={styles.wrapper}>
      {/* Outer glow */}
      <View style={[styles.glow, { shadowColor: glowColor }]} />

      {/* Terminal nub */}
      <View style={[styles.terminal, { backgroundColor: glowColor }]} />

      {/* SVG Battery */}
      <View style={styles.svgContainer}>
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <Defs>
            <ClipPath id="battClip">
              <Rect
                x={BORDER}
                y={BORDER}
                width={W - BORDER * 2}
                height={H - BORDER * 2}
                rx={RADIUS - BORDER}
                ry={RADIUS - BORDER}
              />
            </ClipPath>
            <LinearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={fillColor} stopOpacity="0.95" />
              <Stop offset="100%" stopColor={fillColor} stopOpacity="0.7" />
            </LinearGradient>
            <LinearGradient id="overlayGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {/* Battery outline */}
          <Rect
            x={0}
            y={0}
            width={W}
            height={H}
            rx={RADIUS}
            ry={RADIUS}
            fill="rgba(0,0,0,0)"
            stroke={glowColor}
            strokeWidth={BORDER}
          />

          {/* Inner dark background */}
          <Rect
            x={BORDER}
            y={BORDER}
            width={W - BORDER * 2}
            height={H - BORDER * 2}
            rx={RADIUS - BORDER}
            ry={RADIUS - BORDER}
            fill="#050805"
          />

          {/* Liquid fill clipped to battery interior */}
          <G clipPath="url(#battClip)">
            <AnimatedPath
              animatedProps={wavePath}
              fill="url(#liquidGrad)"
            />
            <AnimatedPath
              animatedProps={overlayPath}
              fill="url(#overlayGrad)"
            />
          </G>

          {/* Grid lines overlay (subtle) */}
          {[25, 50, 75].map((lvl) => (
            <Rect
              key={lvl}
              x={BORDER}
              y={H * (1 - lvl / 100)}
              width={W - BORDER * 2}
              height={1}
              fill={`rgba(255,255,255,0.06)`}
            />
          ))}
        </Svg>
      </View>

      {/* Percentage overlay */}
      <View style={styles.pctContainer} pointerEvents="none">
        <Text style={[styles.pctText, { color: pct > 45 ? '#000' : glowColor }]}>
          {pct}%
        </Text>
        <Text style={[styles.pctLabel, { color: pct > 45 ? 'rgba(0,0,0,0.6)' : COLORS.textSecondary }]}>
          {isActive ? 'CHARGING' : pct === 100 ? 'FULL' : 'STANDBY'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    position: 'relative',
  },
  glow: {
    position: 'absolute',
    width: W + 40,
    height: H + 40,
    top: -20,
    left: -20,
    borderRadius: RADIUS + 20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 0,
  },
  terminal: {
    width: TERM_W,
    height: TERM_H,
    borderRadius: 4,
    marginBottom: -2,
    zIndex: 1,
  },
  svgContainer: {
    borderRadius: RADIUS,
    overflow: 'hidden',
  },
  pctContainer: {
    position: 'absolute',
    bottom: H * 0.38,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pctText: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1,
  },
  pctLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3,
    marginTop: 2,
  },
});
