export type SupportedMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ImageFolder {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  image_count?: number;
}

export interface ImageAsset {
  id: string;
  original_name: string;
  display_name: string;
  storage_path: string;
  public_url: string;
  mime_type: SupportedMimeType;
  file_size: number;
  width: number | null;
  height: number | null;
  folder_id: string;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
  folder?: Pick<ImageFolder, 'id' | 'name' | 'slug'> | null;
}

export interface DashboardStats {
  totalImages: number;
  totalStorageBytes: number;
  totalFolders: number;
  recentUploadsCount: number;
  recentImages: ImageAsset[];
}

export type ImageSortOption =
  | 'newest'
  | 'oldest'
  | 'name_asc'
  | 'name_desc'
  | 'largest'
  | 'smallest';

export type DateFilterOption = 'all' | 'today' | '7d' | '30d';

export type FormatFilterOption = 'all' | SupportedMimeType;

export interface ImageQueryParams {
  search?: string;
  folderId?: string | null;
  format?: FormatFilterOption;
  dateFilter?: DateFilterOption;
  sort?: ImageSortOption;
  page?: number;
  pageSize?: number;
}

export interface PaginatedImagesResult {
  items: ImageAsset[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type UploadQueueItemStatus =
  | 'queued'
  | 'validating'
  | 'uploading'
  | 'saving_metadata'
  | 'success'
  | 'error'
  | 'cancelled';

export interface UploadQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  displayName: string;
  folderId: string;
  status: UploadQueueItemStatus;
  progress: number;
  error: string | null;
  mimeType: SupportedMimeType | null;
  width: number | null;
  height: number | null;
  uploadedStoragePath: string | null;
  uploadedPublicUrl: string | null;
  metadataSaved: boolean;
  savedAsset: ImageAsset | null;
}
