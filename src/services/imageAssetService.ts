import type {
  DashboardStats,
  ImageAsset,
  ImageFolder,
  ImageQueryParams,
  PaginatedImagesResult,
  SupportedMimeType,
} from '../types/media';
import { getFriendlyErrorMessage } from '../utils/format';
import {
  buildUniqueStoragePath,
  deleteStorageObject,
  moveStorageObject,
} from './storageService';
import { requireSupabase } from './supabaseClient';

export interface CreateImageAssetInput {
  originalName: string;
  displayName: string;
  storagePath: string;
  publicUrl: string;
  mimeType: SupportedMimeType;
  fileSize: number;
  width: number | null;
  height: number | null;
  folderId: string;
}

const ASSET_SELECT = `
  id,
  original_name,
  display_name,
  storage_path,
  public_url,
  mime_type,
  file_size,
  width,
  height,
  folder_id,
  uploaded_by,
  created_at,
  updated_at,
  folder:image_folders (
    id,
    name,
    slug
  )
`;

function normalizeAssetRow(row: Record<string, unknown>): ImageAsset {
  const folderRaw = row.folder;
  const folder = Array.isArray(folderRaw) ? folderRaw[0] ?? null : folderRaw ?? null;
  return {
    ...(row as unknown as ImageAsset),
    folder: folder as ImageAsset['folder'],
  };
}

export async function createImageAsset(input: CreateImageAssetInput): Promise<ImageAsset> {
  const client = requireSupabase();
  const {
    data: { user },
  } = await client.auth.getUser();

  const { data, error } = await client
    .from('image_assets')
    .insert({
      original_name: input.originalName,
      display_name: input.displayName.trim() || input.originalName,
      storage_path: input.storagePath,
      public_url: input.publicUrl,
      mime_type: input.mimeType,
      file_size: input.fileSize,
      width: input.width,
      height: input.height,
      folder_id: input.folderId,
      uploaded_by: user?.id ?? null,
    })
    .select(ASSET_SELECT)
    .single();

  if (error || !data) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to save image metadata to database.'));
  }

  return normalizeAssetRow(data as Record<string, unknown>);
}

