import { Grid2X2, Lock, Eye, Plus } from 'lucide-react';
import { AppViewMode } from '../types/havyn';

interface MobileDockProps {
  viewMode: AppViewMode;
  onSelectStore: () => void;
  onPreviewFeatured: () => void;
  onSelectAccess: () => void;
  onOpenAdminPublish: () => void;
}

export function MobileDock({
  viewMode,
  onSelectStore,
  onPreviewFeatured,
  onSelectAccess,
  onOpenAdminPublish,
}: MobileDockProps) {
  const vaultAccent = viewMode === 'admin' || viewMode === 'hidden';

  return (
    <nav
      aria-label="Mobile quick dock"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-2 pt-1 pb-safe md:hidden"
    >
      <div
        className={`mx-auto grid h-12 max-w-sm grid-cols-3 items-center rounded-2xl border px-1 backdrop-blur-xl transition-colors duration-300 ${
          vaultAccent
            ? 'border-red-500/20 bg-white/80 shadow-[0_16px_42px_-16px_rgba(153,27,27,0.22)] dark:border-amber-400/22 dark:bg-[#160c0f]/82 dark:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.92)]'
            : 'border-slate-900/12 bg-white/80 shadow-[0_16px_42px_-16px_rgba(15,23,42,0.2)] dark:border-white/15 dark:bg-[#111115]/78 dark:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.9)]'
        }`}
      >
        <button
          type="button"
          onClick={onSelectStore}
          className={`flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors ${
            viewMode === 'store'
              ? 'text-slate-950 font-semibold dark:text-white'
              : 'text-slate-500 active:bg-slate-900/5 dark:text-zinc-400 dark:active:bg-white/10 dark:active:text-white'
          }`}
        >
          <Grid2X2 className="h-4 w-4" />
          <span>Store</span>
        </button>

        {viewMode === 'admin' ? (
          <button
            type="button"
            onClick={onOpenAdminPublish}
            className="flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium text-red-700 transition-colors active:bg-red-500/10 dark:text-amber-200 dark:active:bg-amber-500/15"
          >
            <Plus className="h-4 w-4" />
            <span>Publish</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onPreviewFeatured}
            className="flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium text-slate-600 transition-colors active:bg-slate-900/5 dark:text-zinc-300 dark:active:bg-white/10 dark:active:text-white"
          >
            <Eye className="h-4 w-4" />
            <span>Preview</span>
          </button>
        )}

        <button
          type="button"
          onClick={onSelectAccess}
          className={`flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors ${
            viewMode === 'hidden'
              ? 'text-red-700 font-semibold dark:text-amber-300'
              : 'text-slate-500 active:bg-slate-900/5 dark:text-zinc-400 dark:active:bg-white/10 dark:active:text-white'
          }`}
        >
          <Lock className="h-4 w-4" />
          <span>Access</span>
        </button>
      </div>
    </nav>
  );
}
