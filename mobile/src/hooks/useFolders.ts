import { useCallback, useEffect, useState } from 'react';
import { listFolders } from '../services/folderService';
import type { ImageFolder } from '../types/media';
import { getFriendlyErrorMessage } from '../utils/format';

export function useFolders(enabled = true) {
  const [folders, setFolders] = useState<ImageFolder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshFolders = useCallback(async (search?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listFolders(search);
      setFolders(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load folders.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      void refreshFolders();
    }
  }, [enabled, refreshFolders]);

  return {
    folders,
    isLoading,
    error,
    refreshFolders,
  };
}
