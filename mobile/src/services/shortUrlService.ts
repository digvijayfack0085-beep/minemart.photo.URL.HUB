import type { ImageAsset } from '../types/media';
import { isSafeHttpUrl } from '../utils/format';
import { shortUrlBase } from './supabaseClient';

export interface ShortUrlInfo {
  isConfigured: boolean;
  url: string | null;
  reasonIfUnavailable: string | null;
}

export function getShortUrlForAsset(asset: Pick<ImageAsset, 'short_code'>): ShortUrlInfo {
  if (!shortUrlBase) {
    return {
      isConfigured: false,
      url: null,
      reasonIfUnavailable:
        'Custom short URL domain (EXPO_PUBLIC_SHORT_URL_BASE) is not configured yet.',
    };
  }

  if (!asset.short_code) {
    return {
      isConfigured: false,
      url: null,
      reasonIfUnavailable:
        'Short URL code is missing. Run migration 20261216000003_short_urls.sql on Supabase.',
    };
  }

  const candidate = `${shortUrlBase}/i/${encodeURIComponent(asset.short_code)}`;
  if (!isSafeHttpUrl(candidate)) {
    return {
      isConfigured: false,
      url: null,
      reasonIfUnavailable: 'Invalid short URL format.',
    };
  }

  return {
    isConfigured: true,
    url: candidate,
    reasonIfUnavailable: null,
  };
}
