import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  FolderOpen,
  Images,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { ImageCard } from '../components/ImageCard';
import {
  DeleteImageModal,
  MoveImageModal,
  RenameImageModal,
} from '../components/ImageActionModals';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';
import { AdminLayout } from '../layouts/AdminLayout';
import { getDashboardStats } from '../services/imageAssetService';
import type { DashboardStats, ImageAsset } from '../types/media';
import { formatBytes, getFriendlyErrorMessage } from '../utils/format';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [previewAsset, setPreviewAsset] = useState<ImageAsset | null>(null);
  const [renameAsset, setRenameAsset] = useState<ImageAsset | null>(null);
  const [moveAsset, setMoveAsset] = useState<ImageAsset | null>(null);
  const [deleteAsset, setDeleteAsset] = useState<ImageAsset | null>(null);

  const { folders, refreshFolders } = useFolders(true);
  const { showToast } = useToast();

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to load dashboard statistics.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleAssetUpdated = (updated: ImageAsset) => {
    setStats((prev) =>
      prev
        ? {
            ...prev,
            recentImages: prev.recentImages.map((item) =>
              item.id === updated.id ? updated : item
            ),
          }
        : prev
    );
    if (previewAsset?.id === updated.id) {
      setPreviewAsset(updated);
    }
    void refreshFolders();
    showToast('Image updated successfully.');
  };

  const handleAssetDeleted = (deletedId: string) => {
    if (previewAsset?.id === deletedId) {
      setPreviewAsset(null);
    }
    showToast('Image deleted from Supabase Storage and database.');
    void loadDashboard();
    void refreshFolders();
  };

  return (
    <AdminLayout title="Dashboard" breadcrumb="MineMart Image Hub">
      <div className="space-y-8">
        {/* Error Banner */}
        {error ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-100 whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : null}

        {/* Statistics Grid (Real Supabase Metrics) */}
        <section aria-label="Library Statistics">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Images</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {isLoading ? '—' : (stats?.totalImages ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-400">Stored in Supabase</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Storage Used</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {isLoading ? '—' : formatBytes(stats?.totalStorageBytes ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Bucket: minemart-images</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Folders</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {isLoading ? '—' : (stats?.totalFolders ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-400">Organized collections</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Recent Uploads (7 Days)</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {isLoading ? '—' : (stats?.recentUploadsCount ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-400">Added this week</p>
            </div>
          </div>
        </section>

        {/* Prominent Actions Bar */}
        <section aria-label="Quick Actions" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/upload"
            className="bg-slate-900 text-white rounded-xl p-5 flex items-center justify-between gap-4 hover:bg-slate-800 transition-colors"
          >
            <div>
              <h2 className="text-base font-semibold">Upload Images</h2>
              <p className="mt-1 text-xs text-slate-300">
                Upload single or multiple fashion photos and get Direct URLs
              </p>
            </div>
            <UploadCloud className="w-6 h-6 shrink-0 text-slate-200" />
          </Link>

          <Link
            to="/images"
            className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4 hover:border-slate-300 transition-colors"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">View All Images</h2>
              <p className="mt-1 text-xs text-slate-500">
                Search, filter, copy URLs, rename, or organize assets
              </p>
            </div>
            <Images className="w-6 h-6 shrink-0 text-slate-500" />
          </Link>

          <Link
            to="/folders"
            className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4 hover:border-slate-300 transition-colors"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">Manage Folders</h2>
              <p className="mt-1 text-xs text-slate-500">
                Create and structure MineMart category collections
              </p>
            </div>
            <FolderOpen className="w-6 h-6 shrink-0 text-slate-500" />
          </Link>
        </section>

        {/* Recent Uploads */}
        <section aria-label="Recent Uploads" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Uploads</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest images added to MineMart Image Hub
              </p>
            </div>
            <Link
              to="/images"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-100" />
                  <div className="p-3.5 space-y-2.5">
                    <div className="h-4 bg-slate-100 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                    <div className="h-8 bg-slate-100 rounded w-full mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : stats && stats.recentImages.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.recentImages.map((asset) => (
                <ImageCard
                  key={asset.id}
                  asset={asset}
                  onPreview={setPreviewAsset}
                  onRename={setRenameAsset}
                  onMove={setMoveAsset}
                  onDelete={setDeleteAsset}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <div className="mx-auto w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
                <Images className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">No images uploaded yet</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Upload your first MineMart fashion product photo or banner to generate a permanent public Direct Image URL.
              </p>
              <Link
                to="/upload"
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Upload First Image</span>
              </Link>
            </div>
          )}
        </section>
      </div>

      <ImagePreviewModal
        asset={previewAsset}
        onClose={() => setPreviewAsset(null)}
        onRename={setRenameAsset}
        onMove={setMoveAsset}
        onDelete={setDeleteAsset}
      />
      <RenameImageModal
        asset={renameAsset}
        onClose={() => setRenameAsset(null)}
        onSuccess={handleAssetUpdated}
      />
      <MoveImageModal
        asset={moveAsset}
        folders={folders}
        onClose={() => setMoveAsset(null)}
        onSuccess={handleAssetUpdated}
      />
      <DeleteImageModal
        asset={deleteAsset}
        onClose={() => setDeleteAsset(null)}
        onDeleted={handleAssetDeleted}
      />
    </AdminLayout>
  );
}
