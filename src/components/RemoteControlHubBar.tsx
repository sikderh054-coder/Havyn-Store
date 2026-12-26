import { motion } from 'framer-motion';
import { Plus, Radio, Sparkles } from 'lucide-react';
import { RemoteAppProfile } from '../types/remoteControl';
import { sanitizeImageUrl } from '../utils/sanitize';

interface RemoteControlHubBarProps {
  profiles: RemoteAppProfile[];
  activeAppId: string | null;
  onSelectApp: (appId: string) => void;
  onOpenCreate: () => void;
}

export function RemoteControlHubBar({
  profiles,
  activeAppId,
  onSelectApp,
  onOpenCreate,
}: RemoteControlHubBarProps) {
  return (
    <div className="mb-4 rounded-3xl border border-red-500/20 bg-white/65 p-4 backdrop-blur-xl dark:border-amber-400/20 dark:bg-[#111115]/75 sm:p-5">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-red-700 dark:text-amber-300" />
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-red-700 dark:text-amber-300">
            App Remote Control Hub
          </span>
        </div>
        <span className="hidden font-mono text-[10px] text-slate-500 dark:text-zinc-400 sm:inline">
          Tap any profile to open live controls
        </span>
      </div>

      <div className="no-scrollbar flex items-start gap-4 overflow-x-auto pb-1 pt-0.5">
        {profiles.map((profile) => {
          const isActive = activeAppId === profile.id;
          const safeIcon = sanitizeImageUrl(profile.iconUrl);
          const isDefaultAi = profile.id === 'havyn-ai';
          const initial = (profile.name || 'A').charAt(0).toUpperCase();

          return (
            <motion.button
              key={profile.id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelectApp(profile.id)}
              className="group flex w-[76px] shrink-0 cursor-pointer flex-col items-center gap-2 text-center focus:outline-none"
            >
              <div className="relative">
                <div
                  className={`flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 transition-all duration-200 ${
                    isActive
                      ? 'border-amber-500 shadow-[0_0_24px_-4px_rgba(245,158,11,0.7)] dark:border-amber-300'
                      : 'border-slate-900/15 group-hover:border-red-500/55 dark:border-white/18 dark:group-hover:border-amber-300/65'
                  }`}
                >
                  {safeIcon ? (
                    <img
                      src={safeIcon}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : isDefaultAi ? (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-600 text-white">
                      <Sparkles className="h-6 w-6" />
                    </div>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-700 to-slate-950 font-sans text-lg font-bold text-white dark:from-zinc-700 dark:to-zinc-950">
                      {initial}
                    </div>
                  )}
                </div>

                {/* Live status dot */}
                <span
                  aria-hidden="true"
                  title={profile.appEnabled ? 'App Online' : 'Kill-Switch Active'}
                  className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#111115] ${
                    profile.appEnabled ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                />
              </div>

              <div className="w-full space-y-0.5">
                <div
                  className={`truncate text-xs font-semibold leading-tight transition-colors ${
                    isActive
                      ? 'text-red-700 dark:text-amber-300'
                      : 'text-slate-900 group-hover:text-slate-950 dark:text-zinc-200 dark:group-hover:text-white'
                  }`}
                >
                  {profile.name}
                </div>
                <div className="truncate font-mono text-[9px] text-slate-500 dark:text-zinc-500">
                  {profile.id}
                </div>
              </div>
            </motion.button>
          );
        })}

        {/* Last bubble: glowing + Create New Admin Panel button */}
        <motion.button
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.94 }}
          onClick={onOpenCreate}
          className="group flex w-[84px] shrink-0 cursor-pointer flex-col items-center gap-2 text-center focus:outline-none"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-amber-500/55 bg-gradient-to-br from-amber-500/15 to-red-600/15 text-red-700 shadow-[0_0_24px_-6px_rgba(245,158,11,0.55)] transition-all duration-200 group-hover:border-amber-400 group-hover:from-amber-500/25 group-hover:to-red-600/25 group-hover:shadow-[0_0_30px_-4px_rgba(245,158,11,0.75)] dark:text-amber-200">
            <Plus className="h-6 w-6 transition-transform duration-200 group-hover:rotate-90" />
          </div>
          <div className="w-full text-[11px] font-semibold leading-tight text-red-800 dark:text-amber-200">
            + Create New
          </div>
        </motion.button>
      </div>
    </div>
  );
}
