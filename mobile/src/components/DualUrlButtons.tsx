import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useToast } from '../hooks/useToast';
import { getShortUrlForAsset } from '../services/shortUrlService';
import { useTheme } from '../theme/ThemeContext';
import type { ImageAsset } from '../types/media';

interface DualUrlButtonsProps {
  asset: Pick<ImageAsset, 'public_url' | 'short_code'>;
  compact?: boolean;
}

export function DualUrlButtons({ asset, compact = false }: DualUrlButtonsProps) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [copiedType, setCopiedType] = useState<'original' | 'short' | null>(null);

  const shortInfo = getShortUrlForAsset(asset);

  const copyOriginal = async () => {
    try {
      await Clipboard.setStringAsync(asset.public_url);
      setCopiedType('original');
      showToast('Original Supabase URL copied to clipboard.');
      setTimeout(() => setCopiedType((c) => (c === 'original' ? null : c)), 1800);
    } catch {
      showToast('Failed to copy Original URL.', 'error');
    }
  };

  const copyShort = async () => {
    if (!shortInfo.isConfigured || !shortInfo.url) {
      showToast(
        shortInfo.reasonIfUnavailable ?? 'Short URL is not configured yet.',
        'info'
      );
      return;
    }

    try {
      await Clipboard.setStringAsync(shortInfo.url);
      setCopiedType('short');
      showToast('Short URL copied to clipboard.');
      setTimeout(() => setCopiedType((c) => (c === 'short' ? null : c)), 1800);
    } catch {
      showToast('Failed to copy Short URL.', 'error');
    }
  };

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => void copyOriginal()}
        style={[
          styles.button,
          compact && styles.buttonCompact,
          {
            backgroundColor:
              copiedType === 'original' ? colors.success : colors.primaryButton,
          },
        ]}
      >
        <Ionicons
          name={copiedType === 'original' ? 'checkmark' : 'copy-outline'}
          size={compact ? 13 : 15}
          color={copiedType === 'original' ? '#FFFFFF' : colors.primaryButtonText}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.buttonText,
            compact && styles.buttonTextCompact,
            {
              color:
                copiedType === 'original' ? '#FFFFFF' : colors.primaryButtonText,
            },
          ]}
        >
          {copiedType === 'original'
            ? 'Copied'
            : compact
            ? 'Original URL'
            : 'Copy Original URL'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => void copyShort()}
        style={[
          styles.button,
          compact && styles.buttonCompact,
          {
            backgroundColor:
              copiedType === 'short' ? colors.success : colors.surfaceSecondary,
            borderWidth: 1,
            borderColor:
              copiedType === 'short' ? colors.success : colors.border,
          },
        ]}
      >
        <Ionicons
          name={copiedType === 'short' ? 'checkmark' : 'link-outline'}
          size={compact ? 13 : 15}
          color={
            copiedType === 'short'
              ? '#FFFFFF'
              : shortInfo.isConfigured
              ? colors.textPrimary
              : colors.textMuted
          }
        />
        <Text
          numberOfLines={1}
          style={[
            styles.buttonText,
            compact && styles.buttonTextCompact,
            {
              color:
                copiedType === 'short'
                  ? '#FFFFFF'
                  : shortInfo.isConfigured
                  ? colors.textPrimary
                  : colors.textMuted,
            },
          ]}
        >
          {copiedType === 'short'
            ? 'Copied'
            : compact
            ? 'Short URL'
            : 'Copy Short URL'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  rowCompact: {
    gap: 6,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  buttonCompact: {
    minHeight: 34,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  buttonTextCompact: {
    fontSize: 11,
  },
});
