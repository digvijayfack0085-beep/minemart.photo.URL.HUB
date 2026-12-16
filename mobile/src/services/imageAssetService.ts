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

const ASSET_SELECT_WITH_SHORT =
  'id, original_name, display_name, storage_path, public_url, short_code, mime_type, file_size, width, height, folder_id, uploaded_by, created_at, updated_at, folder:image_folders(id, name, slug)';

const ASSET_SELECT_LEGACY =
  'id, original_name, display_name, storage_path, public_url, mime_type, file_size, width, height, folder_id, uploaded_by, created_at, updated_at, folder:image_folders(id, name, slug)';

let shortCodeColumnSupported: boolean | null = null;

function isMissingShortCodeColumnError(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return msg.includes('short_code') && (msg.includes('does not exist') || error.code === '42703');
}

function normalizeAssetRow(row: unknown): ImageAsset {
  const record = row as Record<string, unknown>;
  const folderRaw = record.folder;
  const folder = Array.isArray(folderRaw) ? folderRaw[0] ?? null : folderRaw ?? null;
  return {
    ...(record as unknown as ImageAsset),
    folder: folder as ImageAsset['folder'],
  };
}

export async function createImageAsset(input: CreateImageAssetInput): Promise<ImageAsset> {
  const client = requireSupabase();
  const {
    data: { user },
  } = await client.auth.getUser();

  const insertPayload = {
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
  };

  let rawData: unknown = null;
  let error: { message?: string; code?: string } | null = null;

  if (shortCodeColumnSupported === false) {
    const res = await client
      .from('image_assets')
      .insert(insertPayload)
      .select(ASSET_SELECT_LEGACY)
      .single();
    rawData = res.data;
    error = res.error;
  } else {
    const res = await client
      .from('image_assets')
      .insert(insertPayload)
      .select(ASSET_SELECT_WITH_SHORT)
      .single();
    rawData = res.data;
    error = res.error;

    if (error && isMissingShortCodeColumnError(error)) {
      shortCodeColumnSupported = false;
      const retry = await client
        .from('image_assets')
        .insert(insertPayload)
        .select(ASSET_SELECT_LEGACY)
        .single();
      rawData = retry.data;
      error = retry.error;
    } else if (!error) {
      shortCodeColumnSupported = true;
    }
  }

  if (error || !rawData) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to save image metadata to database.'));
  }

  return normalizeAssetRow(rawData);
}

export async function queryImageAssets(params: ImageQueryParams): Promise<PaginatedImagesResult> {
  const client = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(60, params.pageSize ?? 24));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const runQuery = (useLegacy: boolean) => {
    let query = useLegacy
      ? client.from('image_assets').select(ASSET_SELECT_LEGACY, { count: 'exact' })
      : client.from('image_assets').select(ASSET_SELECT_WITH_SHORT, { count: 'exact' });

    if (params.folderId) {
      query = query.eq('folder_id', params.folderId);
    }

    if (params.format && params.format !== 'all') {
      query = query.eq('mime_type', params.format);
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

    return query.range(from, to);
  };

  let rawRows: unknown[] | null = null;
  let count: number | null = 0;
  let error: { message?: string; code?: string } | null = null;

  if (shortCodeColumnSupported === false) {
    const res = await runQuery(true);
    rawRows = res.data;
    count = res.count;
    error = res.error;
  } else {
    const res = await runQuery(false);
    rawRows = res.data;
    count = res.count;
    error = res.error;

    if (error && isMissingShortCodeColumnError(error)) {
      shortCodeColumnSupported = false;
      const retry = await runQuery(true);
      rawRows = retry.data;
      count = retry.count;
      error = retry.error;
    } else if (!error) {
      shortCodeColumnSupported = true;
    }
  }

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to load images.'));
  }

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items: (rawRows ?? []).map((row) => normalizeAssetRow(row)),
    totalCount,
    page,
    pageSize,
    totalPages,
    shortUrlsSupported: shortCodeColumnSupported !== false,
  };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const client = requireSupabase();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { data: sizeRows, count: totalImages, error: sizeError },
    { count: totalFolders, error: foldersError },
    { count: recentUploadsCount, error: recentCountError },
  ] = await Promise.all([
    client.from('image_assets').select('file_size', { count: 'exact' }),
    client.from('image_folders').select('id', { count: 'exact', head: true }),
    client
      .from('image_assets')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sevenDaysAgo),
  ]);

  let recentRows: unknown[] | null = null;
  let recentError: { message?: string; code?: string } | null = null;

  if (shortCodeColumnSupported === false) {
    const res = await client
      .from('image_assets')
      .select(ASSET_SELECT_LEGACY)
      .order('created_at', { ascending: false })
      .limit(8);
    recentRows = res.data;
    recentError = res.error;
  } else {
    const res = await client
      .from('image_assets')
      .select(ASSET_SELECT_WITH_SHORT)
      .order('created_at', { ascending: false })
      .limit(8);
    recentRows = res.data;
    recentError = res.error;

    if (recentError && isMissingShortCodeColumnError(recentError)) {
      shortCodeColumnSupported = false;
      const retry = await client
        .from('image_assets')
        .select(ASSET_SELECT_LEGACY)
        .order('created_at', { ascending: false })
        .limit(8);
      recentRows = retry.data;
      recentError = retry.error;
    } else if (!recentError) {
      shortCodeColumnSupported = true;
    }
  }

  if (sizeError) {
    throw new Error(getFriendlyErrorMessage(sizeError, 'Failed to fetch dashboard image stats.'));
  }
  if (foldersError) {
    throw new Error(getFriendlyErrorMessage(foldersError, 'Failed to fetch folder count.'));
  }
  if (recentCountError) {
    throw new Error(getFriendlyErrorMessage(recentCountError, 'Failed to fetch recent uploads count.'));
  }
  if (recentError) {
    throw new Error(getFriendlyErrorMessage(recentError, 'Failed to fetch recent images.'));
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
    recentImages: (recentRows ?? []).map((row) => normalizeAssetRow(row)),
  };
}

