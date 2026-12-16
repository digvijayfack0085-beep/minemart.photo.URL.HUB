import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import type { ImageAsset } from '../types/media';
import {
  formatBytes,
  formatDate,
  formatMimeLabel,
  isSafeHttpUrl,
} from '../utils/format';
import { DualUrlButtons } from './DualUrlButtons';

interface MobileImageCardProps {
  asset: ImageAsset;
  onPress: (asset: ImageAsset) => void;
}

export function ImageGridCard({ asset, onPress }: MobileImageCardProps) {
  const { colors } = useTheme();
  const [hasError, setHasError] = useState(false);
  const safeUrl = isSafeHttpUrl(asset.public_url) ? asset.public_url : null;

  return (
    <View
      style={[
        styles.gridCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onPress(asset)}
        style={[styles.thumbnailBox, { backgroundColor: colors.surfaceSecondary }]}
      >
        {safeUrl && !hasError ? (
          <Image
            source={{ uri: safeUrl }}
            style={styles.thumbnailImage}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            onError={() => setHasError(true)}
          />
        ) : (
          <View style={styles.fallbackBox}>
            <Ionicons name="image-outline" size={24} color={colors.textMuted} />
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.cardBody}>
        <TouchableOpacity activeOpacity={0.7} onPress={() => onPress(asset)}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {asset.display_name}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
            {formatMimeLabel(asset.mime_type)} · {formatBytes(asset.file_size)}
          </Text>
          <Text style={[styles.subMeta, { color: colors.textMuted }]} numberOfLines={1}>
            {asset.folder?.name ?? 'Unassigned'} · {formatDate(asset.created_at)}
          </Text>
        </TouchableOpacity>

        <View style={styles.actionsWrap}>
          <DualUrlButtons asset={asset} compact />
        </View>
      </View>
    </View>
  );
}

export function ImageListCard({ asset, onPress }: MobileImageCardProps) {
  const { colors } = useTheme();
  const [hasError, setHasError] = useState(false);
  const safeUrl = isSafeHttpUrl(asset.public_url) ? asset.public_url : null;

  return (
    <View
      style={[
        styles.listCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onPress(asset)}
        style={styles.listTopRow}
      >
        <View style={[styles.listThumb, { backgroundColor: colors.surfaceSecondary }]}>
          {safeUrl && !hasError ? (
            <Image
              source={{ uri: safeUrl }}
              style={styles.thumbnailImage}
              contentFit="cover"
              transition={150}
              cachePolicy="memory-disk"
              onError={() => setHasError(true)}
            />
          ) : (
            <Ionicons name="image-outline" size={20} color={colors.textMuted} />
          )}
        </View>
        <View style={styles.listInfo}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {asset.display_name}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
            {formatMimeLabel(asset.mime_type)} · {formatBytes(asset.file_size)} ·{' '}
            {asset.folder?.name ?? 'Unassigned'}
          </Text>
          <Text style={[styles.subMeta, { color: colors.textMuted }]} numberOfLines={1}>
            {formatDate(asset.created_at)}
            {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </TouchableOpacity>

      <DualUrlButtons asset={asset} compact />
    </View>
  );
}

const styles = StyleSheet.create({
  gridCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumbnailBox: {
    width: '100%',
    aspectRatio: 4 / 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  fallbackBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: {
    padding: 10,
    gap: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
  },
  meta: {
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  subMeta: {
    fontSize: 11,
    marginTop: 1,
  },
  actionsWrap: {
    marginTop: 2,
  },
  listCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  listTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listInfo: {
    flex: 1,
    minWidth: 0,
  },
});
