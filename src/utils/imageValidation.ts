import type { SupportedMimeType } from '../types/media';

export const ALLOWED_MIME_TYPES: readonly SupportedMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const DEFAULT_MAX_IMAGE_SIZE_MB = 10;

export function getMaxImageSizeBytes(): number {
  const raw = import.meta.env.VITE_MAX_IMAGE_SIZE_MB;
  const parsed = raw ? Number(raw) : DEFAULT_MAX_IMAGE_SIZE_MB;
  const mb = Number.isFinite(parsed) && parsed > 0 && parsed <= 100 ? parsed : DEFAULT_MAX_IMAGE_SIZE_MB;
  return Math.round(mb * 1024 * 1024);
}

export function getMaxImageSizeMbLabel(): number {
  return Math.round(getMaxImageSizeBytes() / (1024 * 1024));
}

export interface ValidatedImageInfo {
  mimeType: SupportedMimeType;
  width: number;
  height: number;
}

/**
 * Inspects file magic bytes so spoofed file extensions cannot bypass validation.
 */
async function detectMimeFromMagicBytes(file: File): Promise<SupportedMimeType | null> {
  const headerSlice = file.slice(0, 16);
  const buffer = await headerSlice.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WEBP: "RIFF" (bytes 0..3) + "WEBP" (bytes 8..11)
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

async function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          resolve({ width: img.naturalWidth, height: img.naturalHeight });
        } else {
          reject(new Error('Image has invalid dimensions.'));
        }
      };
      img.onerror = () => reject(new Error('File could not be decoded as a valid image.'));
      img.src = objectUrl;
    });
    return dimensions;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function validateImageFile(file: File): Promise<ValidatedImageInfo> {
  if (!file || file.size === 0) {
    throw new Error('The selected file is empty.');
  }

  const maxBytes = getMaxImageSizeBytes();
  if (file.size > maxBytes) {
    const maxMb = getMaxImageSizeMbLabel();
    throw new Error(`File exceeds the ${maxMb} MB per-image limit.`);
  }

  const detectedMime = await detectMimeFromMagicBytes(file);
  if (!detectedMime) {
    throw new Error('Unsupported or corrupted image file. Only valid JPG, JPEG, PNG, and WEBP images are allowed.');
  }

  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type as SupportedMimeType)) {
    throw new Error(`Unsupported file format (${file.type}). Allowed formats: JPG, JPEG, PNG, WEBP.`);
  }

  const { width, height } = await readImageDimensions(file);

  return {
    mimeType: detectedMime,
    width,
    height,
  };
}

export function getExtensionForMime(mimeType: SupportedMimeType): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
  }
}
