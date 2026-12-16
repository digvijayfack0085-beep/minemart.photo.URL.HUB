import { useCallback, useMemo, useRef, useState } from 'react';
import { createImageAsset } from '../services/imageAssetService';
import {
  buildUniqueStoragePath,
  deleteStorageObject,
  uploadMobileImageToStorage,
} from '../services/storageService';
import type {
  ImageAsset,
  ImageFolder,
  PickedMobileImage,
  UploadQueueItem,
} from '../types/media';
import { getFriendlyErrorMessage, stripFileExtension } from '../utils/format';
import { validateMobileImage } from '../utils/imageValidation';

const MAX_CONCURRENT_UPLOADS = 2;

export function useUploadQueue(
  folders: ImageFolder[],
  onAssetUploaded?: (asset: ImageAsset) => void
) {
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [isUploadingBatch, setIsUploadingBatch] = useState(false);

  const itemsRef = useRef<UploadQueueItem[]>([]);
  const cancelTasksRef = useRef<Map<string, () => Promise<void>>>(new Map());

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

  const addPickedImages = useCallback(
    async (pickedList: PickedMobileImage[], defaultFolderId: string) => {
      if (pickedList.length === 0) return;

      const staged: UploadQueueItem[] = pickedList.map((picked, index) => ({
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
        uri: picked.uri,
        fileName: picked.fileName || `image-${Date.now()}.jpg`,
        displayName: stripFileExtension(picked.fileName || `image-${Date.now()}`),
        folderId: defaultFolderId,
        status: 'validating',
        progress: 0,
        error: null,
        mimeType: null,
        fileSize: picked.fileSize ?? 0,
        width: picked.width ?? null,
        height: picked.height ?? null,
        uploadedStoragePath: null,
        uploadedPublicUrl: null,
        metadataSaved: false,
        savedAsset: null,
      }));

      updateItems((prev) => [...prev, ...staged]);

      await Promise.all(
        staged.map(async (item, idx) => {
          try {
            const info = await validateMobileImage(pickedList[idx]);
            updateOne(item.id, {
              status: 'queued',
              mimeType: info.mimeType,
              fileSize: info.fileSize,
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
    async (id: string) => {
      const existing = itemsRef.current.find((i) => i.id === id);
      if (!existing) return;

      const cancelFn = cancelTasksRef.current.get(id);
      if (cancelFn) {
        try {
          await cancelFn();
        } catch {
          // Ignore cancel error
        }
        cancelTasksRef.current.delete(id);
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

      const folder = folders.find((f) => f.id === current.folderId);
      if (!folder) {
        updateOne(itemId, { status: 'error', error: 'Select a valid destination folder.' });
        return;
      }

      if (!current.mimeType || current.fileSize <= 0) {
        updateOne(itemId, { status: 'error', error: 'Image validation did not pass.' });
        return;
      }

      let storagePath = current.uploadedStoragePath;
      let publicUrl = current.uploadedPublicUrl;

      if (!storagePath || !publicUrl) {
        const targetPath = buildUniqueStoragePath(
          folder.slug,
          current.fileName,
          current.mimeType
        );
        updateOne(itemId, { status: 'uploading', progress: 0, error: null });

        try {
          const uploaded = await uploadMobileImageToStorage({
            fileUri: current.uri,
            mimeType: current.mimeType,
            storagePath: targetPath,
            onProgress: (percent) => updateOne(itemId, { progress: percent }),
            onTaskCreated: (cancel) => {
              cancelTasksRef.current.set(itemId, cancel);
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
          const msg = getFriendlyErrorMessage(err, 'Storage upload failed.');
          updateOne(itemId, {
            status: msg.toLowerCase().includes('cancelled') ? 'cancelled' : 'error',
            error: msg,
          });
          return;
        } finally {
          cancelTasksRef.current.delete(itemId);
        }
      }

      updateOne(itemId, { status: 'saving_metadata', error: null });

      try {
        const savedAsset = await createImageAsset({
          originalName: current.fileName,
          displayName: current.displayName.trim() || stripFileExtension(current.fileName),
          storagePath,
          publicUrl,
          mimeType: current.mimeType,
          fileSize: current.fileSize,
          width: current.width,
          height: current.height,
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
        updateOne(itemId, {
          status: 'error',
          metadataSaved: false,
          error: `Uploaded to storage, but saving metadata failed: ${getFriendlyErrorMessage(err)}`,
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
    updateItems((prev) =>
      prev.filter((item) => item.status !== 'success' && item.status !== 'cancelled')
    );
  }, [updateItems]);

  const summary = useMemo(() => {
    const total = items.length;
    const queued = items.filter((i) => i.status === 'queued').length;
    const active = items.filter(
      (i) =>
        i.status === 'validating' || i.status === 'uploading' || i.status === 'saving_metadata'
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
    addPickedImages,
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
