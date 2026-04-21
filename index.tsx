import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  Animated as RNAnimated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatteryCharging, Zap, Database, Download, Activity } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, RADIUS } from '@/constants/theme';
import LiquidBattery from '@/components/LiquidBattery';
import GlassCard from '@/components/GlassCard';
import NetworkBanner from '@/components/NetworkBanner';
import { ConnectionIndicator } from '@/components/NetworkBanner';
import { useDownloads } from '@/context/DownloadContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

function formatSpeed(bps: number) {
  if (bps < 1024) return `${bps.toFixed(0)} B/s`;
  if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(1)} KB/s`;
  return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const network = useNetworkStatus();
  const { items, meanProgress, activeCount, doneCount, startAll } = useDownloads();

  const pulseAnim = useRef(new RNAnimated.Value(1)).current;
  const glowAnim = useRef(new RNAnimated.Value(0)).current;

  const totalSpeed = items
    .filter((i) => i.status === 'downloading')
    .reduce((sum, i) => sum + i.speedBps, 0);

  const totalDownloaded = items.reduce((sum, i) => sum + i.downloadedBytes, 0);
  const isActive = activeCount > 0;
  const allDone = doneCount === items.length;
  const hasError = items.some((i) => i.status === 'error');
  const errorMsg = hasError ? 'Some downloads failed — visit Vault to retry' : undefined;

  useEffect(() => {
    if (isActive) {
      const pulse = RNAnimated.loop(
        RNAnimated.sequence([
          RNAnimated.timing(pulseAnim, { toValue: 1.04, duration: 800, useNativeDriver: true }),
          RNAnimated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      );
      const glow = RNAnimated.loop(
        RNAnimated.sequence([
          RNAnimated.timing(glowAnim, { toValue: 1, duration: 1200, useNativeDriver: false }),
          RNAnimated.timing(glowAnim, { toValue: 0, duration: 1200, useNativeDriver: false }),
        ])
      );
      pulse.start();
      glow.start();
      return () => {
        pulse.stop();
        glow.stop();
        pulseAnim.setValue(1);
        glowAnim.setValue(0);
      };
    }
  }, [isActive]);

  const btnBgColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(57,255,20,0.12)', 'rgba(57,255,20,0.22)'],
  });

  const btnBorderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(57,255,20,0.4)', 'rgba(57,255,20,0.8)'],
  });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <NetworkBanner network={network} errorMessage={!network.isConnected ? undefined : errorMsg} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.logoMark}>
              <BatteryCharging size={18} color={COLORS.neonGreen} strokeWidth={1.5} />
            </View>
            <View>
              <Text style={styles.logoText}>WiFi Bank</Text>
              <Text style={styles.logoSub}>FILE VAULT SYSTEM</Text>
            </View>
          </View>
          <ConnectionIndicator network={network} />
        </View>

        {/* Battery Section */}
        <View style={styles.batterySection}>
          <RNAnimated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <LiquidBattery progress={meanProgress} isActive={isActive} />
          </RNAnimated.View>
        </View>

        {/* Status row */}
        <View style={styles.statsRow}>
          <StatCard
            icon={<Download size={14} color={COLORS.neonGreen} strokeWidth={2} />}
            label="ACTIVE"
            value={String(activeCount)}
            highlight={activeCount > 0}
          />
          <StatCard
            icon={<Activity size={14} color={COLORS.neonGreen} strokeWidth={2} />}
            label="SPEED"
            value={isActive ? formatSpeed(totalSpeed) : '—'}
            highlight={isActive}
          />
          <StatCard
            icon={<Database size={14} color={COLORS.neonGreen} strokeWidth={2} />}
            label="RECEIVED"
            value={totalDownloaded > 0 ? formatBytes(totalDownloaded) : '—'}
            highlight={totalDownloaded > 0}
          />
          <StatCard
            icon={<Zap size={14} color={COLORS.neonGreen} strokeWidth={2} />}
            label="DONE"
            value={`${doneCount}/${items.length}`}
            highlight={doneCount > 0}
          />
        </View>

        {/* Start Charging Button */}
        <View style={styles.btnWrapper}>
          <RNAnimated.View
            style={[
              styles.btnContainer,
              { backgroundColor: btnBgColor, borderColor: btnBorderColor },
            ]}
          >
            <TouchableOpacity
              style={styles.btn}
              onPress={startAll}
              disabled={!network.isConnected}
              activeOpacity={0.75}
            >
              <BatteryCharging
                size={20}
                color={!network.isConnected ? COLORS.textMuted : COLORS.neonGreen}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.btnText,
                  { color: !network.isConnected ? COLORS.textMuted : COLORS.neonGreen },
                ]}
              >
                {isActive ? 'CHARGING...' : allDone ? 'RECHARGED' : 'START CHARGING'}
              </Text>
            </TouchableOpacity>
          </RNAnimated.View>

          {!network.isConnected && (
            <Text style={styles.btnHint}>Connect to WiFi to begin</Text>
          )}
        </View>

        {/* Vault preview */}
        <GlassCard style={styles.vaultCard} glow>
          <View style={styles.vaultCardHeader}>
            <Text style={styles.vaultCardTitle}>VAULT QUEUE</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/vault')} hitSlop={8}>
              <Text style={styles.vaultCardLink}>VIEW ALL →</Text>
            </TouchableOpacity>
          </View>
          {items.slice(0, 3).map((item) => (
            <View key={item.id} style={styles.miniItem}>
              <View
                style={[
                  styles.miniDot,
                  {
                    backgroundColor:
                      item.status === 'done'
                        ? COLORS.neonGreen
                        : item.status === 'downloading'
                        ? COLORS.neonGreen
                        : item.status === 'error'
                        ? COLORS.error
                        : COLORS.textMuted,
                    opacity: item.status === 'downloading' ? 1 : 0.6,
                  },
                ]}
              />
              <Text style={styles.miniName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text
                style={[
                  styles.miniStatus,
                  {
                    color:
                      item.status === 'done'
                        ? COLORS.neonGreen
                        : item.status === 'error'
                        ? COLORS.error
                        : COLORS.textSecondary,
                  },
                ]}
              >
                {item.status === 'downloading'
                  ? `${Math.round(item.progress)}%`
                  : item.status.toUpperCase()}
              </Text>
            </View>
          ))}
        </GlassCard>

        <View style={{ height: SPACING.xl }} />
      </ScrollView>
    </View>
  );
}

function StatCard({
  icon,
  label,
  value,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight: boolean;
}) {
  return (
    <View
      style={[
        styles.statCard,
        highlight && { borderColor: COLORS.border, backgroundColor: COLORS.neonGreenFill },
      ]}
    >
      {icon}
      <Text style={[styles.statValue, highlight && { color: COLORS.neonGreen }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.neonGreenFill,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  logoSub: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.5,
  },
  batterySection: {
    alignItems: 'center',
    marginVertical: SPACING.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceWhite,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 8,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  btnWrapper: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  btnContainer: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    overflow: 'hidden',
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  btnHint: {
    color: COLORS.textMuted,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  vaultCard: {
    marginBottom: SPACING.md,
  },
  vaultCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  vaultCardTitle: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  vaultCardLink: {
    color: COLORS.neonGreenDim,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  miniItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(57,255,20,0.06)',
  },
  miniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  miniName: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 12,
    minWidth: 0,
  },
  miniStatus: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    flexShrink: 0,
  },
});
