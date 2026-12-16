import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CreateFolderModal,
  DeleteFolderModal,
  RenameFolderModal,
} from '../components/FolderModals';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';
import type { MainTabParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeContext';
import type { ImageFolder } from '../types/media';

type Props = BottomTabScreenProps<MainTabParamList, 'Folders'>;

export function FoldersScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { folders, isLoading, error, refreshFolders } = useFolders(true);

  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<ImageFolder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ImageFolder | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshFolders();
    }, [refreshFolders])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter(
      (f) => f.name.toLowerCase().includes(q) || f.slug.toLowerCase().includes(q)
    );
  }, [folders, search]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.headerTop}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Folders</Text>
          <TouchableOpacity
            onPress={() => setCreateOpen(true)}
            style={[styles.addBtn, { backgroundColor: colors.primaryButton }]}
          >
            <Ionicons name="add" size={18} color={colors.primaryButtonText} />
            <Text style={[styles.addBtnText, { color: colors.primaryButtonText }]}>
              New Folder
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.searchWrap,
            { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search folders..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
        </View>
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

      {isLoading && folders.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => void refreshFolders()}
              tintColor={colors.accent}
            />
          }
          renderItem={({ item }) => {
            const count = item.image_count ?? 0;
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigation.navigate('Gallery', { folderId: item.id })}
                style={[
                  styles.folderCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: colors.surfaceSecondary }]}>
                  <Ionicons name="folder-outline" size={20} color={colors.textPrimary} />
                </View>

                <View style={styles.folderInfo}>
                  <Text style={[styles.folderName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.folderMeta, { color: colors.textSecondary }]}>
                    {count} {count === 1 ? 'image' : 'images'} · /{item.slug}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setRenameTarget(item)}
                  style={styles.actionIcon}
                  accessibilityLabel={`Rename ${item.name}`}
                >
                  <Ionicons name="pencil-outline" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setDeleteTarget(item)}
                  style={styles.actionIcon}
                  accessibilityLabel={`Delete ${item.name}`}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <CreateFolderModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          showToast(`Folder "${created.name}" created.`);
          void refreshFolders();
        }}
      />

      <RenameFolderModal
        folder={renameTarget}
        onClose={() => setRenameTarget(null)}
        onRenamed={(updated) => {
          showToast(`Folder renamed to "${updated.name}".`);
          void refreshFolders();
        }}
      />

      <DeleteFolderModal
        folder={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={() => {
          showToast('Empty folder deleted.');
          void refreshFolders();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
    borderBottomWidth: 1,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 20, fontWeight: '700' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  addBtnText: { fontSize: 13, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  errorBox: {
    margin: 16,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: { fontSize: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16, paddingBottom: 28 },
  folderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  folderInfo: { flex: 1, minWidth: 0 },
  folderName: { fontSize: 15, fontWeight: '600' },
  folderMeta: { fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] },
  actionIcon: { padding: 6 },
});