export async function renameImageDisplayName(
  assetId: string,
  newDisplayName: string
): Promise<ImageAsset> {
  const client = requireSupabase();
  const trimmed = newDisplayName.trim();

  if (!trimmed) {
    throw new Error('Image display name cannot be empty.');
  }
  if (trimmed.length > 160) {
    throw new Error('Image display name must be 160 characters or fewer.');
  }

  const res =
    shortCodeColumnSupported === false
      ? await client
          .from('image_assets')
          .update({ display_name: trimmed })
          .eq('id', assetId)
          .select(ASSET_SELECT_LEGACY)
          .single()
      : await client
          .from('image_assets')
          .update({ display_name: trimmed })
          .eq('id', assetId)
          .select(ASSET_SELECT_WITH_SHORT)
          .single();

  if (res.error || !res.data) {
    throw new Error(getFriendlyErrorMessage(res.error, 'Failed to rename image.'));
  }

  return normalizeAssetRow(res.data);
}

export async function moveImageToFolder(
  asset: ImageAsset,
  targetFolder: ImageFolder,
  relocateStorageFile = false
): Promise<ImageAsset> {
  const client = requireSupabase();

  if (!relocateStorageFile) {
    const res =
      shortCodeColumnSupported === false
        ? await client
            .from('image_assets')
            .update({ folder_id: targetFolder.id })
            .eq('id', asset.id)
            .select(ASSET_SELECT_LEGACY)
            .single()
        : await client
            .from('image_assets')
            .update({ folder_id: targetFolder.id })
            .eq('id', asset.id)
            .select(ASSET_SELECT_WITH_SHORT)
            .single();

    if (res.error || !res.data) {
      throw new Error(getFriendlyErrorMessage(res.error, 'Failed to move image to folder.'));
    }
    return normalizeAssetRow(res.data);
  }

  const newStoragePath = buildUniqueStoragePath(
    targetFolder.slug,
    asset.original_name,
    asset.mime_type
  );

  const newPublicUrl = await moveStorageObject(asset.storage_path, newStoragePath);

  const res =
    shortCodeColumnSupported === false
      ? await client
          .from('image_assets')
          .update({
            folder_id: targetFolder.id,
            storage_path: newStoragePath,
            public_url: newPublicUrl,
          })
          .eq('id', asset.id)
          .select(ASSET_SELECT_LEGACY)
          .single()
      : await client
          .from('image_assets')
          .update({
            folder_id: targetFolder.id,
            storage_path: newStoragePath,
            public_url: newPublicUrl,
          })
          .eq('id', asset.id)
          .select(ASSET_SELECT_WITH_SHORT)
          .single();

  if (res.error || !res.data) {
    try {
      await moveStorageObject(newStoragePath, asset.storage_path);
    } catch {
      // Surface database error
    }
    throw new Error(
      getFriendlyErrorMessage(res.error, 'Failed to update image record after moving storage file.')
    );
  }

  return normalizeAssetRow(res.data);
}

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
