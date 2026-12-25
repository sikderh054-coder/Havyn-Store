import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { STUDIO_EMBLEM_URL } from '../data/initialApps';

interface DeveloperBannerProps {
  totalApps: number;
  activeBuilds: number;
  vaultActive: boolean;
  onExploreCatalog: () => void;
}

const SKILL_TAGS = [
  'Native Android',
  'UI/UX Engineering',
  'AI Systems',
  'Cyber Security',
];

export function DeveloperBanner({
  totalApps,
  activeBuilds,
  vaultActive,
  onExploreCatalog,
}: DeveloperBannerProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="developer-profile"
      aria-label="Developer identity"
      className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-9"
    >
      <motion.div
        initial={{ opacity: 1, y: 0 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative overflow-hidden rounded-3xl p-5 transition-all duration-500 sm:p-7 ${
          vaultActive ? 'havyn-glass-vault' : 'havyn-glass'
        }`}
      >
        {/* Subtle inner specular sweep */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-px ${
            vaultActive
              ? 'bg-gradient-to-r from-transparent via-amber-300/45 to-transparent'
              : 'bg-gradient-to-r from-transparent via-white/30 to-transparent'
          }`}
        />

        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_auto] lg:gap-10">
          {/* Left Identity Column */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            {/* Architectural Glass Emblem */}
            <div
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border sm:h-24 sm:w-24 ${
                vaultActive ? 'border-amber-400/25 bg-[#120608]' : 'border-white/14 bg-[#07080b]'
              }`}
            >
              {!imgError ? (
                <img
                  src={STUDIO_EMBLEM_URL}
                  alt="Hasib Shikder — Havyn Studio Monolith"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 font-sans text-2xl font-bold text-white">
                  H
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tracking-[0.1em] uppercase">
                <span className={vaultActive ? 'text-amber-300' : 'text-zinc-400'}>
                  {vaultActive ? 'Restricted Sector · Admin Unlocked' : 'Personal Release Hub'}
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-zinc-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-zinc-300" />
                  Signed APKs
                </span>
              </div>

              <div className="space-y-1">
                <h1 className="text-balance text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-tight text-white">
                  Hasib Shikder
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-[15px]">
                  Next-Gen App Architect &amp; Tech Creator — engineering dark glassmorphism native Android experiences built for speed, offline precision, and zero bloat.
                </p>
              </div>

              {/* Clean architectural skill strip */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {SKILL_TAGS.map((tag) => (
                  <span
                    key={tag}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium tracking-tight transition-colors ${
                      vaultActive
                        ? 'border-amber-400/20 bg-red-950/35 text-amber-100/90'
                        : 'border-white/10 bg-white/[0.035] text-zinc-200 hover:border-white/22 hover:bg-white/[0.06]'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Live Counters + CTA */}
          <div className="flex flex-col justify-between gap-4 border-t border-white/[0.07] pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div className="grid grid-cols-3 gap-5 sm:gap-7">
              <div>
                <div className="font-mono text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-[26px]">
                  {String(totalApps).padStart(2, '0')}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-zinc-400 whitespace-nowrap">
                  Total Apps
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-[26px]">
                  {String(activeBuilds).padStart(2, '0')}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-zinc-400 whitespace-nowrap">
                  Active Builds
                </div>
              </div>
              <div>
                <div
                  className={`font-mono text-2xl font-semibold tracking-tight tabular-nums sm:text-[26px] ${
                    vaultActive ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  100%
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-zinc-400 whitespace-nowrap">
                  Native
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1 lg:justify-start">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.06] px-4 text-xs font-semibold text-white whitespace-nowrap transition-all hover:border-white/28 hover:bg-white/[0.12]"
              >
                {vaultActive ? 'Manage Vault' : 'Browse Releases'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <a
                href="https://www.instagram.com/aura_of_wine_"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-zinc-400 transition-colors hover:text-white whitespace-nowrap"
              >
                Connect on Instagram
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
