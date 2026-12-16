import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DualUrlButtons } from '../components/DualUrlButtons';
import { CreateFolderModal } from '../components/FolderModals';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';
import { useUploadQueue } from '../hooks/useUploadQueue';
import { useTheme } from '../theme/ThemeContext';
import type { ImageFolder, PickedMobileImage } from '../types/media';
import { formatBytes, formatMimeLabel } from '../utils/format';
import { getMaxImageSizeMbLabel } from '../utils/imageValidation';

export function UploadScreen() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { folders, refreshFolders } = useFolders(true);

  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [createFolderOpen, setCreateFolderOpen] = useState(false);

  useEffect(() => {
    if (folders.length === 0) return;
    setSelectedFolderId((current) => {
      if (current && folders.some((f) => f.id === current)) return current;
      return folders[0].id;
    });
  }, [folders]);

  const {
    items,
    summary,
    isUploadingBatch,
    addPickedImages,
    setItemDisplayName,
    cancelItem,
    removeItem,
    cleanupOrphanedStorage,
    startPendingUploads,
    retryItem,
    retryAllFailed,
    clearCompleted,
  } = useUploadQueue(folders, () => {
    void refreshFolders();
  });

  const handlePickFromGallery = async () => {
    if (!selectedFolderId) {
      showToast('Select a destination folder first.', 'error');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast('Photo library permission is required to select images.', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 1,
    });

    if (result.canceled || !result.assets?.length) return;

    const picked: PickedMobileImage[] = result.assets.map((asset, index) => ({
      uri: asset.uri,
      fileName: asset.fileName || `gallery-${Date.now()}-${index}.jpg`,
      mimeType: asset.mimeType ?? null,
      fileSize: asset.fileSize ?? null,
      width: asset.width ?? null,
      height: asset.height ?? null,
    }));

    await addPickedImages(picked, selectedFolderId);
  };

  const handleCaptureCamera = async () => {
    if (!selectedFolderId) {
      showToast('Select a destination folder first.', 'error');
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showToast('Camera permission is required to capture photos.', 'error');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 1,
    });

    if (result.canceled || !result.assets?.length) return;

    const asset = result.assets[0];
    await addPickedImages(
      [
        {
          uri: asset.uri,
          fileName: asset.fileName || `camera-${Date.now()}.jpg`,
          mimeType: asset.mimeType ?? null,
          fileSize: asset.fileSize ?? null,
          width: asset.width ?? null,
          height: asset.height ?? null,
        },
      ],
      selectedFolderId
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Upload Images</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            JPG, JPEG, PNG, WEBP · Max {getMaxImageSizeMbLabel()} MB per image · Uploads to minemart-images
          </Text>
        </View>

        {/* Destination Folder Picker */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.folderHeader}>
            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
              Destination Folder
            </Text>
            <TouchableOpacity onPress={() => setCreateFolderOpen(true)}>
              <Text style={[styles.newFolderLink, { color: colors.accent }]}>+ New Folder</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.folderChips}
          >
            {folders.map((folder) => {
              const active = selectedFolderId === folder.id;
              return (
                <TouchableOpacity
                  key={folder.id}
                  onPress={() => setSelectedFolderId(folder.id)}
                  style={[
                    styles.folderChip,
                    {
                      backgroundColor: active
                        ? colors.primaryButton
                        : colors.surfaceSecondary,
                      borderColor: active ? colors.primaryButton : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.folderChipText,
                      { color: active ? colors.primaryButtonText : colors.textPrimary },
                    ]}
                  >
                    {folder.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Source Buttons: Gallery & Camera */}
        <View style={styles.sourceRow}>
          <TouchableOpacity
            onPress={() => void handlePickFromGallery()}
            style={[styles.sourceBtn, { backgroundColor: colors.primaryButton }]}
          >
            <Ionicons name="images-outline" size={20} color={colors.primaryButtonText} />
            <Text style={[styles.sourceBtnText, { color: colors.primaryButtonText }]}>
              Select Photos
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => void handleCaptureCamera()}
            style={[
              styles.sourceBtn,
              {
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="camera-outline" size={20} color={colors.textPrimary} />
            <Text style={[styles.sourceBtnText, { color: colors.textPrimary }]}>
              Use Camera
            </Text>
          </TouchableOpacity>
        </View>

        {/* Upload Queue */}
        {items.length > 0 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.queueHeader}>
              <View>
                <Text style={[styles.queueTitle, { color: colors.textPrimary }]}>
                  Queue ({summary.total})
                </Text>
                <Text style={[styles.queueMeta, { color: colors.textSecondary }]}>
                  {summary.queued} ready · {summary.succeeded} uploaded · {summary.failed} failed
                </Text>
              </View>

              <TouchableOpacity
                onPress={startPendingUploads}
                disabled={summary.queued === 0 || isUploadingBatch}
                style={[
                  styles.uploadAllBtn,
                  {
                    backgroundColor: colors.accent,
                    opacity: summary.queued === 0 || isUploadingBatch ? 0.5 : 1,
                  },
                ]}
              >
                {isUploadingBatch ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.uploadAllText}>
                    Upload ({summary.queued})
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Overall Progress Bar */}
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSecondary }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${summary.overallProgress}%`,
                    backgroundColor:
                      summary.succeeded === summary.total && summary.total > 0
                        ? colors.success
                        : colors.accent,
                  },
                ]}
              />
            </View>

            <View style={styles.queueActionsRow}>
              {summary.failed > 0 ? (
                <TouchableOpacity
                  onPress={retryAllFailed}
                  disabled={isUploadingBatch}
                  style={[
                    styles.miniActionBtn,
                    { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
                  ]}
                >
                  <Text style={[styles.miniActionText, { color: colors.warning }]}>
                    Retry Failed ({summary.failed})
                  </Text>
                </TouchableOpacity>
              ) : null}

              {summary.succeeded > 0 || summary.cancelled > 0 ? (
                <TouchableOpacity
                  onPress={clearCompleted}
                  style={[styles.miniActionBtn, { borderColor: colors.border }]}
                >
                  <Text style={[styles.miniActionText, { color: colors.textSecondary }]}>
                    Clear Finished
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Items */}
            <View style={styles.itemList}>
              {items.map((item) => {
                const isOrphaned =
                  item.status === 'error' &&
                  Boolean(item.uploadedStoragePath) &&
                  !item.metadataSaved;

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      {
                        backgroundColor: colors.surfaceSecondary,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.itemTop}>
                      <Image
                        source={{ uri: item.uri }}
                        style={styles.previewThumb}
                        contentFit="cover"
                      />
                      <View style={styles.itemDetails}>
                        {item.status === 'queued' ? (
                          <TextInput
                            value={item.displayName}
                            onChangeText={(text) => setItemDisplayName(item.id, text)}
                            placeholder="Display name"
                            placeholderTextColor={colors.textMuted}
                            style={[
                              styles.nameInput,
                              {
                                color: colors.textPrimary,
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                              },
                            ]}
                          />
                        ) : (
                          <Text
                            style={[styles.itemName, { color: colors.textPrimary }]}
                            numberOfLines={1}
                          >
                            {item.displayName}
                          </Text>
                        )}

                        <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
                          {item.fileSize > 0 ? formatBytes(item.fileSize) : 'Checking...'}
                          {item.mimeType ? ` · ${formatMimeLabel(item.mimeType)}` : ''}
                          {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                        </Text>

                        <Text
                          style={[
                            styles.statusText,
                            {
                              color:
                                item.status === 'success'
                                  ? colors.success
                                  : item.status === 'error'
                                  ? colors.danger
                                  : item.status === 'uploading' || item.status === 'saving_metadata'
                                  ? colors.accent
                                  : colors.textMuted,
                            },
                          ]}
                        >
                          {item.status === 'validating'
                            ? 'Validating...'
                            : item.status === 'queued'
                            ? 'Ready to upload'
                            : item.status === 'uploading'
                            ? `Uploading ${item.progress}%`
                            : item.status === 'saving_metadata'
                            ? 'Saving metadata...'
                            : item.status === 'success'
                            ? 'Uploaded'
                            : item.status === 'cancelled'
                            ? 'Cancelled'
                            : 'Failed'}
                        </Text>
                      </View>

                      {item.status === 'queued' || item.status === 'validating' ? (
                        <TouchableOpacity
                          onPress={() => void cancelItem(item.id)}
                          style={styles.removeBtn}
                        >
                          <Ionicons name="close" size={18} color={colors.textSecondary} />
                        </TouchableOpacity>
                      ) : item.status !== 'uploading' && item.status !== 'saving_metadata' ? (
                        <TouchableOpacity
                          onPress={() => removeItem(item.id)}
                          style={styles.removeBtn}
                        >
                          <Ionicons name="close" size={18} color={colors.textSecondary} />
                        </TouchableOpacity>
                      ) : null}
                    </View>

                    {item.status === 'uploading' ||
                    item.status === 'saving_metadata' ||
                    item.status === 'success' ? (
                      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${
                                item.status === 'success'
                                  ? 100
                                  : item.status === 'saving_metadata'
                                  ? 99
                                  : item.progress
                              }%`,
                              backgroundColor:
                                item.status === 'success' ? colors.success : colors.accent,
                            },
                          ]}
                        />
                      </View>
                    ) : null}

                    {item.status === 'error' && item.error ? (
                      <View
                        style={[
                          styles.errorBox,
                          { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
                        ]}
                      >
                        <Text style={[styles.errorText, { color: colors.danger }]}>
                          {item.error}
                        </Text>
                        <View style={styles.errorActions}>
                          <TouchableOpacity
                            onPress={() => retryItem(item.id)}
                            style={[styles.retryBtn, { borderColor: colors.dangerBorder }]}
                          >
                            <Text style={[styles.retryBtnText, { color: colors.danger }]}>
                              {isOrphaned ? 'Retry Save Metadata' : 'Retry'}
                            </Text>
                          </TouchableOpacity>
                          {isOrphaned ? (
                            <TouchableOpacity
                              onPress={() => void cleanupOrphanedStorage(item.id)}
                              style={[styles.retryBtn, { borderColor: colors.border }]}
                            >
                              <Text style={[styles.retryBtnText, { color: colors.textSecondary }]}>
                                Clean Up File
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </View>
                    ) : null}

                    {item.status === 'success' && item.savedAsset ? (
                      <DualUrlButtons asset={item.savedAsset} compact />
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <CreateFolderModal
        visible={createFolderOpen}
        onClose={() => setCreateFolderOpen(false)}
        onCreated={(created: ImageFolder) => {
          void refreshFolders();
          setSelectedFolderId(created.id);
          showToast(`Folder "${created.name}" created.`);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 4 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: { fontSize: 13, fontWeight: '700' },
  newFolderLink: { fontSize: 13, fontWeight: '600' },
  folderChips: { gap: 8 },
  folderChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
  },
  folderChipText: { fontSize: 13, fontWeight: '600' },
  sourceRow: { flexDirection: 'row', gap: 10 },
  sourceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 12,
  },
  sourceBtnText: { fontSize: 14, fontWeight: '600' },
  queueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  queueTitle: { fontSize: 16, fontWeight: '700' },
  queueMeta: { fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] },
  uploadAllBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minWidth: 108,
    alignItems: 'center',
  },
  uploadAllText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  queueActionsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  miniActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  miniActionText: { fontSize: 12, fontWeight: '600' },
  itemList: { gap: 10 },
  itemCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  previewThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  itemDetails: { flex: 1, gap: 3 },
  nameInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  itemName: { fontSize: 14, fontWeight: '600' },
  itemMeta: { fontSize: 11, fontVariant: ['tabular-nums'] },
  statusText: { fontSize: 12, fontWeight: '600' },
  removeBtn: { padding: 4 },
  errorBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  errorText: { fontSize: 12, lineHeight: 17 },
  errorActions: { flexDirection: 'row', gap: 8 },
  retryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    borderWidth: 1,
  },
  retryBtnText: { fontSize: 12, fontWeight: '600' },
});
