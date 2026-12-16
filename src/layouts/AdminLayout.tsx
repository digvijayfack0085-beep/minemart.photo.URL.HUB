import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Folder,
  FolderOpen,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFolders } from '../hooks/useFolders';
import { useToast } from '../hooks/useToast';

interface AdminLayoutProps {
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}

export function AdminLayout({ title, breadcrumb, children }: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { folders } = useFolders(true);
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = async () => {
    try {
      await logout();
      showToast('Signed out of MineMart Image Hub.', 'info');
      navigate('/login', { replace: true });
    } catch {
      showToast('Could not sign out cleanly. Please refresh and try again.', 'error');
    }
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/upload', label: 'Upload Images', icon: UploadCloud },
    { to: '/images', label: 'My Images', icon: Images },
    { to: '/folders', label: 'Folders', icon: FolderOpen },
  ];

  const activeFolderParam = new URLSearchParams(location.search).get('folder');

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <Link
          to="/dashboard"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-slate-900 text-white font-display font-bold text-sm flex items-center justify-center">
            M
          </span>
          <span className="font-display font-bold text-slate-900 tracking-tight text-base">
            MineMart Image Hub
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label="Main navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive && !activeFolderParam
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Quick Folders List */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">MineMart Images</span>
            <Link
              to="/folders"
              onClick={() => setMobileMenuOpen(false)}
              className="text-xs text-blue-600 hover:underline"
            >
              Manage
            </Link>
          </div>
          <div className="space-y-0.5">
            {folders.slice(0, 10).map((folder) => {
              const isSelected =
                location.pathname === '/images' && activeFolderParam === folder.id;
              return (
                <Link
                  key={folder.id}
                  to={`/images?folder=${folder.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isSelected
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Folder className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">
                    {folder.image_count ?? 0}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Admin Profile & Logout */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70 shrink-0">
        <div className="px-2 py-1.5 mb-1">
          <p className="text-xs text-slate-500">Administrator</p>
          <p className="text-xs font-medium text-slate-900 truncate" title={user?.email ?? ''}>
            {user?.email ?? 'Admin'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-white hover:text-red-600 border border-transparent hover:border-slate-200 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/50"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {breadcrumb ? (
                <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              ) : null}
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload Images</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
