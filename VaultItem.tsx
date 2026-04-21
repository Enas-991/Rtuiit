import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { FileText, Video, Music, File, X, RotateCcw, CircleCheck, Wifi } from 'lucide-react-native';
import { DownloadItem } from '@/types/download';
import { COLORS, SPACING, RADIUS } from '@/constants/theme';

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatSpeed(bps: number) {
  if (bps < 1024) return `${bps.toFixed(0)} B/s`;
  if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(1)} KB/s`;
  return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
}

function FileIcon({ type, color }: { type: DownloadItem['type']; color: string }) {
  const sz = 20;
  switch (type) {
    case 'pdf':
      return <FileText size={sz} color={color} strokeWidth={1.5} />;
    case 'video':
      return <Video size={sz} color={color} strokeWidth={1.5} />;
    case 'audio':
      return <Music size={sz} color={color} strokeWidth={1.5} />;
    default:
      return <File size={sz} color={color} strokeWidth={1.5} />;
  }
}

interface Props {
  item: DownloadItem;
  onCancel: () => void;
  onRetry: () => void;
}

export default function VaultItem({ item, onCancel, onRetry }: Props) {
  const progressAnim = useSharedValue(item.progress);

  useEffect(() => {
    progressAnim.value = withSpring(item.progress, { damping: 20, stiffness: 80 });
  }, [item.progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value}%` as any,
  }));

  const isDownloading = item.status === 'downloading';
  const isDone = item.status === 'done';
  const isError = item.status === 'error';
  const isCancelled = item.status === 'cancelled';
  const isQueued = item.status === 'queued';

  const accentColor = isDone
    ? COLORS.neonGreen
    : isError
    ? COLORS.error
    : isCancelled
    ? COLORS.textMuted
    : isDownloading
    ? COLORS.neonGreen
    : COLORS.textSecondary;

  const progressBarColor = isDone
    ? COLORS.neonGreen
    : isError
    ? COLORS.error
    : COLORS.neonGreen;

  return (
    <View style={styles.container}>
      {/* Left: icon */}
      <View style={[styles.iconBox, { borderColor: accentColor + '40', backgroundColor: accentColor + '12' }]}>
        <FileIcon type={item.type} color={accentColor} />
      </View>

      {/* Center: info */}
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <StatusBadge status={item.status} />
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>{formatBytes(item.sizeBytes)}</Text>
          {isDownloading && item.speedBps > 0 && (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Text style={[styles.meta, { color: COLORS.neonGreenDim }]}>
                {formatSpeed(item.speedBps)}
              </Text>
            </>
          )}
          {isDone && (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Text style={[styles.meta, { color: COLORS.neonGreen }]}>Saved</Text>
            </>
          )}
          {isError && item.error && (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Text style={[styles.meta, { color: COLORS.error }]} numberOfLines={1}>
                {item.error}
              </Text>
            </>
          )}
        </View>

        {/* Progress bar */}
        {(isDownloading || isDone || (isQueued && item.progress > 0)) && (
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: progressBarColor },
                progressStyle,
              ]}
            />
            {isDownloading && (
              <View style={[styles.progressGlow, { backgroundColor: progressBarColor }]} />
            )}
          </View>
        )}
      </View>

      {/* Right: actions */}
      <View style={styles.actions}>
        {isDone ? (
          <View style={styles.doneBtn}>
            <CircleCheck size={22} color={COLORS.neonGreen} strokeWidth={1.5} />
          </View>
        ) : isDownloading ? (
          <TouchableOpacity style={styles.actionBtn} onPress={onCancel} hitSlop={8}>
            <X size={16} color={COLORS.error} strokeWidth={2} />
          </TouchableOpacity>
        ) : isError || isCancelled ? (
          <TouchableOpacity style={styles.retryBtn} onPress={onRetry} hitSlop={8}>
            <RotateCcw size={15} color={COLORS.neonGreen} strokeWidth={2} />
          </TouchableOpacity>
        ) : (
          <View style={styles.queuedDot}>
            <Wifi size={14} color={COLORS.textMuted} strokeWidth={1.5} />
          </View>
        )}
      </View>
    </View>
  );
}

function StatusBadge({ status }: { status: DownloadItem['status'] }) {
  const configs: Record<DownloadItem['status'], { label: string; bg: string; color: string }> = {
    queued: { label: 'QUEUED', bg: COLORS.textMuted + '20', color: COLORS.textMuted },
    downloading: { label: 'LIVE', bg: COLORS.neonGreen + '20', color: COLORS.neonGreen },
    paused: { label: 'PAUSED', bg: COLORS.warning + '20', color: COLORS.warning },
    done: { label: 'DONE', bg: COLORS.neonGreen + '20', color: COLORS.neonGreen },
    error: { label: 'ERROR', bg: COLORS.error + '20', color: COLORS.error },
    cancelled: { label: 'CANCELLED', bg: COLORS.textMuted + '15', color: COLORS.textMuted },
  };
  const cfg = configs[status];
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      {status === 'downloading' && <View style={[styles.badgeDot, { backgroundColor: cfg.color }]} />}
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(57,255,20,0.06)',
    gap: SPACING.sm,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  info: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  name: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  meta: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  metaDot: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressGlow: {
    position: 'absolute',
    right: 0,
    top: -1,
    width: 8,
    height: 5,
    borderRadius: 3,
    opacity: 0.6,
  },
  actions: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.error + '15',
    borderWidth: 1,
    borderColor: COLORS.error + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.neonGreen + '12',
    borderWidth: 1,
    borderColor: COLORS.neonGreen + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queuedDot: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
