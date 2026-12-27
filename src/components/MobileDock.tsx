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
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-2.5 pt-1 pb-safe md:hidden"
    >
      <div
        className={`mx-auto grid h-12 max-w-sm grid-cols-3 items-center rounded-2xl border px-1 shadow-sm backdrop-blur-xl transition-colors duration-300 ${
          vaultAccent
            ? 'border-red-500/18 bg-white/88 dark:border-amber-400/20 dark:bg-[#1C1C1E]/90'
            : 'border-black/[0.06] bg-white/85 dark:border-white/[0.08] dark:bg-[#1C1C1E]/85'
        }`}
      >
        <button
          type="button"
          onClick={onSelectStore}
          className={`flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-colors ${
            viewMode === 'store'
              ? 'font-semibold text-[#0071E3] dark:text-[#0A84FF]'
              : 'text-[#6E6E73] active:bg-black/5 dark:text-[#86868B] dark:active:bg-white/10'
          }`}
        >
          <Grid2X2 className="h-4 w-4" />
          <span>Store</span>
        </button>

        {viewMode === 'admin' ? (
          <button
            type="button"
            onClick={onOpenAdminPublish}
            className="flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium text-red-600 transition-colors active:bg-red-500/10 dark:text-amber-300 dark:active:bg-amber-500/15"
          >
            <Plus className="h-4 w-4" />
            <span>Publish</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onPreviewFeatured}
            className="flex h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium text-[#6E6E73] transition-colors active:bg-black/5 dark:text-[#86868B] dark:active:bg-white/10"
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
              ? 'font-semibold text-[#0071E3] dark:text-[#0A84FF]'
              : 'text-[#6E6E73] active:bg-black/5 dark:text-[#86868B] dark:active:bg-white/10'
          }`}
        >
          <Lock className="h-4 w-4" />
          <span>Access</span>
        </button>
      </div>
    </nav>
  );
}
