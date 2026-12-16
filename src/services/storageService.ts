import type { SupportedMimeType } from '../types/media';
import { getFriendlyErrorMessage, isSafeHttpUrl, sanitizeSlug, stripFileExtension } from '../utils/format';
import { getExtensionForMime } from '../utils/imageValidation';
import { requireSupabase, STORAGE_BUCKET, supabaseAnonKey, supabaseUrl } from './supabaseClient';

export function buildUniqueStoragePath(
  folderSlug: string,
  originalFilename: string,
  mimeType: SupportedMimeType
): string {
  const safeFolder = sanitizeSlug(folderSlug, 'other-images');
  const safeStem = sanitizeSlug(stripFileExtension(originalFilename), 'image');
  const ext = getExtensionForMime(mimeType);
  const timestamp = Date.now().toString(36);
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  return `${safeFolder}/${safeStem}-${timestamp}-${randomPart}.${ext}`;
}

export function getPublicImageUrl(storagePath: string): string {
  const client = requireSupabase();
  const { data } = client.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);

  if (!data?.publicUrl || !isSafeHttpUrl(data.publicUrl)) {
    throw new Error('Failed to generate a valid public Direct Image URL from Supabase Storage.');
  }

  return data.publicUrl;
}

export interface UploadStorageParams {
  file: File;
  mimeType: SupportedMimeType;
  storagePath: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export interface UploadStorageResult {
  storagePath: string;
  publicUrl: string;
}

export async function uploadImageToStorage({
  file,
  mimeType,
  storagePath,
  onProgress,
  signal,
}: UploadStorageParams): Promise<UploadStorageResult> {
  const client = requireSupabase();

  const {
    data: { session },
    error: sessionError,
  } = await client.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error('Your administrator session has expired. Please sign in again.');
  }

  if (signal?.aborted) {
    throw new DOMException('Upload cancelled.', 'AbortError');
  }

  const encodedPath = storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const endpoint = `${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${encodedPath}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`);
    xhr.setRequestHeader('apikey', supabaseAnonKey);
    xhr.setRequestHeader('Content-Type', mimeType);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('cache-control', 'public, max-age=31536000');

    const handleAbort = () => {
      xhr.abort();
      reject(new DOMException('Upload cancelled.', 'AbortError'));
    };

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      signal?.removeEventListener('abort', handleAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
        return;
      }

      let serverMsg = '';
      try {
        const parsed = JSON.parse(xhr.responseText);
        serverMsg = parsed?.message || parsed?.error || '';
      } catch {
        serverMsg = xhr.statusText;
      }

      if (xhr.status === 401) {
        reject(new Error('Your session expired during upload. Sign in again and retry.'));
      } else if (xhr.status === 403) {
        reject(new Error('Permission denied by Supabase Storage policy. Verify admin access and bucket RLS policies.'));
      } else if (xhr.status === 413) {
        reject(new Error('File exceeds the Supabase Storage bucket size limit.'));
      } else {
        reject(new Error(serverMsg || `Storage upload failed (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      signal?.removeEventListener('abort', handleAbort);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        reject(new Error('No internet connection. Upload failed.'));
      } else {
        reject(new Error('Network error while uploading to Supabase Storage.'));
      }
    };

    xhr.onabort = () => {
      signal?.removeEventListener('abort', handleAbort);
      reject(new DOMException('Upload cancelled.', 'AbortError'));
    };

    xhr.send(file);
  });

  const publicUrl = getPublicImageUrl(storagePath);
  return { storagePath, publicUrl };
}

export async function moveStorageObject(fromPath: string, toPath: string): Promise<string> {
  const client = requireSupabase();
  const { error } = await client.storage.from(STORAGE_BUCKET).move(fromPath, toPath);
  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to relocate image file in Supabase Storage.'));
  }
  return getPublicImageUrl(toPath);
}

export async function deleteStorageObject(storagePath: string): Promise<void> {
  const client = requireSupabase();
  const { data, error } = await client.storage.from(STORAGE_BUCKET).remove([storagePath]);

  if (error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('not found') || lower.includes('404')) {
      return;
    }
    throw new Error(getFriendlyErrorMessage(error, 'Failed to remove file from Supabase Storage.'));
  }

  // Supabase remove() returns removed objects array; if empty when error is null, check carefully.
  void data;
}
