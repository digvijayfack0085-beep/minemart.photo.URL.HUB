import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  deleteImageAssetSafely,
  moveImageToFolder,
  renameImageDisplayName,
} from '../services/imageAssetService';
import { useTheme } from '../theme/ThemeContext';
import type { ImageAsset, ImageFolder } from '../types/media';
import { getFriendlyErrorMessage } from '../utils/format';

interface RenameModalProps {
  asset: ImageAsset | null;
  onClose: () => void;
  onSuccess: (updated: ImageAsset) => void;
}

export function RenameImageModal({ asset, onClose, onSuccess }: RenameModalProps) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (asset) {
      setName(asset.display_name);
      setError(null);
    }
  }, [asset]);

  const handleSave = async () => {
    if (!asset) return;
    setIsSaving(true);
    setError(null);
    try {
      const updated = await renameImageDisplayName(asset.id, name);
      onSuccess(updated);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to rename image.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={Boolean(asset)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.dialog,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.dialogHeader}>
            <Text style={[styles.dialogTitle, { color: colors.textPrimary }]}>Rename Image</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Display Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={160}
            autoFocus
            placeholder="Image display name"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              },
            ]}
          />
          <Text style={[styles.helper, { color: colors.textMuted }]}>
            Renaming updates the display name only. Original URL and Short URL remain unchanged.
          </Text>

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.dialogActions}>
            <TouchableOpacity
              onPress={onClose}
              disabled={isSaving}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleSave()}
              disabled={isSaving || !name.trim()}
              style={[styles.primaryBtn, { backgroundColor: colors.primaryButton }]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.primaryButtonText} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: colors.primaryButtonText }]}>
                  Save Name
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface MoveModalProps {
  asset: ImageAsset | null;
  folders: ImageFolder[];
  onClose: () => void;
  onSuccess: (updated: ImageAsset) => void;
}

export function MoveImageModal({ asset, folders, onClose, onSuccess }: MoveModalProps) {
  const { colors } = useTheme();
  const [targetFolderId, setTargetFolderId] = useState('');
  const [relocateStorage, setRelocateStorage] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (asset) {
      setTargetFolderId(asset.folder_id);
      setRelocateStorage(false);
      setError(null);
    }
  }, [asset]);

  const targetFolder = folders.find((f) => f.id === targetFolderId);

  const handleMove = async () => {
    if (!asset || !targetFolder || targetFolder.id === asset.folder_id) return;
    setIsMoving(true);
    setError(null);
    try {
      const updated = await moveImageToFolder(asset, targetFolder, relocateStorage);
      onSuccess(updated);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to move image.'));
    } finally {
      setIsMoving(false);
    }
  };

  return (
    <Modal visible={Boolean(asset)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.dialog,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.dialogHeader}>
            <Text style={[styles.dialogTitle, { color: colors.textPrimary }]}>Move to Folder</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.folderList} showsVerticalScrollIndicator={false}>
            {folders.map((folder) => {
              const selected = folder.id === targetFolderId;
              return (
                <TouchableOpacity
                  key={folder.id}
                  onPress={() => setTargetFolderId(folder.id)}
                  style={[
                    styles.folderOption,
                    {
                      backgroundColor: selected ? colors.surfaceSecondary : 'transparent',
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={selected ? 'folder-open' : 'folder-outline'}
                    size={18}
                    color={selected ? colors.accent : colors.textSecondary}
                  />
                  <Text style={[styles.folderOptionText, { color: colors.textPrimary }]}>
                    {folder.name}
                  </Text>
                  {selected ? <Ionicons name="checkmark" size={18} color={colors.accent} /> : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.switchRow}>
            <Switch
              value={relocateStorage}
              onValueChange={setRelocateStorage}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
            <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>
              Relocate file path in Supabase Storage
            </Text>
          </View>

          {relocateStorage ? (
            <View
              style={[
                styles.warningBox,
                { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
              ]}
            >
              <Ionicons name="warning-outline" size={16} color={colors.warning} />
              <Text style={[styles.warningText, { color: colors.warning }]}>
                Relocating the storage file changes the Original Supabase URL. Existing links using the old Original URL will break.
              </Text>
            </View>
          ) : (
            <Text style={[styles.helper, { color: colors.textMuted }]}>
              Default virtual move keeps your Original URL and Short URL working everywhere.
            </Text>
          )}

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.dialogActions}>
            <TouchableOpacity
              onPress={onClose}
              disabled={isMoving}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleMove()}
              disabled={isMoving || !targetFolder || targetFolder.id === asset?.folder_id}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: colors.primaryButton,
                  opacity: !targetFolder || targetFolder.id === asset?.folder_id ? 0.5 : 1,
                },
              ]}
            >
              {isMoving ? (
                <ActivityIndicator size="small" color={colors.primaryButtonText} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: colors.primaryButtonText }]}>
                  Move Image
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface DeleteModalProps {
  asset: ImageAsset | null;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteImageModal({ asset, onClose, onDeleted }: DeleteModalProps) {
  const { colors } = useTheme();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [asset?.id]);

  const handleDelete = async () => {
    if (!asset) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteImageAssetSafely(asset);
      onDeleted(asset.id);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to delete image.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal visible={Boolean(asset)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.dialog,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.dialogHeader}>
            <Text style={[styles.dialogTitle, { color: colors.textPrimary }]}>
              Delete Image Permanently
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            Delete <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{asset?.display_name}</Text>?
          </Text>

          <View
            style={[
              styles.errorBox,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
          >
            <Text style={[styles.errorText, { color: colors.danger }]}>
              This removes the image from Supabase Storage and deletes its database record. Both its Original URL and Short URL will stop working immediately.
            </Text>
          </View>

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.dialogActions}>
            <TouchableOpacity
              onPress={onClose}
              disabled={isDeleting}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleDelete()}
              disabled={isDeleting}
              style={[styles.primaryBtn, { backgroundColor: colors.danger }]}
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>
                  {error ? 'Retry Delete' : 'Delete Permanently'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  dialog: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    maxHeight: '85%',
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 20,
  },
  folderList: {
    maxHeight: 220,
  },
  folderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  folderOptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  switchLabel: {
    flex: 1,
    fontSize: 12,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  errorBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 17,
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  primaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minWidth: 110,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
