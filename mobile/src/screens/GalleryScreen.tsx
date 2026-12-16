import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ImageGridCard, ImageListCard } from '../components/ImageCard';
import { useFolders } from '../hooks/useFolders';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { queryImageAssets } from '../services/imageAssetService';
import { useTheme } from '../theme/ThemeContext';
import type {
  FormatFilterOption,
  ImageAsset,
  ImageSortOption,
} from '../types/media';
import { getFriendlyErrorMessage } from '../utils/format';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Gallery'>,
  NativeStackScreenProps<RootStackParamList>
>;

const PAGE_SIZE = 24;

export function GalleryScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const { folders, refreshFolders } = useFolders(true);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>(route.params?.folderId ?? '');
  const [formatFilter, setFormatFilter] = useState<FormatFilterOption>('all');
  const [sortOption, setSortOption] = useState<ImageSortOption>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [items, setItems] = useState<ImageAsset[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.folderId !== undefined) {
      setFolderFilter(route.params.folderId ?? '');
    }
  }, [route.params?.folderId]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadPage = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      if (mode === 'initial') setIsLoading(true);
      else if (mode === 'refresh') setIsRefreshing(true);
      else setIsLoadingMore(true);

      setError(null);
      try {
        const res = await queryImageAssets({
          search: debouncedSearch,
          folderId: folderFilter || null,
          format: formatFilter,
          sort: sortOption,
          page: targetPage,
          pageSize: PAGE_SIZE,
        });
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalCount(res.totalCount);
        setItems((prev) => (targetPage === 1 ? res.items : [...prev, ...res.items]));
      } catch (err) {
        setError(getFriendlyErrorMessage(err, 'Failed to load gallery.'));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [debouncedSearch, folderFilter, formatFilter, sortOption]
  );

  useFocusEffect(
    useCallback(() => {
      void refreshFolders();
      void loadPage(1, 'initial');
    }, [loadPage, refreshFolders])
  );

  const handleLoadMore = () => {
    if (isLoading || isLoadingMore || page >= totalPages) return;
    void loadPage(page + 1, 'more');
  };

  const openDetail = (asset: ImageAsset) => {
    navigation.navigate('ImageDetail', { asset });
  };

  const sortCycle: { key: ImageSortOption; label: string }[] = [
    { key: 'newest', label: 'Newest' },
    { key: 'oldest', label: 'Oldest' },
    { key: 'name_asc', label: 'Name A–Z' },
    { key: 'name_desc', label: 'Name Z–A' },
  ];

  const formatOptions: { key: FormatFilterOption; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'image/jpeg', label: 'JPG' },
    { key: 'image/png', label: 'PNG' },
    { key: 'image/webp', label: 'WEBP' },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Top Toolbar */}
      <View
        style={[
          styles.toolbar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Gallery ({totalCount})
          </Text>
          <View
            style={[
              styles.viewToggle,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              onPress={() => setViewMode('grid')}
              style={[
                styles.viewBtn,
                viewMode === 'grid' && { backgroundColor: colors.surface },
              ]}
              accessibilityLabel="Grid view"
            >
              <Ionicons
                name="grid-outline"
                size={16}
                color={viewMode === 'grid' ? colors.textPrimary : colors.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode('list')}
              style={[
                styles.viewBtn,
                viewMode === 'list' && { backgroundColor: colors.surface },
              ]}
              accessibilityLabel="List view"
            >
              <Ionicons
                name="list-outline"
                size={16}
                color={viewMode === 'list' ? colors.textPrimary : colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search */}
        <View
          style={[
            styles.searchWrap,
            { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search by name or filename..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
            returnKeyType="search"
          />
          {searchInput ? (
            <TouchableOpacity onPress={() => setSearchInput('')}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Folder Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <TouchableOpacity
            onPress={() => setFolderFilter('')}
            style={[
              styles.chip,
              {
                backgroundColor: !folderFilter ? colors.primaryButton : colors.surfaceSecondary,
                borderColor: !folderFilter ? colors.primaryButton : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: !folderFilter ? colors.primaryButtonText : colors.textSecondary },
              ]}
            >
              All Folders
            </Text>
          </TouchableOpacity>

          {folders.map((folder) => {
            const active = folderFilter === folder.id;
            return (
              <TouchableOpacity
                key={folder.id}
                onPress={() => setFolderFilter(folder.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primaryButton : colors.surfaceSecondary,
                    borderColor: active ? colors.primaryButton : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.primaryButtonText : colors.textSecondary },
                  ]}
                >
                  {folder.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Format & Sort Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {formatOptions.map((opt) => {
            const active = formatFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => setFormatFilter(opt.key)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: active ? colors.accent : 'transparent',
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.smallChipText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {sortCycle.map((opt) => {
            const active = sortOption === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => setSortOption(opt.key)}
                style={[
                  styles.smallChip,
                  {
                    backgroundColor: active ? colors.surfaceSecondary : 'transparent',
                    borderColor: active ? colors.textPrimary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.smallChipText,
                    { color: active ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {error ? (
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
          ]}
        >
          <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
          <TouchableOpacity onPress={() => void loadPage(1, 'initial')}>
            <Text style={[styles.retryText, { color: colors.danger }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <FlatList
          key={viewMode}
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={viewMode === 'grid' ? 2 : 1}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={viewMode === 'grid' ? styles.gridRow : undefined}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadPage(1, 'refresh')}
              tintColor={colors.accent}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) =>
            viewMode === 'grid' ? (
              <View style={styles.gridItemWrap}>
                <ImageGridCard asset={item} onPress={openDetail} />
              </View>
            ) : (
              <ImageListCard asset={item} onPress={openDetail} />
            )
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="images-outline" size={32} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No images found
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Try adjusting your search or filters, or upload new images.
              </Text>
            </View>
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.accent} />
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  toolbar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  viewToggle: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 9,
    borderWidth: 1,
    gap: 2,
  },
  viewBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  chipRow: {
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  smallChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
  },
  smallChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  divider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },
  errorBanner: {
    margin: 16,
    marginBottom: 0,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  errorText: { flex: 1, fontSize: 12 },
  retryText: { fontSize: 12, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16, paddingBottom: 28 },
  gridRow: { gap: 10 },
  gridItemWrap: { flex: 1, maxWidth: '49%' },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  emptyTitle: { fontSize: 15, fontWeight: '600' },
  emptySubtitle: { fontSize: 13, textAlign: 'center' },
  footerLoader: { paddingVertical: 18, alignItems: 'center' },
});
