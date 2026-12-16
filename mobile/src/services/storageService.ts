import * as FileSystem from 'expo-file-system';
import type { SupportedMimeType } from '../types/media';
import {
  getFriendlyErrorMessage,
  isSafeHttpUrl,
  sanitizeSlug,
  stripFileExtension,
} from '../utils/format';
import { getExtensionForMime } from '../utils/imageValidation';
import {
  requireSupabase,
  STORAGE_BUCKET,
  supabaseAnonKey,
  supabaseUrl,
} from './supabaseClient';

export function buildUniqueStoragePath(
  folderSlug: string,
  originalFilename: string,
  mimeType: SupportedMimeType
): string {
  const safeFolder = sanitizeSlug(folderSlug, 'other-images');
  const safeStem = sanitizeSlug(stripFileExtension(originalFilename), 'image');
  const ext = getExtensionForMime(mimeType);
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);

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

export interface MobileUploadParams {
  fileUri: string;
  mimeType: SupportedMimeType;
  storagePath: string;
  onProgress?: (percent: number) => void;
  onTaskCreated?: (cancel: () => Promise<void>) => void;
}

export interface MobileUploadResult {
  storagePath: string;
  publicUrl: string;
}

export async function uploadMobileImageToStorage({
  fileUri,
  mimeType,
  storagePath,
  onProgress,
  onTaskCreated,
}: MobileUploadParams): Promise<MobileUploadResult> {
  const client = requireSupabase();
  const {
    data: { session },
    error: sessionError,
  } = await client.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error('Your administrator session has expired. Please sign in again.');
  }

  const encodedPath = storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const endpoint = `${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${encodedPath}`;

  const uploadTask = FileSystem.createUploadTask(
    endpoint,
    fileUri,
    {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: supabaseAnonKey,
        'Content-Type': mimeType,
        'x-upsert': 'false',
        'cache-control': 'public, max-age=31536000',
      },
    },
    (progressData) => {
      if (progressData.totalBytesExpectedToSend > 0) {
        const pct = Math.min(
          99,
          Math.round(
            (progressData.totalBytesSent / progressData.totalBytesExpectedToSend) * 100
          )
        );
        onProgress?.(pct);
      }
    }
  );

  onTaskCreated?.(() => uploadTask.cancelAsync());

  const response = await uploadTask.uploadAsync();
  if (!response) {
    throw new Error('Upload cancelled.');
  }

  if (response.status < 200 || response.status >= 300) {
    let serverMsg = '';
    try {
      const parsed = JSON.parse(response.body);
      serverMsg = parsed?.message || parsed?.error || '';
    } catch {
      serverMsg = response.body;
    }

    if (response.status === 401) {
      throw new Error('Your session expired during upload. Sign in again and retry.');
    }
    if (response.status === 403) {
      throw new Error(
        'Permission denied by Supabase Storage policy. Verify admin access and bucket RLS policies.'
      );
    }
    if (response.status === 413) {
      throw new Error('Image exceeds the Supabase Storage bucket size limit.');
    }
    throw new Error(serverMsg || `Storage upload failed (HTTP ${response.status}).`);
  }

  onProgress?.(100);
  const publicUrl = getPublicImageUrl(storagePath);
  return { storagePath, publicUrl };
}

export async function moveStorageObject(fromPath: string, toPath: string): Promise<string> {
  const client = requireSupabase();
  const { error } = await client.storage.from(STORAGE_BUCKET).move(fromPath, toPath);
  if (error) {
    throw new Error(
      getFriendlyErrorMessage(error, 'Failed to relocate image file in Supabase Storage.')
    );
  }
  return getPublicImageUrl(toPath);
}

export async function deleteStorageObject(storagePath: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.storage.from(STORAGE_BUCKET).remove([storagePath]);

  if (error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('not found') || lower.includes('404')) {
      return;
    }
    throw new Error(
      getFriendlyErrorMessage(error, 'Failed to remove file from Supabase Storage.')
    );
  }
}
