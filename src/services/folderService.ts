import type { ImageFolder } from '../types/media';
import { getFriendlyErrorMessage, sanitizeSlug } from '../utils/format';
import { requireSupabase } from './supabaseClient';

export async function listFolders(search?: string): Promise<ImageFolder[]> {
  const client = requireSupabase();

  let query = client
    .from('image_folders')
    .select('id, name, slug, parent_id, created_at, updated_at')
    .order('name', { ascending: true });

  if (search && search.trim()) {
    query = query.ilike('name', `%${search.trim()}%`);
  }

  const [{ data: folders, error: folderError }, { data: assetRows, error: assetError }] =
    await Promise.all([
      query,
      client.from('image_assets').select('folder_id'),
    ]);

  if (folderError) {
    throw new Error(getFriendlyErrorMessage(folderError, 'Failed to load folders.'));
  }
  if (assetError) {
    throw new Error(getFriendlyErrorMessage(assetError, 'Failed to load folder asset counts.'));
  }

  const counts = new Map<string, number>();
  for (const row of assetRows ?? []) {
    const fid = row.folder_id as string;
    counts.set(fid, (counts.get(fid) ?? 0) + 1);
  }

  return (folders ?? []).map((folder) => ({
    ...(folder as ImageFolder),
    image_count: counts.get(folder.id as string) ?? 0,
  }));
}

export async function createFolder(name: string, parentId: string | null = null): Promise<ImageFolder> {
  const client = requireSupabase();
  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error('Folder name cannot be empty.');
  }
  if (trimmedName.length > 80) {
    throw new Error('Folder name must be 80 characters or fewer.');
  }

  const slug = sanitizeSlug(trimmedName, 'folder');

  const { data, error } = await client
    .from('image_folders')
    .insert({
      name: trimmedName,
      slug,
      parent_id: parentId,
    })
    .select('id, name, slug, parent_id, created_at, updated_at')
    .single();

  if (error || !data) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to create folder.'));
  }

  return { ...(data as ImageFolder), image_count: 0 };
}

/**
 * Renames a folder in metadata only. Existing image storage paths and Direct URLs remain unchanged.
 */
export async function renameFolder(folderId: string, newName: string): Promise<ImageFolder> {
  const client = requireSupabase();
  const trimmedName = newName.trim();

  if (!trimmedName) {
    throw new Error('Folder name cannot be empty.');
  }
  if (trimmedName.length > 80) {
    throw new Error('Folder name must be 80 characters or fewer.');
  }

  const slug = sanitizeSlug(trimmedName, 'folder');

  const { data, error } = await client
    .from('image_folders')
    .update({
      name: trimmedName,
      slug,
    })
    .eq('id', folderId)
    .select('id, name, slug, parent_id, created_at, updated_at')
    .single();

  if (error || !data) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to rename folder.'));
  }

  return data as ImageFolder;
}

export async function deleteEmptyFolder(folderId: string): Promise<void> {
  const client = requireSupabase();

  const [
    { count: assetCount, error: assetCheckError },
    { count: childFolderCount, error: childCheckError },
  ] = await Promise.all([
    client
      .from('image_assets')
      .select('id', { count: 'exact', head: true })
      .eq('folder_id', folderId),
    client
      .from('image_folders')
      .select('id', { count: 'exact', head: true })
      .eq('parent_id', folderId),
  ]);

  if (assetCheckError) {
    throw new Error(getFriendlyErrorMessage(assetCheckError, 'Could not verify folder contents.'));
  }
  if (childCheckError) {
    throw new Error(getFriendlyErrorMessage(childCheckError, 'Could not verify subfolders.'));
  }

  if ((assetCount ?? 0) > 0) {
    throw new Error(
      `This folder still contains ${assetCount} image${assetCount === 1 ? '' : 's'}. Move or delete them before deleting the folder.`
    );
  }

  if ((childFolderCount ?? 0) > 0) {
    throw new Error('This folder still contains subfolders. Remove or empty subfolders first.');
  }

  const { error } = await client.from('image_folders').delete().eq('id', folderId);
  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to delete folder.'));
  }
}
