import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import type { ImageAsset, ImageFolder } from '../types/media';
import {
  deleteImageAssetSafely,
  moveImageToFolder,
  renameImageDisplayName,
} from '../services/imageAssetService';
import { getFriendlyErrorMessage } from '../utils/format';

interface RenameImageModalProps {
  asset: ImageAsset | null;
  onClose: () => void;
  onSuccess: (updated: ImageAsset) => void;
}

export function RenameImageModal({ asset, onClose, onSuccess }: RenameImageModalProps) {
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (asset) {
      setName(asset.display_name);
      setError(null);
    }
  }, [asset]);

  if (!asset) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-image-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 id="rename-image-title" className="text-base font-semibold text-slate-900">
            Rename Image
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rename-input" className="block text-sm font-medium text-slate-700 mb-1.5">
              Display Name
            </label>
            <input
              id="rename-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={160}
              required
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="mt-2 text-xs text-slate-500">
              Only the display name changes. The storage object path and Direct Image URL remain permanent.
            </p>
          </div>

          {error ? (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Save Name</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface MoveImageModalProps {
  asset: ImageAsset | null;
  folders: ImageFolder[];
  onClose: () => void;
  onSuccess: (updated: ImageAsset) => void;
}

export function MoveImageModal({ asset, folders, onClose, onSuccess }: MoveImageModalProps) {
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

  if (!asset) return null;

  const targetFolder = folders.find((f) => f.id === targetFolderId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetFolder || targetFolder.id === asset.folder_id) return;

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
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-image-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 id="move-image-title" className="text-base font-semibold text-slate-900">
            Move Image to Folder
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="text-sm text-slate-600 mb-3">
              Moving <span className="font-medium text-slate-900">{asset.display_name}</span>
            </p>
            <label htmlFor="move-folder-select" className="block text-sm font-medium text-slate-700 mb-1.5">
              Destination Folder
            </label>
            <select
              id="move-folder-select"
              value={targetFolderId}
              onChange={(e) => setTargetFolderId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={relocateStorage}
                onChange={(e) => setRelocateStorage(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span className="text-xs text-slate-600 leading-relaxed">
                Also relocate the underlying file path in Supabase Storage to match the destination folder
              </span>
            </label>

            {relocateStorage ? (
              <div className="mt-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Warning: Relocating the storage file changes its public Direct Image URL. Any MineMart pages or external links using the old URL will stop loading.
                </span>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                By default, moving updates the folder organization only so your existing Direct Image URL keeps working everywhere.
              </p>
            )}
          </div>

          {error ? (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isMoving}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isMoving || !targetFolder || targetFolder.id === asset.folder_id}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {isMoving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Move Image</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteImageModalProps {
  asset: ImageAsset | null;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteImageModal({ asset, onClose, onDeleted }: DeleteImageModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [asset?.id]);

  if (!asset) return null;

  const handleDelete = async () => {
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
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-image-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 id="delete-image-title" className="text-base font-semibold text-slate-900">
              Delete Image Permanently
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-900">{asset.display_name}</span>?
        </p>

        <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
          Deleting this image permanently removes the file from Supabase Storage. Its public Direct Image URL will immediately stop working on the MineMart website and anywhere else it is used.
        </div>

        {error ? (
          <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>{error ? 'Retry Delete' : 'Delete Permanently'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
