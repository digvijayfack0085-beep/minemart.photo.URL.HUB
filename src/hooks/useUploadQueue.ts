import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createImageAsset } from '../services/imageAssetService';
import {
  buildUniqueStoragePath,
  deleteStorageObject,
  uploadImageToStorage,
} from '../services/storageService';
import type { ImageAsset, ImageFolder, UploadQueueItem } from '../types/media';
import { getFriendlyErrorMessage, stripFileExtension } from '../utils/format';
import { validateImageFile } from '../utils/imageValidation';

const MAX_CONCURRENT_UPLOADS = 2;

export function useUploadQueue(folders: ImageFolder[], onAssetUploaded?: (asset: ImageAsset) => void) {
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [isUploadingBatch, setIsUploadingBatch] = useState(false);

  const itemsRef = useRef<UploadQueueItem[]>([]);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const previewUrlsRef = useRef<Set<string>>(new Set());

  const updateItems = useCallback((updater: (prev: UploadQueueItem[]) => UploadQueueItem[]) => {
    setItems((prev) => {
      const next = updater(prev);
      itemsRef.current = next;
      return next;
    });
  }, []);

  const updateOne = useCallback(
    (id: string, patch: Partial<UploadQueueItem>) => {
      updateItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    },
    [updateItems]
  );

  // Clean up object URLs on unmount
  useEffect(() => {
    const urls = previewUrlsRef.current;
    const controllers = abortControllersRef.current;
    return () => {
      controllers.forEach((ctrl) => ctrl.abort());
      controllers.clear();
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const addFiles = useCallback(
    async (fileList: FileList | File[], defaultFolderId: string) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const stagedItems: UploadQueueItem[] = files.map((file) => {
        const previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.add(previewUrl);
        const id =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`;
        return {
          id,
          file,
          previewUrl,
          displayName: stripFileExtension(file.name),
          folderId: defaultFolderId,
          status: 'validating',
          progress: 0,
          error: null,
          mimeType: null,
          width: null,
          height: null,
          uploadedStoragePath: null,
          uploadedPublicUrl: null,
          metadataSaved: false,
          savedAsset: null,
        };
      });

      updateItems((prev) => [...prev, ...stagedItems]);

      // Validate each file concurrently without blocking UI
      await Promise.all(
        stagedItems.map(async (item) => {
          try {
            const info = await validateImageFile(item.file);
            updateOne(item.id, {
              status: 'queued',
              mimeType: info.mimeType,
              width: info.width,
              height: info.height,
              error: null,
            });
          } catch (err) {
            updateOne(item.id, {
              status: 'error',
              error: getFriendlyErrorMessage(err, 'Invalid image file.'),
            });
          }
        })
      );
    },
    [updateItems, updateOne]
  );

  const setItemDisplayName = useCallback(
    (id: string, displayName: string) => {
      updateOne(id, { displayName });
    },
    [updateOne]
  );

  const setItemFolder = useCallback(
    (id: string, folderId: string) => {
      updateOne(id, { folderId });
    },
    [updateOne]
  );

  const cancelItem = useCallback(
    (id: string) => {
      const existing = itemsRef.current.find((i) => i.id === id);
      if (!existing) return;

      // Only cancel items that have not started or abort active request if triggered
      const ctrl = abortControllersRef.current.get(id);
      if (ctrl) {
        ctrl.abort();
        abortControllersRef.current.delete(id);
      }

      if (existing.status === 'queued' || existing.status === 'validating') {
        updateOne(id, { status: 'cancelled', error: 'Cancelled before upload.' });
      }
    },
    [updateOne]
  );

  const removeItem = useCallback(
    (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return;
      if (target.status === 'uploading' || target.status === 'saving_metadata') return;

      URL.revokeObjectURL(target.previewUrl);
      previewUrlsRef.current.delete(target.previewUrl);
      updateItems((prev) => prev.filter((item) => item.id !== id));
    },
    [updateItems]
  );

  const cleanupOrphanedStorage = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target?.uploadedStoragePath) return;

      try {
        await deleteStorageObject(target.uploadedStoragePath);
        updateOne(id, {
          uploadedStoragePath: null,
          uploadedPublicUrl: null,
          status: 'cancelled',
          error: 'Orphaned storage object removed.',
        });
      } catch (err) {
        updateOne(id, {
          error: getFriendlyErrorMessage(err, 'Failed to clean up orphaned storage file.'),
        });
      }
    },
    [updateOne]
  );

  const processSingleItem = useCallback(
    async (itemId: string) => {
      const current = itemsRef.current.find((i) => i.id === itemId);
      if (!current) return;

      if (!current.folderId) {
        updateOne(itemId, { status: 'error', error: 'Select a destination folder before uploading.' });
        return;
      }

      const folder = folders.find((f) => f.id === current.folderId);
      if (!folder) {
        updateOne(itemId, { status: 'error', error: 'Selected destination folder no longer exists.' });
        return;
      }

      let mimeType = current.mimeType;
      let width = current.width;
      let height = current.height;

      if (!mimeType) {
        try {
          updateOne(itemId, { status: 'validating', error: null });
          const info = await validateImageFile(current.file);
          mimeType = info.mimeType;
          width = info.width;
          height = info.height;
          updateOne(itemId, { mimeType, width, height });
        } catch (err) {
          updateOne(itemId, {
            status: 'error',
            error: getFriendlyErrorMessage(err, 'Image validation failed.'),
          });
          return;
        }
      }

      let storagePath = current.uploadedStoragePath;
      let publicUrl = current.uploadedPublicUrl;

      // Step 1: Upload to Supabase Storage (skip if already uploaded during an earlier metadata failure)
      if (!storagePath || !publicUrl) {
        const controller = new AbortController();
        abortControllersRef.current.set(itemId, controller);

        const targetPath = buildUniqueStoragePath(folder.slug, current.file.name, mimeType);
        updateOne(itemId, { status: 'uploading', progress: 0, error: null });

        try {
          const uploaded = await uploadImageToStorage({
            file: current.file,
            mimeType,
            storagePath: targetPath,
            signal: controller.signal,
            onProgress: (percent) => {
              updateOne(itemId, { progress: percent });
            },
          });
          storagePath = uploaded.storagePath;
          publicUrl = uploaded.publicUrl;
          updateOne(itemId, {
            uploadedStoragePath: storagePath,
            uploadedPublicUrl: publicUrl,
            progress: 100,
          });
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            updateOne(itemId, { status: 'cancelled', error: 'Upload cancelled.' });
          } else {
            updateOne(itemId, {
              status: 'error',
              error: getFriendlyErrorMessage(err, 'Storage upload failed.'),
            });
          }
          return;
        } finally {
          abortControllersRef.current.delete(itemId);
        }
      }

      // Step 2: Persist metadata record in Supabase PostgreSQL
      updateOne(itemId, { status: 'saving_metadata', error: null });

      try {
        const savedAsset = await createImageAsset({
          originalName: current.file.name,
          displayName: current.displayName.trim() || stripFileExtension(current.file.name),
          storagePath,
          publicUrl,
          mimeType,
          fileSize: current.file.size,
          width,
          height,
          folderId: folder.id,
        });

        updateOne(itemId, {
          status: 'success',
          progress: 100,
          metadataSaved: true,
          savedAsset,
          error: null,
        });
        onAssetUploaded?.(savedAsset);
      } catch (err) {
        // Storage succeeded, DB metadata insert failed -> preserve storagePath & publicUrl for recovery
        updateOne(itemId, {
          status: 'error',
          metadataSaved: false,
          error: `Image uploaded to storage, but saving metadata failed: ${getFriendlyErrorMessage(err)}`,
        });
      }
    },
    [folders, onAssetUploaded, updateOne]
  );

  const runQueue = useCallback(
    async (targetIds?: string[]) => {
      const candidateIds =
        targetIds ??
        itemsRef.current
          .filter((item) => item.status === 'queued')
          .map((item) => item.id);

      if (candidateIds.length === 0) return;

      setIsUploadingBatch(true);
      let cursor = 0;

      const worker = async () => {
        while (cursor < candidateIds.length) {
          const index = cursor++;
          const id = candidateIds[index];
          const item = itemsRef.current.find((i) => i.id === id);
          if (!item || item.status === 'cancelled' || item.status === 'success') continue;
          await processSingleItem(id);
        }
      };

      const workerCount = Math.min(MAX_CONCURRENT_UPLOADS, candidateIds.length);
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
      setIsUploadingBatch(false);
    },
    [processSingleItem]
  );

  const startPendingUploads = useCallback(() => {
    void runQueue();
  }, [runQueue]);

  const retryItem = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((i) => i.id === id);
      if (!item) return;
      updateOne(id, { status: 'queued', error: null });
      void runQueue([id]);
    },
    [runQueue, updateOne]
  );

  const retryAllFailed = useCallback(() => {
    const failedIds = itemsRef.current
      .filter((i) => i.status === 'error')
      .map((i) => i.id);
    if (failedIds.length === 0) return;
    failedIds.forEach((id) => updateOne(id, { status: 'queued', error: null }));
    void runQueue(failedIds);
  }, [runQueue, updateOne]);

  const clearCompleted = useCallback(() => {
    updateItems((prev) => {
      const kept: UploadQueueItem[] = [];
      for (const item of prev) {
        if (item.status === 'success' || item.status === 'cancelled') {
          URL.revokeObjectURL(item.previewUrl);
          previewUrlsRef.current.delete(item.previewUrl);
        } else {
          kept.push(item);
        }
      }
      return kept;
    });
  }, [updateItems]);

  const summary = useMemo(() => {
    const total = items.length;
    const queued = items.filter((i) => i.status === 'queued').length;
    const active = items.filter(
      (i) => i.status === 'validating' || i.status === 'uploading' || i.status === 'saving_metadata'
    ).length;
    const succeeded = items.filter((i) => i.status === 'success').length;
    const failed = items.filter((i) => i.status === 'error').length;
    const cancelled = items.filter((i) => i.status === 'cancelled').length;

    const countable = items.filter((i) => i.status !== 'cancelled');
    const overallProgress =
      countable.length === 0
        ? 0
        : Math.round(
            countable.reduce((sum, item) => {
              if (item.status === 'success') return sum + 100;
              if (item.status === 'saving_metadata') return sum + 99;
              return sum + item.progress;
            }, 0) / countable.length
          );

    return {
      total,
      queued,
      active,
      succeeded,
      failed,
      cancelled,
      overallProgress,
    };
  }, [items]);

  return {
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
  };
}
