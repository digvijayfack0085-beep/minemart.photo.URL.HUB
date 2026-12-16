import { useState } from 'react';
import {
  ExternalLink,
  FolderInput,
  ImageOff,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { ImageAsset } from '../types/media';
import {
  formatBytes,
  formatDate,
  formatMimeLabel,
  isSafeHttpUrl,
} from '../utils/format';
import { CopyUrlButton } from './CopyUrlButton';

interface ImageItemActions {
  onPreview: (asset: ImageAsset) => void;
  onRename: (asset: ImageAsset) => void;
  onMove: (asset: ImageAsset) => void;
  onDelete: (asset: ImageAsset) => void;
}

export function ImageCard({
  asset,
  onPreview,
  onRename,
  onMove,
  onDelete,
}: ImageItemActions & { asset: ImageAsset }) {
  const [imgError, setImgError] = useState(false);
  const safeUrl = isSafeHttpUrl(asset.public_url) ? asset.public_url : '';

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-colors hover:border-slate-300">
      <button
        type="button"
        onClick={() => onPreview(asset)}
        className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
      >
        {safeUrl && !imgError ? (
          <img
            src={safeUrl}
            alt={asset.display_name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-400 p-4">
            <ImageOff className="w-6 h-6" />
            <span className="text-xs text-center text-slate-500 truncate max-w-full">
              Preview unavailable
            </span>
          </div>
        )}
      </button>

      <div className="p-3.5 flex-1 flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => onPreview(asset)}
            className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors text-left truncate block w-full"
            title={asset.display_name}
          >
            {asset.display_name}
          </button>
          <p className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
            <span>{formatMimeLabel(asset.mime_type)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatBytes(asset.file_size)}</span>
            {asset.folder?.name ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[140px]">{asset.folder.name}</span>
              </>
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {formatDate(asset.created_at)}
            {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''}
          </p>
        </div>

        <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          {safeUrl ? <CopyUrlButton url={safeUrl} size="sm" variant="primary" /> : null}

          <div className="flex items-center gap-1">
            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open direct image URL in new tab"
                aria-label={`Open ${asset.display_name} in new tab`}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => onRename(asset)}
              title="Rename display name"
              aria-label={`Rename ${asset.display_name}`}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onMove(asset)}
              title="Move to folder"
              aria-label={`Move ${asset.display_name} to folder`}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <FolderInput className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(asset)}
              title="Delete image"
              aria-label={`Delete ${asset.display_name}`}
              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ImageListRow({
  asset,
  onPreview,
  onRename,
  onMove,
  onDelete,
}: ImageItemActions & { asset: ImageAsset }) {
  const [imgError, setImgError] = useState(false);
  const safeUrl = isSafeHttpUrl(asset.public_url) ? asset.public_url : '';

  return (
    <tr className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50/70 transition-colors">
      <td className="py-2.5 px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onPreview(asset)}
            className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center"
          >
            {safeUrl && !imgError ? (
              <img
                src={safeUrl}
                alt={asset.display_name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageOff className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onPreview(asset)}
              className="text-sm font-medium text-slate-900 hover:text-blue-600 truncate block max-w-[240px] sm:max-w-[320px] text-left"
            >
              {asset.display_name}
            </button>
            <p className="text-xs text-slate-500 truncate max-w-[240px] sm:max-w-[320px]">
              {asset.original_name}
            </p>
          </div>
        </div>
      </td>
      <td className="py-2.5 px-4 text-sm text-slate-600 whitespace-nowrap">
        {asset.folder?.name ?? 'Unassigned'}
      </td>
      <td className="py-2.5 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
        {formatMimeLabel(asset.mime_type)}
      </td>
      <td className="py-2.5 px-4 text-sm text-slate-600 whitespace-nowrap text-right tabular-nums">
        {formatBytes(asset.file_size)}
      </td>
      <td className="py-2.5 px-4 text-sm text-slate-500 whitespace-nowrap tabular-nums">
        {formatDate(asset.created_at)}
      </td>
      <td className="py-2.5 px-4">
        <div className="flex items-center justify-end gap-1.5">
          {safeUrl ? <CopyUrlButton url={safeUrl} size="sm" variant="secondary" /> : null}
          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open image in new tab"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => onRename(asset)}
            title="Rename"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(asset)}
            title="Move to folder"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <FolderInput className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(asset)}
            title="Delete"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}
