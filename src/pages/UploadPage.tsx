import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FolderPlus,
  Loader2,
  RotateCcw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { CopyUrlButton } from '../components/CopyUrlButton';
import { DropzoneUploader } from '../components/DropzoneUploader';
import { CreateFolderModal } from '../components/FolderModals';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';
import { useUploadQueue } from '../hooks/useUploadQueue';
import { AdminLayout } from '../layouts/AdminLayout';
import type { ImageFolder } from '../types/media';
import { formatBytes, formatMimeLabel, isSafeHttpUrl } from '../utils/format';

export function UploadPage() {
  const [searchParams] = useSearchParams();
  const initialFolderParam = searchParams.get('folder') ?? '';

  const { folders, isLoading: foldersLoading, refreshFolders } = useFolders(true);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [createFolderOpen, setCreateFolderOpen] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    if (folders.length === 0) return;
    setSelectedFolderId((current) => {
      if (current && folders.some((f) => f.id === current)) return current;
      if (initialFolderParam && folders.some((f) => f.id === initialFolderParam)) {
        return initialFolderParam;
      }
      return folders[0].id;
    });
  }, [folders, initialFolderParam]);

  const {
    items,
    summary,
    isUploadingBatch,
    addFiles,
    setItemDisplayName,
    setItemFolder,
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

  const handleFilesSelected = (files: FileList) => {
    if (!selectedFolderId) {
      showToast('Select or create a destination folder before adding images.', 'error');
      return;
    }
    void addFiles(files, selectedFolderId);
  };

  const handleFolderCreated = (folder: ImageFolder) => {
    void refreshFolders();
    setSelectedFolderId(folder.id);
    showToast(`Folder "${folder.name}" created.`);
  };

  return (
    <AdminLayout title="Upload Images" breadcrumb="MineMart Image Hub / Upload">
      <div className="max-w-5xl space-y-6">
        {/* Destination Folder & Upload Controls */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="default-upload-folder"
              className="block text-sm font-medium text-slate-900 mb-1.5"
            >
              Destination Folder
            </label>
            <div className="flex items-center gap-2">
              <select
                id="default-upload-folder"
                value={selectedFolderId}
                disabled={foldersLoading || folders.length === 0}
                onChange={(e) => setSelectedFolderId(e.target.value)}
                className="w-full sm:max-w-sm px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {folders.length === 0 ? (
                  <option value="">No folders available</option>
                ) : (
                  folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={() => setCreateFolderOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-4 h-4" />
                <span>New Folder</span>
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              All files added below default to this folder. You can adjust individual image folders before uploading.
            </p>
          </div>
        </section>

        {/* Drag & Drop / File Picker */}
        <DropzoneUploader
          disabled={!selectedFolderId}
          onFilesSelected={handleFilesSelected}
        />

        {/* Upload Queue */}
        {items.length > 0 ? (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {/* Queue Summary Header */}
            <div className="p-5 border-b border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Upload Queue ({summary.total} {summary.total === 1 ? 'file' : 'files'})
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {summary.queued} ready · {summary.active} in progress · {summary.succeeded} uploaded · {summary.failed} failed
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {summary.failed > 0 ? (
                    <button
                      type="button"
                      onClick={retryAllFailed}
                      disabled={isUploadingBatch}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry Failed ({summary.failed})</span>
                    </button>
                  ) : null}

                  {summary.succeeded > 0 || summary.cancelled > 0 ? (
                    <button
                      type="button"
                      onClick={clearCompleted}
                      className="px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      Clear Finished
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={startPendingUploads}
                    disabled={summary.queued === 0 || isUploadingBatch}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    {isUploadingBatch ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UploadCloud className="w-4 h-4" />
                    )}
                    <span>
                      {isUploadingBatch
                        ? 'Uploading...'
                        : `Upload ${summary.queued} ${summary.queued === 1 ? 'Image' : 'Images'}`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Overall Batch Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                  <span>Overall Progress</span>
                  <span className="font-mono font-medium">{summary.overallProgress}%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      summary.failed > 0 && summary.active === 0 && summary.queued === 0
                        ? 'bg-amber-500'
                        : summary.succeeded === summary.total && summary.total > 0
                        ? 'bg-emerald-600'
                        : 'bg-blue-600'
                    }`}
                    style={{ width: `${summary.overallProgress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Individual Queue Items */}
            <ul className="divide-y divide-slate-200">
              {items.map((item) => {
                const isEditable = item.status === 'queued';
                const canCancel = item.status === 'queued' || item.status === 'validating';
                const isOrphanedStorage =
                  item.status === 'error' &&
                  Boolean(item.uploadedStoragePath) &&
                  !item.metadataSaved;
                const safePublicUrl = isSafeHttpUrl(item.uploadedPublicUrl)
                  ? item.uploadedPublicUrl!
                  : '';

                return (
                  <li key={item.id} className="p-4 sm:p-5 flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                      {/* Thumbnail Preview */}
                      <div className="w-20 h-20 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                        <img
                          src={item.previewUrl}
                          alt={item.displayName || item.file.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Details & Controls */}
                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="min-w-0">
                            {isEditable ? (
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={item.displayName}
                                  onChange={(e) => setItemDisplayName(item.id, e.target.value)}
                                  aria-label={`Display name for ${item.file.name}`}
                                  placeholder="Display name"
                                  maxLength={160}
                                  className="px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 sm:w-64"
                                />
                                <select
                                  value={item.folderId}
                                  onChange={(e) => setItemFolder(item.id, e.target.value)}
                                  aria-label={`Folder for ${item.file.name}`}
                                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                                >
                                  {folders.map((folder) => (
                                    <option key={folder.id} value={folder.id}>
                                      {folder.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {item.displayName || item.file.name}
                              </p>
                            )}

                            <p className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                              <span className="truncate max-w-[220px]">{item.file.name}</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatBytes(item.file.size)}</span>
                              {item.mimeType ? (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{formatMimeLabel(item.mimeType)}</span>
                                </>
                              ) : null}
                              {item.width && item.height ? (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {item.width}×{item.height}
                                  </span>
                                </>
                              ) : null}
                            </p>
                          </div>

                          {/* Status Badge (Text + Icon, never color alone) */}
                          <div className="flex items-center gap-2 shrink-0">
                            {item.status === 'validating' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Validating...</span>
                              </span>
                            ) : item.status === 'queued' ? (
                              <span className="text-xs font-medium text-slate-600">
                                Ready to upload
                              </span>
                            ) : item.status === 'uploading' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 tabular-nums">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Uploading {item.progress}%</span>
                              </span>
                            ) : item.status === 'saving_metadata' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Saving URL & metadata...</span>
                              </span>
                            ) : item.status === 'success' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Uploaded</span>
                              </span>
                            ) : item.status === 'cancelled' ? (
                              <span className="text-xs font-medium text-slate-500">Cancelled</span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                                <AlertCircle className="w-4 h-4" />
                                <span>Failed</span>
                              </span>
                            )}

                            {canCancel ? (
                              <button
                                type="button"
                                onClick={() => cancelItem(item.id)}
                                title="Cancel before upload"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            ) : item.status !== 'uploading' && item.status !== 'saving_metadata' ? (
                              <button
                                type="button"
                                onClick={() => removeItem(item.id)}
                                aria-label="Remove from list"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            ) : null}
                          </div>
                        </div>

                        {/* Per-file Progress Bar */}
                        {item.status === 'uploading' ||
                        item.status === 'saving_metadata' ||
                        item.status === 'success' ? (
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-150 ${
                                item.status === 'success' ? 'bg-emerald-600' : 'bg-blue-600'
                              }`}
                              style={{
                                width: `${
                                  item.status === 'success'
                                    ? 100
                                    : item.status === 'saving_metadata'
                                    ? 99
                                    : item.progress
                                }%`,
                              }}
                            />
                          </div>
                        ) : null}

                        {/* Error & Retry / Recovery Actions */}
                        {item.status === 'error' && item.error ? (
                          <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-red-800">
                            <span>{item.error}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => retryItem(item.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-red-200 font-medium text-red-700 hover:bg-red-100"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>{isOrphanedStorage ? 'Retry Save Metadata' : 'Retry'}</span>
                              </button>
                              {isOrphanedStorage ? (
                                <button
                                  type="button"
                                  onClick={() => void cleanupOrphanedStorage(item.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 font-medium text-slate-700 hover:bg-slate-100"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Clean Up File</span>
                                </button>
                              ) : null}
                            </div>
                          </div>
                        ) : null}

                        {/* Generated Direct Image URL on Success */}
                        {item.status === 'success' && safePublicUrl ? (
                          <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center gap-2">
                            <input
                              type="text"
                              readOnly
                              value={safePublicUrl}
                              onFocus={(e) => e.currentTarget.select()}
                              aria-label="Generated Direct Image URL"
                              className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-white border border-emerald-200 rounded-md text-slate-800 select-all focus:outline-none focus:ring-2 focus:ring-emerald-600"
                            />
                            <div className="flex items-center gap-1.5 shrink-0">
                              <CopyUrlButton url={safePublicUrl} size="sm" variant="primary" />
                              <a
                                href={safePublicUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Open</span>
                              </a>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {summary.succeeded > 0 ? (
              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-4">
                <span className="text-xs text-slate-600">
                  {summary.succeeded} image{summary.succeeded === 1 ? '' : 's'} saved to gallery with permanent Direct URLs.
                </span>
                <Link
                  to={selectedFolderId ? `/images?folder=${selectedFolderId}` : '/images'}
                  className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
                >
                  Open in Gallery
                </Link>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      <CreateFolderModal
        isOpen={createFolderOpen}
        folders={folders}
        onClose={() => setCreateFolderOpen(false)}
        onCreated={handleFolderCreated}
      />
    </AdminLayout>
  );
}
