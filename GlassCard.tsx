import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, Platform } from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  glow?: boolean;
  glowColor?: string;
  noPadding?: boolean;
}

export default function GlassCard({ children, style, glow, glowColor = COLORS.neonGreen, noPadding }: Props) {
  return (
    <View
      style={[
        styles.card,
        glow && {
          shadowColor: glowColor,
          shadowOpacity: 0.25,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 0 },
        },
        style,
      ]}
    >
      {noPadding ? children : <View style={styles.inner}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        } as any)
      : {}),
  },
  inner: {
    padding: SPACING.md,
  },
});