export async function queryImageAssets(params: ImageQueryParams): Promise<PaginatedImagesResult> {
  const client = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(60, params.pageSize ?? 24));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client.from('image_assets').select(ASSET_SELECT, { count: 'exact' });

  if (params.folderId) {
    query = query.eq('folder_id', params.folderId);
  }

  if (params.format && params.format !== 'all') {
    query = query.eq('mime_type', params.format);
  }

  if (params.dateFilter && params.dateFilter !== 'all') {
    const now = new Date();
    let cutoff: Date;
    if (params.dateFilter === 'today') {
      cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (params.dateFilter === '7d') {
      cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else {
      cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    query = query.gte('created_at', cutoff.toISOString());
  }

  if (params.search && params.search.trim()) {
    const term = params.search.trim().replace(/[,%()]/g, ' ');
    query = query.or(
      `display_name.ilike.%${term}%,original_name.ilike.%${term}%,storage_path.ilike.%${term}%`
    );
  }

  switch (params.sort ?? 'newest') {
    case 'oldest':
      query = query.order('created_at', { ascending: true });
      break;
    case 'name_asc':
      query = query.order('display_name', { ascending: true });
      break;
    case 'name_desc':
      query = query.order('display_name', { ascending: false });
      break;
    case 'largest':
      query = query.order('file_size', { ascending: false });
      break;
    case 'smallest':
      query = query.order('file_size', { ascending: true });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to load images.'));
  }

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items: (data ?? []).map((row) => normalizeAssetRow(row as Record<string, unknown>)),
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const client = requireSupabase();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { data: sizeRows, count: totalImages, error: sizeError },
    { count: totalFolders, error: foldersError },
    { count: recentUploadsCount, error: recentCountError },
    { data: recentRows, error: recentRowsError },
  ] = await Promise.all([
    client.from('image_assets').select('file_size', { count: 'exact' }),
    client.from('image_folders').select('id', { count: 'exact', head: true }),
    client
      .from('image_assets')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sevenDaysAgo),
    client
      .from('image_assets')
      .select(ASSET_SELECT)
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  if (sizeError) {
    throw new Error(getFriendlyErrorMessage(sizeError, 'Failed to fetch dashboard image stats.'));
  }
  if (foldersError) {
    throw new Error(getFriendlyErrorMessage(foldersError, 'Failed to fetch folder count.'));
  }
  if (recentCountError) {
    throw new Error(getFriendlyErrorMessage(recentCountError, 'Failed to fetch recent uploads count.'));
  }
  if (recentRowsError) {
    throw new Error(getFriendlyErrorMessage(recentRowsError, 'Failed to fetch recent images.'));
  }

  const totalStorageBytes = (sizeRows ?? []).reduce(
    (sum, row) => sum + Number((row as { file_size: number }).file_size || 0),
    0
  );

  return {
    totalImages: totalImages ?? 0,
    totalStorageBytes,
    totalFolders: totalFolders ?? 0,
    recentUploadsCount: recentUploadsCount ?? 0,
    recentImages: (recentRows ?? []).map((row) => normalizeAssetRow(row as Record<string, unknown>)),
  };
}

/**
 * Updates display_name only. Storage path and Direct Image URL never change.
 */
export async function renameImageDisplayName(assetId: string, newDisplayName: string): Promise<ImageAsset> {
  const client = requireSupabase();
  const trimmed = newDisplayName.trim();

  if (!trimmed) {
    throw new Error('Image display name cannot be empty.');
  }
  if (trimmed.length > 160) {
    throw new Error('Image display name must be 160 characters or fewer.');
  }

  const { data, error } = await client
    .from('image_assets')
    .update({ display_name: trimmed })
    .eq('id', assetId)
    .select(ASSET_SELECT)
    .single();

  if (error || !data) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to rename image.'));
  }

  return normalizeAssetRow(data as Record<string, unknown>);
}

/**
 * Moves an image to another folder.
 * By default (`relocateStorageFile = false`), only folder_id is updated so existing Direct Image URLs stay intact.
 * When `relocateStorageFile = true`, the Storage object is moved and the Direct Image URL updates.
 */
export async function moveImageToFolder(
  asset: ImageAsset,
  targetFolder: ImageFolder,
  relocateStorageFile = false
): Promise<ImageAsset> {
  const client = requireSupabase();

  if (!relocateStorageFile) {
    const { data, error } = await client
      .from('image_assets')
      .update({ folder_id: targetFolder.id })
      .eq('id', asset.id)
      .select(ASSET_SELECT)
      .single();

    if (error || !data) {
      throw new Error(getFriendlyErrorMessage(error, 'Failed to move image to folder.'));
    }
    return normalizeAssetRow(data as Record<string, unknown>);
  }

  const newStoragePath = buildUniqueStoragePath(
    targetFolder.slug,
    asset.original_name,
    asset.mime_type
  );

  const newPublicUrl = await moveStorageObject(asset.storage_path, newStoragePath);

  const { data, error } = await client
    .from('image_assets')
    .update({
      folder_id: targetFolder.id,
      storage_path: newStoragePath,
      public_url: newPublicUrl,
    })
    .eq('id', asset.id)
    .select(ASSET_SELECT)
    .single();

  if (error || !data) {
    // Attempt rollback of storage move so DB and storage stay consistent
    try {
      await moveStorageObject(newStoragePath, asset.storage_path);
    } catch {
      // Rollback failed; surface database error
    }
    throw new Error(
      getFriendlyErrorMessage(error, 'Failed to update image record after moving storage file.')
    );
  }

  return normalizeAssetRow(data as Record<string, unknown>);
}

/**
 * Safely deletes an image:
 * 1. Delete from Supabase Storage first.
 * 2. Only if Storage deletion succeeds, delete metadata from image_assets.
 */
export async function deleteImageAssetSafely(asset: ImageAsset): Promise<void> {
  await deleteStorageObject(asset.storage_path);

  const client = requireSupabase();
  const { error } = await client.from('image_assets').delete().eq('id', asset.id);

  if (error) {
    throw new Error(
      getFriendlyErrorMessage(
        error,
        'File was removed from storage, but deleting the metadata record failed. Retry deleting.'
      )
    );
  }
}
