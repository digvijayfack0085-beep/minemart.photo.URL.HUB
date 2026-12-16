import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Images,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  UploadCloud,
} from 'lucide-react';
import { ImageCard, ImageListRow } from '../components/ImageCard';
import {
  DeleteImageModal,
  MoveImageModal,
  RenameImageModal,
} from '../components/ImageActionModals';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';
import { AdminLayout } from '../layouts/AdminLayout';
import { queryImageAssets } from '../services/imageAssetService';
import type {
  DateFilterOption,
  FormatFilterOption,
  ImageAsset,
  ImageSortOption,
  PaginatedImagesResult,
} from '../types/media';
import { getFriendlyErrorMessage } from '../utils/format';

const PAGE_SIZE = 24;

export function GalleryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const folderFromUrl = searchParams.get('folder') ?? '';

  const { folders, refreshFolders } = useFolders(true);
  const { showToast } = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState(folderFromUrl);
  const [formatFilter, setFormatFilter] = useState<FormatFilterOption>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('all');
  const [sortOption, setSortOption] = useState<ImageSortOption>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);

  const [result, setResult] = useState<PaginatedImagesResult>({
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [previewAsset, setPreviewAsset] = useState<ImageAsset | null>(null);
  const [renameAsset, setRenameAsset] = useState<ImageAsset | null>(null);
  const [moveAsset, setMoveAsset] = useState<ImageAsset | null>(null);
  const [deleteAsset, setDeleteAsset] = useState<ImageAsset | null>(null);

  useEffect(() => {
    setFolderFilter(folderFromUrl);
    setPage(1);
  }, [folderFromUrl]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchImages = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await queryImageAssets({
        search: debouncedSearch,
        folderId: folderFilter || null,
        format: formatFilter,
        dateFilter,
        sort: sortOption,
        page,
        pageSize: PAGE_SIZE,
      });
      setResult(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to load images.'));
    } finally {
      setIsLoading(false);
    }
  }, [dateFilter, debouncedSearch, folderFilter, formatFilter, page, sortOption]);

  useEffect(() => {
    void fetchImages();
  }, [fetchImages]);

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === folderFilter) ?? null,
    [folders, folderFilter]
  );

  const handleFolderChange = (nextFolderId: string) => {
    setFolderFilter(nextFolderId);
    setPage(1);
    if (nextFolderId) {
      setSearchParams({ folder: nextFolderId });
    } else {
      setSearchParams({});
    }
  };

  const handleAssetUpdated = (updated: ImageAsset) => {
    setResult((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === updated.id ? updated : item)),
    }));
    if (previewAsset?.id === updated.id) {
      setPreviewAsset(updated);
    }
    void refreshFolders();
    // If moved out of currently filtered folder, refetch list
    if (folderFilter && updated.folder_id !== folderFilter) {
      void fetchImages();
    }
    showToast('Image updated successfully.');
  };

  const handleAssetDeleted = (deletedId: string) => {
    if (previewAsset?.id === deletedId) {
      setPreviewAsset(null);
    }
    showToast('Image deleted permanently.');
    void refreshFolders();
    void fetchImages();
  };

  const hasActiveFilters = Boolean(
    debouncedSearch || folderFilter || formatFilter !== 'all' || dateFilter !== 'all'
  );

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setFormatFilter('all');
    setDateFilter('all');
    setSortOption('newest');
    handleFolderChange('');
  };

  return (
    <AdminLayout
      title={activeFolder ? activeFolder.name : 'My Images'}
      breadcrumb={activeFolder ? `MineMart Images / ${activeFolder.name}` : 'MineMart Image Hub'}
    >
      <div className="space-y-5">
        {/* Search, Filter & Sort Toolbar */}
        <section
          aria-label="Gallery Filters"
          className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
        >
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by display name, filename, or path..."
                aria-label="Search images"
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Filters & Sort */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={folderFilter}
                onChange={(e) => handleFolderChange(e.target.value)}
                aria-label="Filter by folder"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">All Folders</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name} ({folder.image_count ?? 0})
                  </option>
                ))}
              </select>

              <select
                value={formatFilter}
                onChange={(e) => {
                  setFormatFilter(e.target.value as FormatFilterOption);
                  setPage(1);
                }}
                aria-label="Filter by image format"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="all">All Formats</option>
                <option value="image/jpeg">JPG / JPEG</option>
                <option value="image/png">PNG</option>
                <option value="image/webp">WEBP</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value as DateFilterOption);
                  setPage(1);
                }}
                aria-label="Filter by upload date"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="all">Any Date</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>

              <select
                value={sortOption}
                onChange={(e) => {
                  setSortOption(e.target.value as ImageSortOption);
                  setPage(1);
                }}
                aria-label="Sort images"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="name_asc">Name A–Z</option>
                <option value="name_desc">Name Z–A</option>
                <option value="largest">Largest File</option>
                <option value="smallest">Smallest File</option>
              </select>

              {/* View Mode Switcher */}
              <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`p-1.5 rounded-md transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`p-1.5 rounded-md transition-colors ${
                    viewMode === 'list'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <span className="tabular-nums">
              {isLoading
                ? 'Loading images...'
                : `${result.totalCount} ${result.totalCount === 1 ? 'image' : 'images'} found`}
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-blue-600 font-medium hover:underline"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </section>

        {/* Error State */}
        {error ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchImages()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-100 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : null}

        {/* Content: Loading / Empty / Grid / List */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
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
        ) : result.items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
              <Images className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              {hasActiveFilters ? 'No matching images' : 'This gallery is empty'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Try clearing your search query or adjusting the folder, format, or date filter.'
                : 'Upload product photos or banners to generate public Direct Image URLs.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              ) : null}
              <Link
                to={folderFilter ? `/upload?folder=${folderFilter}` : '/upload'}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Upload Images</span>
              </Link>
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {result.items.map((asset) => (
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
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Image</th>
                    <th className="py-3 px-4">Folder</th>
                    <th className="py-3 px-4">Format</th>
                    <th className="py-3 px-4 text-right">Size</th>
                    <th className="py-3 px-4">Uploaded</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((asset) => (
                    <ImageListRow
                      key={asset.id}
                      asset={asset}
                      onPreview={setPreviewAsset}
                      onRename={setRenameAsset}
                      onMove={setMoveAsset}
                      onDelete={setDeleteAsset}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {result.totalPages > 1 ? (
          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-500 tabular-nums">
              Page {result.page} of {result.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={page >= result.totalPages}
                onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : null}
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
