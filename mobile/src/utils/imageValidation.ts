import * as FileSystem from 'expo-file-system';
import type { PickedMobileImage, SupportedMimeType } from '../types/media';

export const ALLOWED_MIME_TYPES: readonly SupportedMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const DEFAULT_MAX_IMAGE_SIZE_MB = 10;

export function getMaxImageSizeBytes(): number {
  const raw = process.env.EXPO_PUBLIC_MAX_IMAGE_SIZE_MB;
  const parsed = raw ? Number(raw) : DEFAULT_MAX_IMAGE_SIZE_MB;
  const mb =
    Number.isFinite(parsed) && parsed > 0 && parsed <= 100
      ? parsed
      : DEFAULT_MAX_IMAGE_SIZE_MB;
  return Math.round(mb * 1024 * 1024);
}

export function getMaxImageSizeMbLabel(): number {
  return Math.round(getMaxImageSizeBytes() / (1024 * 1024));
}

function base64ToBytes(base64: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const cleaned = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const out: number[] = [];

  for (let i = 0; i < cleaned.length; i += 4) {
    const c1 = alphabet.indexOf(cleaned[i]);
    const c2 = alphabet.indexOf(cleaned[i + 1]);
    const c3 = cleaned[i + 2] === '=' ? -1 : alphabet.indexOf(cleaned[i + 2]);
    const c4 = cleaned[i + 3] === '=' ? -1 : alphabet.indexOf(cleaned[i + 3]);

    if (c1 < 0 || c2 < 0) break;
    out.push((c1 << 2) | (c2 >> 4));
    if (c3 >= 0) out.push(((c2 & 15) << 4) | (c3 >> 2));
    if (c4 >= 0) out.push(((c3 & 3) << 6) | c4);
  }

  return new Uint8Array(out);
}

function detectMimeFromHeaderBytes(bytes: Uint8Array): SupportedMimeType | null {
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

  // WEBP: RIFF....WEBP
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

function inferMimeFromFilename(name: string): SupportedMimeType | null {
  const lower = name.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

export interface ValidatedMobileImage {
  mimeType: SupportedMimeType;
  fileSize: number;
  width: number | null;
  height: number | null;
}

export async function validateMobileImage(
  picked: PickedMobileImage
): Promise<ValidatedMobileImage> {
  const info = await FileSystem.getInfoAsync(picked.uri);
  if (!info.exists) {
    throw new Error('Selected image file could not be read from device storage.');
  }

  const fileSize =
    typeof info.size === 'number' && info.size > 0
      ? info.size
      : picked.fileSize ?? 0;

  if (fileSize <= 0) {
    throw new Error('The selected image file is empty.');
  }

  const maxBytes = getMaxImageSizeBytes();
  if (fileSize > maxBytes) {
    throw new Error(`Image exceeds the ${getMaxImageSizeMbLabel()} MB per-image limit.`);
  }

  let detectedMime: SupportedMimeType | null = null;
  try {
    const headerBase64 = await FileSystem.readAsStringAsync(picked.uri, {
      encoding: FileSystem.EncodingType.Base64,
      position: 0,
      length: 16,
    });
    const bytes = base64ToBytes(headerBase64);
    detectedMime = detectMimeFromHeaderBytes(bytes);
  } catch {
    // Fallback to picker MIME + filename extension if partial read isn't supported on a platform URI
    detectedMime = null;
  }

  const declaredMime =
    picked.mimeType === 'image/jpg'
      ? 'image/jpeg'
      : ALLOWED_MIME_TYPES.includes(picked.mimeType as SupportedMimeType)
      ? (picked.mimeType as SupportedMimeType)
      : null;

  const fallbackMime = declaredMime ?? inferMimeFromFilename(picked.fileName);
  const finalMime = detectedMime ?? fallbackMime;

  if (!finalMime) {
    throw new Error(
      'Unsupported image format. Only JPG, JPEG, PNG, and WEBP images are allowed.'
    );
  }

  if (picked.mimeType && picked.mimeType !== 'image/jpg' && !declaredMime) {
    throw new Error(
      `Unsupported image format (${picked.mimeType}). Allowed formats: JPG, JPEG, PNG, WEBP.`
    );
  }

  return {
    mimeType: finalMime,
    fileSize,
    width: picked.width ?? null,
    height: picked.height ?? null,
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
