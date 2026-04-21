import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform, Animated as RNAnimated } from 'react-native';
import { WifiOff, Wifi, Signal } from 'lucide-react-native';
import { COLORS, SPACING, RADIUS } from '@/constants/theme';
import { NetworkState } from '@/hooks/useNetworkStatus';

interface Props {
  network: NetworkState;
  errorMessage?: string;
}

export default function NetworkBanner({ network, errorMessage }: Props) {
  const slideAnim = useRef(new RNAnimated.Value(-60)).current;
  const shouldShow = !network.isConnected || !!errorMessage;

  useEffect(() => {
    RNAnimated.spring(slideAnim, {
      toValue: shouldShow ? 0 : -60,
      useNativeDriver: true,
      damping: 15,
      stiffness: 120,
    }).start();
  }, [shouldShow]);

  const label = errorMessage
    ? errorMessage
    : !network.isConnected
    ? 'No internet connection — downloads paused'
    : '';

  const isWarning = !!errorMessage;

  return (
    <RNAnimated.View
      style={[
        styles.banner,
        isWarning ? styles.bannerError : styles.bannerOffline,
        { transform: [{ translateY: slideAnim }] },
        // @ts-ignore web only
        Platform.OS === 'web' ? { position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999 } : {},
      ]}
    >
      <View style={styles.row}>
        {isWarning ? (
          <WifiOff size={14} color="#fff" strokeWidth={2} />
        ) : (
          <WifiOff size={14} color="#fff" strokeWidth={2} />
        )}
        <Text style={styles.text}>{label}</Text>
      </View>
    </RNAnimated.View>
  );
}

export function ConnectionIndicator({ network }: { network: NetworkState }) {
  const color = !network.isConnected
    ? COLORS.error
    : network.isWifi
    ? COLORS.neonGreen
    : COLORS.warning;

  const label = !network.isConnected
    ? 'OFFLINE'
    : network.connectionType === 'wifi'
    ? 'WiFi'
    : network.connectionType === 'cellular'
    ? 'LTE'
    : 'ONLINE';

  const Icon = !network.isConnected ? WifiOff : network.isWifi ? Wifi : Signal;

  return (
    <View style={[styles.indicator, { borderColor: color + '30', backgroundColor: color + '10' }]}>
      <Icon size={11} color={color} strokeWidth={2} />
      <Text style={[styles.indicatorText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingTop: Platform.OS === 'ios' ? 48 : 12,
    paddingBottom: 12,
    paddingHorizontal: SPACING.md,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
  },
  bannerError: {
    backgroundColor: COLORS.error,
  },
  bannerOffline: {
    backgroundColor: '#1A1A1A',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.error + '40',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  indicatorText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
