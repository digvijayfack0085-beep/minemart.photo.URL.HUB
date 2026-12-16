import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import {
  createFolder,
  deleteEmptyFolder,
  renameFolder,
} from '../services/folderService';
import type { ImageFolder } from '../types/media';
import { getFriendlyErrorMessage } from '../utils/format';

interface CreateFolderModalProps {
  isOpen: boolean;
  folders: ImageFolder[];
  defaultParentId?: string | null;
  onClose: () => void;
  onCreated: (folder: ImageFolder) => void;
}

export function CreateFolderModal({
  isOpen,
  folders,
  defaultParentId = null,
  onClose,
  onCreated,
}: CreateFolderModalProps) {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setParentId(defaultParentId ?? '');
      setError(null);
    }
  }, [isOpen, defaultParentId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const created = await createFolder(name, parentId || null);
      onCreated(created);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to create folder.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-folder-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 id="create-folder-title" className="text-base font-semibold text-slate-900">
            Create Folder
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
            <label htmlFor="folder-name-input" className="block text-sm font-medium text-slate-700 mb-1.5">
              Folder Name
            </label>
            <input
              id="folder-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Summer Collection 2027"
              maxLength={80}
              required
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="folder-parent-select" className="block text-sm font-medium text-slate-700 mb-1.5">
              Parent Folder (Optional)
            </label>
            <select
              id="folder-parent-select"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">MineMart Images (Top Level)</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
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
              <span>Create Folder</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface RenameFolderModalProps {
  folder: ImageFolder | null;
  onClose: () => void;
  onRenamed: (folder: ImageFolder) => void;
}

export function RenameFolderModal({ folder, onClose, onRenamed }: RenameFolderModalProps) {
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (folder) {
      setName(folder.name);
      setError(null);
    }
  }, [folder]);

  if (!folder) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-folder-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 id="rename-folder-title" className="text-base font-semibold text-slate-900">
            Rename Folder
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
            <label htmlFor="rename-folder-input" className="block text-sm font-medium text-slate-700 mb-1.5">
              Folder Name
            </label>
            <input
              id="rename-folder-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="mt-2 text-xs text-slate-500">
              Images inside this folder are not deleted or modified, and their existing Direct Image URLs remain active.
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
              <span>Save Folder</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteFolderModalProps {
  folder: ImageFolder | null;
  onClose: () => void;
  onDeleted: (folderId: string) => void;
}

export function DeleteFolderModal({ folder, onClose, onDeleted }: DeleteFolderModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [folder?.id]);

  if (!folder) return null;

  const hasImages = (folder.image_count ?? 0) > 0;

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await deleteEmptyFolder(folder.id);
      onDeleted(folder.id);
      onClose();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not delete folder.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-folder-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 id="delete-folder-title" className="text-base font-semibold text-slate-900">
              Delete Empty Folder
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
          Folder: <span className="font-semibold text-slate-900">{folder.name}</span>
        </p>

        {hasImages ? (
          <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            This folder currently contains {folder.image_count} image
            {folder.image_count === 1 ? '' : 's'}. Move or delete all images inside before deleting the folder to prevent accidental loss.
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Only empty folders with no images or subfolders can be deleted.
          </p>
        )}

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
            disabled={isDeleting || hasImages}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Delete Folder</span>
          </button>
        </div>
      </div>
    </div>
  );
}
