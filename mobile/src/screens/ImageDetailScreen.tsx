import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DualUrlButtons } from '../components/DualUrlButtons';
import {
  DeleteImageModal,
  MoveImageModal,
  RenameImageModal,
} from '../components/ImageActionModals';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';
import type { RootStackParamList } from '../navigation/types';
import { getShortUrlForAsset } from '../services/shortUrlService';
import { useTheme } from '../theme/ThemeContext';
import type { ImageAsset } from '../types/media';
import {
  formatBytes,
  formatDateTime,
  formatMimeLabel,
  isSafeHttpUrl,
} from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'ImageDetail'>;

export function ImageDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { folders, refreshFolders } = useFolders(true);

  const [asset, setAsset] = useState<ImageAsset>(route.params.asset);
  const [imgError, setImgError] = useState(false);

  const [renameOpen, setRenameOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const safeUrl = isSafeHttpUrl(asset.public_url) ? asset.public_url : null;
  const shortInfo = getShortUrlForAsset(asset);

  const handleOpenExternal = async () => {
    if (!safeUrl) return;
    try {
      await Linking.openURL(safeUrl);
    } catch {
      showToast('Could not open image URL externally.', 'error');
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Large Image Preview */}
      <View style={[styles.previewStage, { backgroundColor: '#020617', borderColor: colors.border }]}>
        {safeUrl && !imgError ? (
          <Image
            source={{ uri: safeUrl }}
            style={styles.previewImage}
            contentFit="contain"
            transition={150}
            cachePolicy="memory-disk"
            onError={() => setImgError(true)}
          />
        ) : (
          <View style={styles.fallbackStage}>
            <Ionicons name="image-outline" size={36} color="#94A3B8" />
            <Text style={styles.fallbackText}>Preview unavailable</Text>
          </View>
        )}
      </View>

      {/* Primary URL Copy Actions */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.assetTitle, { color: colors.textPrimary }]}>
          {asset.display_name}
        </Text>
        <Text style={[styles.originalName, { color: colors.textSecondary }]}>
          {asset.original_name}
        </Text>

        <DualUrlButtons asset={asset} />

        {/* Original URL Display */}
        <View style={styles.urlBlock}>
          <Text style={[styles.urlLabel, { color: colors.textSecondary }]}>
            Original Supabase Public URL
          </Text>
          <Text
            selectable
            style={[
              styles.urlBox,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              },
            ]}
          >
            {asset.public_url}
          </Text>
        </View>

        {/* Short URL Display */}
        <View style={styles.urlBlock}>
          <Text style={[styles.urlLabel, { color: colors.textSecondary }]}>
            Custom Domain Short URL
          </Text>
          <Text
            selectable
            style={[
              styles.urlBox,
              {
                color: shortInfo.isConfigured ? colors.textPrimary : colors.textMuted,
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              },
            ]}
          >
            {shortInfo.isConfigured && shortInfo.url
              ? shortInfo.url
              : shortInfo.reasonIfUnavailable}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => void handleOpenExternal()}
          style={[
            styles.externalBtn,
            { borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
          ]}
        >
          <Ionicons name="open-outline" size={16} color={colors.textPrimary} />
          <Text style={[styles.externalBtnText, { color: colors.textPrimary }]}>
            Open Image Externally
          </Text>
        </TouchableOpacity>
      </View>

      {/* Metadata Details */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Asset Metadata</Text>

        <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.metaKey, { color: colors.textSecondary }]}>Folder</Text>
          <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
            {asset.folder?.name ?? 'Unassigned'}
          </Text>
        </View>
        <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.metaKey, { color: colors.textSecondary }]}>Format</Text>
          <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
            {formatMimeLabel(asset.mime_type)}
          </Text>
        </View>
        <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.metaKey, { color: colors.textSecondary }]}>Dimensions</Text>
          <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
            {asset.width && asset.height ? `${asset.width} × ${asset.height} px` : 'Unknown'}
          </Text>
        </View>
        <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.metaKey, { color: colors.textSecondary }]}>File Size</Text>
          <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
            {formatBytes(asset.file_size)}
          </Text>
        </View>
        <View style={[styles.metaRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.metaKey, { color: colors.textSecondary }]}>Uploaded</Text>
          <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
            {formatDateTime(asset.created_at)}
          </Text>
        </View>
        <View style={styles.pathRow}>
          <Text style={[styles.metaKey, { color: colors.textSecondary }]}>Storage Path</Text>
          <Text selectable style={[styles.pathText, { color: colors.textPrimary }]}>
            {asset.storage_path}
          </Text>
        </View>
      </View>

      {/* Management Actions */}
      <View style={styles.manageRow}>
        <TouchableOpacity
          onPress={() => setRenameOpen(true)}
          style={[
            styles.manageBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="pencil-outline" size={16} color={colors.textPrimary} />
          <Text style={[styles.manageText, { color: colors.textPrimary }]}>Rename</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMoveOpen(true)}
          style={[
            styles.manageBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="folder-outline" size={16} color={colors.textPrimary} />
          <Text style={[styles.manageText, { color: colors.textPrimary }]}>Move</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setDeleteOpen(true)}
          style={[
            styles.manageBtn,
            { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
          ]}
        >
          <Ionicons name="trash-outline" size={16} color={colors.danger} />
          <Text style={[styles.manageText, { color: colors.danger }]}>Delete</Text>
        </TouchableOpacity>
      </View>

      <RenameImageModal
        asset={renameOpen ? asset : null}
        onClose={() => setRenameOpen(false)}
        onSuccess={(updated) => {
          setAsset(updated);
          showToast('Image renamed. URLs preserved.');
        }}
      />

      <MoveImageModal
        asset={moveOpen ? asset : null}
        folders={folders}
        onClose={() => setMoveOpen(false)}
        onSuccess={(updated) => {
          setAsset(updated);
          void refreshFolders();
          showToast('Image moved.');
        }}
      />

      <DeleteImageModal
        asset={deleteOpen ? asset : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => {
          showToast('Image deleted permanently.');
          navigation.goBack();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  previewStage: {
    width: '100%',
    height: 300,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  fallbackStage: {
    alignItems: 'center',
    gap: 8,
  },
  fallbackText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  assetTitle: { fontSize: 18, fontWeight: '700' },
  originalName: { fontSize: 12, marginTop: -6 },
  urlBlock: { gap: 6 },
  urlLabel: { fontSize: 12, fontWeight: '600' },
  urlBox: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  externalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
  },
  externalBtnText: { fontSize: 13, fontWeight: '600' },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metaKey: { fontSize: 13 },
  metaVal: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pathRow: { gap: 4, paddingTop: 6 },
  pathText: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  manageRow: {
    flexDirection: 'row',
    gap: 10,
  },
  manageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
  },
  manageText: { fontSize: 13, fontWeight: '600' },
});
