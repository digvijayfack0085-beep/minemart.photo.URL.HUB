import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CreateFolderModal,
  DeleteFolderModal,
  RenameFolderModal,
} from '../components/FolderModals';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';
import { AdminLayout } from '../layouts/AdminLayout';
import type { ImageFolder } from '../types/media';
import { formatDate } from '../utils/format';

export function FoldersPage() {
  const { folders, isLoading, error, refreshFolders } = useFolders(true);
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<ImageFolder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ImageFolder | null>(null);

  const folderMap = useMemo(() => {
    const map = new Map<string, ImageFolder>();
    folders.forEach((f) => map.set(f.id, f));
    return map;
  }, [folders]);

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter(
      (f) => f.name.toLowerCase().includes(q) || f.slug.toLowerCase().includes(q)
    );
  }, [folders, searchQuery]);

  return (
    <AdminLayout title="Folders" breadcrumb="MineMart Images">
      <div className="space-y-5">
        {/* Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search folders..."
              aria-label="Search folders"
              className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create Folder</span>
          </button>
        </div>

        {error ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshFolders()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-100"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : null}

        {/* Folder Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 animate-pulse"
              >
                <div className="h-5 bg-slate-100 rounded w-1/2" />
                <div className="h-3 bg-slate-100 rounded w-1/3" />
                <div className="h-9 bg-slate-100 rounded w-full mt-2" />
              </div>
            ))}
          </div>
        ) : filteredFolders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <FolderOpen className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-900">
              {searchQuery ? 'No matching folders' : 'No folders yet'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {searchQuery
                ? 'Try a different folder search term.'
                : 'Create your first folder to organize MineMart product and banner imagery.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFolders.map((folder) => {
              const parent = folder.parent_id ? folderMap.get(folder.parent_id) : null;
              const count = folder.image_count ?? 0;

              return (
                <article
                  key={folder.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                        <Folder className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/images?folder=${folder.id}`}
                          className="text-base font-semibold text-slate-900 hover:text-blue-600 transition-colors block truncate"
                        >
                          {folder.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {count} {count === 1 ? 'image' : 'images'}
                          {parent ? ` · Inside ${parent.name}` : ''}
                        </p>
                        <p className="mt-0.5 text-[11px] font-mono text-slate-400 truncate">
                          /{folder.slug} · Updated {formatDate(folder.updated_at)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Link
                      to={`/images?folder=${folder.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Open Folder</span>
                    </Link>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setRenameTarget(folder)}
                        title="Rename folder"
                        aria-label={`Rename ${folder.name}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(folder)}
                        title={
                          count > 0
                            ? 'Folder must be empty before deleting'
                            : 'Delete empty folder'
                        }
                        aria-label={`Delete ${folder.name}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <CreateFolderModal
        isOpen={createOpen}
        folders={folders}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          showToast(`Folder "${created.name}" created.`);
          void refreshFolders();
        }}
      />
      <RenameFolderModal
        folder={renameTarget}
        onClose={() => setRenameTarget(null)}
        onRenamed={(updated) => {
          showToast(`Folder renamed to "${updated.name}".`);
          void refreshFolders();
        }}
      />
      <DeleteFolderModal
        folder={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={() => {
          showToast('Empty folder deleted.');
          void refreshFolders();
        }}
      />
    </AdminLayout>
  );
}
