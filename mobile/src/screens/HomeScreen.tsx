import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ImageListCard } from '../components/ImageCard';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { getDashboardStats } from '../services/imageAssetService';
import { useTheme } from '../theme/ThemeContext';
import type { DashboardStats, ImageAsset } from '../types/media';
import { formatBytes, getFriendlyErrorMessage } from '../utils/format';

type NavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function HomeScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NavProp>();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async (refreshing = false) => {
    if (refreshing) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadStats(false);
    }, [loadStats])
  );

  const openDetail = (asset: ImageAsset) => {
    navigation.navigate('ImageDetail', { asset });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadStats(true)}
            tintColor={colors.accent}
          />
        }
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.brandKicker, { color: colors.textSecondary }]}>
              MineMart Fashion Brand
            </Text>
            <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
              MineMart Image Hub
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Upload')}
            style={[styles.headerCta, { backgroundColor: colors.accent }]}
          >
            <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
            <Text style={styles.headerCtaText}>Upload</Text>
          </TouchableOpacity>
        </View>

        {error ? (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
          >
            <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            <TouchableOpacity onPress={() => void loadStats(false)}>
              <Text style={[styles.retryLink, { color: colors.danger }]}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Statistics Cards */}
        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Images</Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {isLoading ? '—' : (stats?.totalImages ?? 0).toLocaleString()}
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Storage Used</Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {isLoading ? '—' : formatBytes(stats?.totalStorageBytes ?? 0)}
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Folders</Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {isLoading ? '—' : (stats?.totalFolders ?? 0).toLocaleString()}
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Recent (7 Days)</Text>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {isLoading ? '—' : (stats?.recentUploadsCount ?? 0).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Upload')}
            style={[styles.quickBtn, { backgroundColor: colors.primaryButton }]}
          >
            <Ionicons name="camera-outline" size={18} color={colors.primaryButtonText} />
            <Text style={[styles.quickBtnText, { color: colors.primaryButtonText }]}>
              Upload Image
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Gallery', {})}
            style={[
              styles.quickBtn,
              {
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="images-outline" size={18} color={colors.textPrimary} />
            <Text style={[styles.quickBtnText, { color: colors.textPrimary }]}>
              Open Gallery
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Folders')}
            style={[
              styles.quickBtn,
              {
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="folder-open-outline" size={18} color={colors.textPrimary} />
            <Text style={[styles.quickBtnText, { color: colors.textPrimary }]}>
              Manage Folders
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Uploads */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recent Uploads</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Gallery', {})}>
            <Text style={[styles.viewAllLink, { color: colors.accent }]}>View All</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : stats && stats.recentImages.length > 0 ? (
          <View style={styles.recentList}>
            {stats.recentImages.map((asset) => (
              <ImageListCard key={asset.id} asset={asset} onPress={openDetail} />
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="images-outline" size={32} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No images uploaded yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Upload your first MineMart fashion image to generate permanent Original and Short URLs.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 18, paddingBottom: 28 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brandKicker: { fontSize: 12, fontWeight: '500' },
  pageTitle: { fontSize: 22, fontWeight: '700', marginTop: 2 },
  headerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  headerCtaText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  errorBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorText: { flex: 1, fontSize: 12 },
  retryLink: { fontSize: 12, fontWeight: '700' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  statLabel: { fontSize: 12, fontWeight: '500' },
  statValue: { fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  quickActions: { gap: 10 },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  quickBtnText: { fontSize: 14, fontWeight: '600' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  viewAllLink: { fontSize: 13, fontWeight: '600' },
  loadingWrap: { paddingVertical: 32, alignItems: 'center' },
  recentList: { gap: 10 },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '600' },
  emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
