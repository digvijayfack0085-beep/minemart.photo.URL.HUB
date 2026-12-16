import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from '../hooks/useToast';

interface CopyUrlButtonProps {
  url: string;
  label?: string;
  copiedLabel?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
}

export function CopyUrlButton({
  url,
  label = 'Copy URL',
  copiedLabel = 'Copied',
  variant = 'primary',
  size = 'sm',
  className = '',
}: CopyUrlButtonProps) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      showToast('Direct Image URL copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Select the URL manually.', 'error');
    }
  };

  const sizeClasses =
    size === 'md' ? 'px-4 py-2 text-sm min-h-[40px]' : 'px-3 py-1.5 text-xs min-h-[34px]';

  const variantClasses = copied
    ? 'bg-emerald-600 text-white border border-emerald-600'
    : variant === 'primary'
    ? 'bg-slate-900 text-white border border-slate-900 hover:bg-slate-800'
    : variant === 'secondary'
    ? 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
    : 'bg-transparent text-slate-700 border border-transparent hover:bg-slate-100';

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${sizeClasses} ${variantClasses} ${className}`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
