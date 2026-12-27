import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Lock, Unlock } from 'lucide-react';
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
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300 ${
        vaultAccent
          ? 'border-red-500/15 bg-white/85 dark:border-amber-400/15 dark:bg-black/85'
          : 'border-black/[0.06] bg-white/80 dark:border-white/[0.08] dark:bg-black/80'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Left: Clean Havyn branding (preserves 3-tap stealth trigger on emblem) */}
        <div className="flex min-w-0 items-center gap-2.5 shrink-0">
          <motion.button
            type="button"
            onClick={handleLogoTap}
            whileTap={{ scale: 0.92 }}
            aria-label="Havyn emblem"
            className={`relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-sm font-bold tracking-tight transition-colors ${
              viewMode === 'admin'
                ? 'bg-gradient-to-br from-red-600 to-amber-600 text-white shadow-sm'
                : 'bg-[#1D1D1F] text-white shadow-sm dark:bg-[#F5F5F7] dark:text-black'
            }`}
          >
            <span className="relative z-10 font-sans text-[14px] font-bold">H</span>
            {tapPulse > 0 && (
              <motion.span
                key={tapPulse}
                initial={{ opacity: 0.65, scale: 0.78 }}
                animate={{ opacity: 0, scale: 1.45 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-none absolute inset-0 rounded-[10px] border ${
                  vaultAccent ? 'border-amber-400/70' : 'border-[#0071E3]/50 dark:border-white/50'
                }`}
              />
            )}
          </motion.button>

          <button
            type="button"
            onClick={() => onChangeView('store')}
            className="cursor-pointer font-sans text-[17px] font-semibold tracking-tight text-[#1D1D1F] whitespace-nowrap shrink-0 dark:text-[#F5F5F7]"
          >
            Havyn
          </button>
        </div>

        {/* Center: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 text-[13px] font-medium md:flex"
        >
          <button
            type="button"
            onClick={() => onChangeView('store')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              viewMode === 'store'
                ? 'text-[#1D1D1F] font-semibold dark:text-[#F5F5F7]'
                : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Store
          </button>
          <button
            type="button"
            onClick={() => onChangeView('hidden')}
            className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              viewMode === 'hidden'
                ? 'text-[#0071E3] font-semibold dark:text-[#0A84FF]'
                : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Access
          </button>
        </nav>

        {/* Right: Minimal theme toggle + subtle Admin lock icon */}
        <div className="flex shrink-0 items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Apple White' : 'Switch to Obsidian Dark'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-[#E8E8ED] dark:bg-[#1C1C1E] dark:text-[#F5F5F7] dark:hover:bg-[#2C2C2E]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onTriggerAdminModal}
            title={viewMode === 'admin' ? 'Lock Master Admin' : 'Admin Access'}
            aria-label={viewMode === 'admin' ? 'Lock Master Admin' : 'Admin Access'}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${
              viewMode === 'admin'
                ? 'bg-red-600/12 text-red-600 hover:bg-red-600/20 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25'
                : 'bg-[#F5F5F7] text-[#6E6E73] hover:bg-[#E8E8ED] hover:text-[#1D1D1F] dark:bg-[#1C1C1E] dark:text-[#86868B] dark:hover:bg-[#2C2C2E] dark:hover:text-[#F5F5F7]'
            }`}
          >
            {viewMode === 'admin' ? (
              <Unlock className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}
