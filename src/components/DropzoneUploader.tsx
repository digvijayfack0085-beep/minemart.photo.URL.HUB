import React, { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { getMaxImageSizeMbLabel } from '../utils/imageValidation';

interface DropzoneUploaderProps {
  disabled?: boolean;
  onFilesSelected: (files: FileList) => void;
}

export function DropzoneUploader({ disabled = false, onFilesSelected }: DropzoneUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const maxMb = getMaxImageSizeMbLabel();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Select or drag and drop images to upload"
      className={`border-2 border-dashed rounded-xl p-8 sm:p-10 text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
        disabled
          ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
          : isDragging
          ? 'border-blue-600 bg-blue-50/50'
          : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/60'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        disabled={disabled}
        onChange={handleInputChange}
        className="hidden"
      />
      <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 mb-4">
        <UploadCloud className="w-6 h-6" />
      </div>
      <h2 className="text-base font-semibold text-slate-900">
        Drag and drop images here, or click to browse
      </h2>
      <p className="mt-1.5 text-sm text-slate-500">
        Select one or multiple images. Supported formats: JPG, JPEG, PNG, WEBP · Max {maxMb} MB per image
      </p>
      <div className="mt-4">
        <span className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors">
          Choose Images
        </span>
      </div>
    </div>
  );
}
