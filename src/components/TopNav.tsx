import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Instagram, Sun, Moon, ArrowUpRight } from 'lucide-react';
import { AppViewMode } from '../types/havyn';

interface TopNavProps {
  viewMode: AppViewMode;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onTriggerAdminModal: () => void;
  onChangeView: (view: 'store' | 'hidden') => void;
}

export function TopNav({
  viewMode,
  theme,
  onToggleTheme,
  onTriggerAdminModal,
  onChangeView,
}: TopNavProps) {
  const tapTimestampsRef = useRef<number[]>([]);
  const [tapPulse, setTapPulse] = useState(0);
  const vaultAccent = viewMode === 'admin' || viewMode === 'hidden';

  const handleLogoTap = () => {
    if (viewMode === 'admin') {
      tapTimestampsRef.current = [];
      setTapPulse((prev) => prev + 1);
      onTriggerAdminModal();
      return;
    }

    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 800);
    recent.push(now);
    tapTimestampsRef.current = recent;
    setTapPulse((prev) => prev + 1);

    if (recent.length >= 3) {
      tapTimestampsRef.current = [];
      onTriggerAdminModal();
    }
  };

  return (
    <header className="sticky top-0 z-40 px-3 pt-2 sm:px-6 sm:pt-4">
      <div
        className={`mx-auto flex h-12 max-w-6xl items-center justify-between gap-4 rounded-2xl border px-3 backdrop-blur-xl transition-all duration-300 sm:h-14 sm:px-5 ${
          vaultAccent
            ? 'border-red-500/20 bg-white/80 shadow-[0_14px_40px_-20px_rgba(153,27,27,0.18)] dark:border-amber-400/22 dark:bg-[#160c0f]/80 dark:shadow-[0_18px_46px_-20px_rgba(0,0,0,0.9)]'
            : 'border-slate-900/12 bg-white/80 shadow-[0_14px_40px_-20px_rgba(15,23,42,0.16)] dark:border-white/15 dark:bg-[#111115]/78 dark:shadow-[0_18px_46px_-20px_rgba(0,0,0,0.88)]'
        }`}
      >
        {/* Left: Monogram H badge (ONLY stealth triple-tap trigger for Master Admin) + Havyn wordmark */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <motion.button
            type="button"
            onClick={handleLogoTap}
            whileTap={{ scale: 0.92 }}
            aria-label="Havyn emblem"
            className={`relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border text-sm font-bold tracking-tight transition-colors ${
              viewMode === 'admin'
                ? 'border-amber-500/45 bg-gradient-to-br from-red-600/90 to-red-950 text-amber-100 shadow-[0_0_20px_-4px_rgba(245,158,11,0.45)]'
                : 'border-slate-900/12 bg-slate-900 text-white shadow-sm dark:border-white/20 dark:bg-gradient-to-br dark:from-white/16 dark:to-white/4 dark:text-white dark:shadow-[0_0_22px_-6px_rgba(255,255,255,0.45)]'
            }`}
          >
            <span className="relative z-10 font-sans text-[15px] font-bold">H</span>
            {tapPulse > 0 && (
              <motion.span
                key={tapPulse}
                initial={{ opacity: 0.75, scale: 0.75 }}
                animate={{ opacity: 0, scale: 1.45 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-none absolute inset-0 rounded-xl border ${
                  vaultAccent ? 'border-amber-400/70' : 'border-slate-900/40 dark:border-white/50'
                }`}
              />
            )}
          </motion.button>

          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => onChangeView('store')}
              className="cursor-pointer truncate font-sans text-[15px] font-semibold tracking-tight text-slate-900 whitespace-nowrap dark:text-white sm:text-base"
            >
              Havyn
            </button>
            <span
              className={`hidden items-center gap-1.5 border-l pl-2.5 font-mono text-[10px] font-medium tracking-[0.14em] uppercase whitespace-nowrap shrink-0 sm:inline-flex ${
                viewMode === 'admin'
                  ? 'border-amber-500/30 text-red-700 dark:text-amber-300/90'
                  : viewMode === 'hidden'
                    ? 'border-red-500/25 text-red-700 dark:text-amber-200/85'
                    : 'border-slate-900/12 text-slate-500 dark:border-white/12 dark:text-zinc-400'
              }`}
            >
              {viewMode === 'admin'
                ? 'Master Admin'
                : viewMode === 'hidden'
                  ? 'Hidden Apps'
                  : 'Verified Hub'}
            </span>
          </div>
        </div>

        {/* Center: Clean desktop view links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-[13px] font-medium md:flex"
        >
          <button
            type="button"
            onClick={() => onChangeView('store')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              viewMode === 'store'
                ? 'text-slate-950 font-semibold dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            App Store
          </button>
          <button
            type="button"
            onClick={() => onChangeView('hidden')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              viewMode === 'hidden'
                ? 'text-red-700 font-semibold dark:text-amber-300'
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Access
          </button>
        </nav>

        {/* Right: Instagram pill + sleek Sun/Moon Dark/Light Mode Switcher (NO Lock icon) */}
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="https://www.instagram.com/aura_of_wine_"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-200 sm:px-3.5 ${
              vaultAccent
                ? 'border-red-500/20 bg-white/60 text-slate-800 hover:bg-white dark:border-amber-400/20 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-amber-400/40 dark:hover:bg-white/[0.08]'
                : 'border-slate-900/12 bg-white/75 text-slate-800 hover:border-slate-900/25 hover:bg-white dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:border-white/25 dark:hover:bg-white/[0.1] dark:hover:text-white'
            }`}
          >
            <Instagram className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-zinc-300" />
            <span className="hidden sm:inline">@aura_of_wine_</span>
            <span className="sm:hidden">Instagram</span>
            <ArrowUpRight className="h-3 w-3 shrink-0 opacity-60" />
          </a>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9, rotate: 18 }}
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 ${
              vaultAccent
                ? 'border-red-500/20 bg-white/60 text-slate-700 hover:text-slate-950 dark:border-amber-400/20 dark:bg-white/[0.04] dark:text-amber-200 dark:hover:border-amber-400/40 dark:hover:bg-white/[0.09]'
                : 'border-slate-900/12 bg-white/75 text-slate-700 hover:border-slate-900/25 hover:bg-white hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/28 dark:hover:bg-white/[0.1] dark:hover:text-white'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}
