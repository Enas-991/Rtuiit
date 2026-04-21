import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FolderLock, Download, CircleCheck, CircleAlert as AlertCircle, List, RefreshCcw } from 'lucide-react-native';
import { COLORS, SPACING, RADIUS } from '@/constants/theme';
import VaultItem from '@/components/VaultItem';
import GlassCard from '@/components/GlassCard';
import NetworkBanner from '@/components/NetworkBanner';
import { useDownloads } from '@/context/DownloadContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { DownloadStatus } from '@/types/download';

type Filter = 'all' | 'downloading' | 'done' | 'error';

const FILTERS: { key: Filter; label: string; icon: React.ReactNode }[] = [
  { key: 'all', label: 'ALL', icon: <List size={11} color="currentColor" strokeWidth={2} /> },
  { key: 'downloading', label: 'LIVE', icon: <Download size={11} color="currentColor" strokeWidth={2} /> },
  { key: 'done', label: 'DONE', icon: <CircleCheck size={11} color="currentColor" strokeWidth={2} /> },
  { key: 'error', label: 'FAILED', icon: <AlertCircle size={11} color="currentColor" strokeWidth={2} /> },
];

function filterItems(items: ReturnType<typeof useDownloads>['items'], f: Filter) {
  if (f === 'all') return items;
  if (f === 'downloading') return items.filter((i) => i.status === 'downloading' || i.status === 'queued');
  if (f === 'done') return items.filter((i) => i.status === 'done');
  if (f === 'error') return items.filter((i) => i.status === 'error' || i.status === 'cancelled');
  return items;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function VaultScreen() {
  const insets = useSafeAreaInsets();
  const network = useNetworkStatus();
  const { items, startDownload, cancelDownload, retryDownload, startAll, activeCount, doneCount, meanProgress } = useDownloads();
  const [filter, setFilter] = useState<Filter>('all');

  const visible = filterItems(items, filter);
  const totalDownloaded = items.reduce((s, i) => s + i.downloadedBytes, 0);

  const filterCount = (f: Filter) => filterItems(items, f).length;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <NetworkBanner network={network} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <FolderLock size={18} color={COLORS.neonGreen} strokeWidth={1.5} />
          </View>
          <View>
            <Text style={styles.title}>File Vault</Text>
            <Text style={styles.subtitle}>
              {doneCount}/{items.length} FILES SECURED
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.retryAllBtn}
          onPress={startAll}
          disabled={!network.isConnected}
        >
          <RefreshCcw size={14} color={network.isConnected ? COLORS.neonGreen : COLORS.textMuted} strokeWidth={2} />
          <Text style={[styles.retryAllText, { color: network.isConnected ? COLORS.neonGreen : COLORS.textMuted }]}>
            START ALL
          </Text>
        </TouchableOpacity>
      </View>

      {/* Progress summary */}
      <View style={styles.progressSummary}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${meanProgress}%` }]} />
        </View>
        <Text style={styles.progressLabel}>
          {Math.round(meanProgress)}% mean progress · {formatBytes(totalDownloaded)} received
        </Text>
      </View>

      {/* Filter tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => {
          const active = filter === f.key;
          const count = filterCount(f.key);
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterTab, active && styles.filterTabActive]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[styles.filterIcon, { color: active ? COLORS.neonGreen : COLORS.textMuted }]}>
                {/* icon is rendered as text placeholder */}
              </Text>
              <Text style={[styles.filterLabel, active && { color: COLORS.neonGreen }]}>
                {f.label}
              </Text>
              <View style={[styles.filterBadge, active && { backgroundColor: COLORS.neonGreen + '20' }]}>
                <Text style={[styles.filterCount, active && { color: COLORS.neonGreen }]}>
                  {count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* File list */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.listCard} noPadding>
          {visible.length === 0 ? (
            <View style={styles.empty}>
              <CircleCheck size={32} color={COLORS.textMuted} strokeWidth={1} />
              <Text style={styles.emptyText}>No files in this category</Text>
            </View>
          ) : (
            visible.map((item) => (
              <VaultItem
                key={item.id}
                item={item}
                onCancel={() => cancelDownload(item.id)}
                onRetry={() => retryDownload(item.id)}
              />
            ))
          )}
        </GlassCard>

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendText}>
            Files are downloaded to your device's browser downloads folder.
          </Text>
        </View>

        <View style={{ height: SPACING.xl + insets.bottom }} />
      </ScrollView>

      {/* Bottom stats bar */}
      {activeCount > 0 && (
        <View style={[styles.statsBar, { paddingBottom: insets.bottom || SPACING.sm }]}>
          <View style={styles.statsBarPulse} />
          <Text style={styles.statsBarText}>
            {activeCount} ACTIVE DOWNLOAD{activeCount > 1 ? 'S' : ''}
          </Text>
          <View style={styles.statsBarDivider} />
          <Text style={styles.statsBarSub}>
            MEAN {Math.round(meanProgress)}%
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.neonGreenFill,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.5,
  },
  retryAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  retryAllText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  progressSummary: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
    gap: 5,
  },
  progressTrack: {
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.neonGreen,
    borderRadius: 2,
  },
  progressLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  filterScroll: {
    maxHeight: 48,
    flexGrow: 0,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    alignItems: 'center',
    paddingBottom: SPACING.sm,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  filterTabActive: {
    borderColor: COLORS.border,
    backgroundColor: COLORS.neonGreenFill,
  },
  filterIcon: {
    fontSize: 10,
  },
  filterLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  filterBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  filterCount: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  list: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  listCard: {
    overflow: 'hidden',
    padding: 0,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.sm,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  legend: {
    paddingTop: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
  },
  legendText: {
    color: COLORS.textMuted,
    fontSize: 10,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.neonGreenFill,
  },
  statsBarPulse: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.neonGreen,
  },
  statsBarText: {
    color: COLORS.neonGreen,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    flex: 1,
  },
  statsBarDivider: {
    width: 1,
    height: 12,
    backgroundColor: COLORS.border,
  },
  statsBarSub: {
    color: COLORS.neonGreenDim,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
