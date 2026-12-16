import { useEffect, useState } from 'react';
import {
  ExternalLink,
  FolderInput,
  ImageOff,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { ImageAsset } from '../types/media';
import {
  formatBytes,
  formatDateTime,
  formatMimeLabel,
  isSafeHttpUrl,
} from '../utils/format';
import { CopyUrlButton } from './CopyUrlButton';

interface ImagePreviewModalProps {
  asset: ImageAsset | null;
  onClose: () => void;
  onRename: (asset: ImageAsset) => void;
  onMove: (asset: ImageAsset) => void;
  onDelete: (asset: ImageAsset) => void;
}

export function ImagePreviewModal({
  asset,
  onClose,
  onRename,
  onMove,
  onDelete,
}: ImagePreviewModalProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [asset?.id]);

  useEffect(() => {
    if (!asset) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [asset, onClose]);

  if (!asset) return null;

  const safeUrl = isSafeHttpUrl(asset.public_url) ? asset.public_url : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Image Stage */}
        <div className="lg:flex-1 bg-slate-950 flex items-center justify-center min-h-[260px] max-h-[48vh] lg:max-h-[90vh] p-4 relative">
          {safeUrl && !imgError ? (
            <img
              src={safeUrl}
              alt={asset.display_name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="max-w-full max-h-full object-contain rounded"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
              <ImageOff className="w-8 h-8" />
              <p className="text-sm">Image preview could not be loaded.</p>
            </div>
          )}
        </div>

        {/* Right: Metadata & Direct URL Inspector */}
        <div className="w-full lg:w-[380px] shrink-0 flex flex-col border-t lg:border-t-0 lg:border-l border-slate-200 overflow-y-auto">
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200">
            <div className="min-w-0">
              <h2
                id="preview-modal-title"
                className="text-base font-semibold text-slate-900 break-words"
              >
                {asset.display_name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 truncate" title={asset.original_name}>
                {asset.original_name}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-5 flex-1">
            {/* Direct Public URL Block */}
            <div>
              <label
                htmlFor="direct-url-field"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Public Direct Image URL
              </label>
              <input
                id="direct-url-field"
                type="text"
                readOnly
                value={safeUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800 select-all focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="mt-2.5 flex items-center gap-2">
                {safeUrl ? (
                  <>
                    <CopyUrlButton url={safeUrl} size="md" variant="primary" className="flex-1" />
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open</span>
                    </a>
                  </>
                ) : null}
              </div>
            </div>

            {/* Metadata Details */}
            <dl className="divide-y divide-slate-100 border-t border-b border-slate-100 text-sm">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Folder</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {asset.folder?.name ?? 'Unassigned'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Format</dt>
                <dd className="font-mono text-xs font-medium text-slate-900">
                  {formatMimeLabel(asset.mime_type)}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Dimensions</dt>
                <dd className="font-mono text-xs text-slate-900 tabular-nums">
                  {asset.width && asset.height ? `${asset.width} × ${asset.height} px` : 'Unknown'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">File Size</dt>
                <dd className="font-mono text-xs text-slate-900 tabular-nums">
                  {formatBytes(asset.file_size)}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500">Uploaded</dt>
                <dd className="text-slate-900 text-right tabular-nums">
                  {formatDateTime(asset.created_at)}
                </dd>
              </div>
              <div className="py-2.5 flex flex-col gap-1">
                <dt className="text-slate-500">Storage Path</dt>
                <dd className="font-mono text-[11px] text-slate-700 break-all bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200">
                  {asset.storage_path}
                </dd>
              </div>
            </dl>
          </div>

          {/* Footer Management Actions */}
          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRename(asset)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Rename</span>
              </button>
              <button
                type="button"
                onClick={() => onMove(asset)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <FolderInput className="w-3.5 h-3.5" />
                <span>Move</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => onDelete(asset)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
