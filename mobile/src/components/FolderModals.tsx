import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  createFolder,
  deleteEmptyFolder,
  renameFolder,
} from '../services/folderService';
import { useTheme } from '../theme/ThemeContext';
import type { ImageFolder } from '../types/media';
import { getFriendlyErrorMessage } from '../utils/format';

export function CreateFolderModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: (folder: ImageFolder) => void;
}) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setName('');
      setError(null);
    }
  }, [visible]);

  const handleSubmit = async () => {
    setIsSaving(true);
    setError(null);
    try {
      const created = await createFolder(name, null);
      onCreated(created);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to create folder.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Create Folder</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Festive Collection"
            placeholderTextColor={colors.textMuted}
            maxLength={80}
            autoFocus
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              },
            ]}
          />
          {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.btnText, { color: colors.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleSubmit()}
              disabled={isSaving || !name.trim()}
              style={[styles.primaryBtn, { backgroundColor: colors.primaryButton }]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.primaryButtonText} />
              ) : (
                <Text style={[styles.btnText, { color: colors.primaryButtonText }]}>Create</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function RenameFolderModal({
  folder,
  onClose,
  onRenamed,
}: {
  folder: ImageFolder | null;
  onClose: () => void;
  onRenamed: (folder: ImageFolder) => void;
}) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (folder) {
      setName(folder.name);
      setError(null);
    }
  }, [folder]);

  const handleSubmit = async () => {
    if (!folder) return;
    setIsSaving(true);
    setError(null);
    try {
      const updated = await renameFolder(folder.id, name);
      onRenamed(updated);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to rename folder.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={Boolean(folder)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Rename Folder</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={80}
            autoFocus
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
            Renaming a folder preserves all images inside it and keeps existing URLs active.
          </Text>
          {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.btnText, { color: colors.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleSubmit()}
              disabled={isSaving || !name.trim()}
              style={[styles.primaryBtn, { backgroundColor: colors.primaryButton }]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.primaryButtonText} />
              ) : (
                <Text style={[styles.btnText, { color: colors.primaryButtonText }]}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function DeleteFolderModal({
  folder,
  onClose,
  onDeleted,
}: {
  folder: ImageFolder | null;
  onClose: () => void;
  onDeleted: (folderId: string) => void;
}) {
  const { colors } = useTheme();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [folder?.id]);

  const hasImages = (folder?.image_count ?? 0) > 0;

  const handleDelete = async () => {
    if (!folder) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteEmptyFolder(folder.id);
      onDeleted(folder.id);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to delete folder.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal visible={Boolean(folder)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Delete Empty Folder</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Folder: <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{folder?.name}</Text>
          </Text>
          {hasImages ? (
            <Text style={[styles.helper, { color: colors.warning }]}>
              This folder contains {folder?.image_count} image(s). Move or delete them before deleting the folder.
            </Text>
          ) : (
            <Text style={[styles.helper, { color: colors.textMuted }]}>
              Only empty folders can be deleted.
            </Text>
          )}
          {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.btnText, { color: colors.textPrimary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleDelete()}
              disabled={isDeleting || hasImages}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.danger, opacity: hasImages ? 0.5 : 1 },
              ]}
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={[styles.btnText, { color: '#FFFFFF' }]}>Delete</Text>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  body: {
    fontSize: 14,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 17,
  },
  actions: {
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
  primaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minWidth: 96,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
