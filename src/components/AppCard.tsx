import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download,
  Eye,
  QrCode,
  Shield,
  ShieldCheck,
  Smartphone,
  Pencil,
  Trash2,
  Globe,
  Lock,
  Unlock,
  Copy,
  Check,
  ChevronDown,
  Star,
  EyeOff,
} from 'lucide-react';
import { HavynApp } from '../types/havyn';
import { sanitizeImageUrl } from '../utils/sanitize';

interface AppCardProps {
  app: HavynApp;
  featuredLayout?: boolean;
  vaultMode?: boolean;
  adminControls?: boolean;
  highlighted?: boolean;
  locked?: boolean;
  onUnlockRequest?: (app: HavynApp) => void;
  onPreview: (app: HavynApp) => void;
  onQrShare: (app: HavynApp) => void;
  onDownload: (app: HavynApp) => void;
  onCopyLink?: (app: HavynApp) => void;
  onEdit?: (app: HavynApp) => void;
  onToggleVisibility?: (app: HavynApp) => void;
  onToggleLive?: (app: HavynApp) => void;
  onToggleFeatured?: (app: HavynApp) => void;
  onDelete?: (app: HavynApp) => void;
}

export function AppCard({
  app,
  featuredLayout = false,
  vaultMode = false,
  adminControls = false,
  highlighted = false,
  locked = false,
  onUnlockRequest,
  onPreview,
  onQrShare,
  onDownload,
  onCopyLink,
  onEdit,
  onToggleVisibility,
  onToggleLive,
  onToggleFeatured,
  onDelete,
}: AppCardProps) {
  const [iconError, setIconError] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);

  const isVaultCard = vaultMode || app.visibility === 'vault';
  const isHiddenFromPublic = app.live === false;
  const safeIconUrl = sanitizeImageUrl(app.icon || app.iconUrl);
  const safeBannerUrl = sanitizeImageUrl(app.bannerUrl);

  const handleLockedClick = () => {
    if (locked && onUnlockRequest) {
      onUnlockRequest(app);
    }
  };

  const handleCopyStoreLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = window.location.href;
    let success = false;
    try {
      await navigator.clipboard.writeText(url);
      success = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        success = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        success = false;
      }
    }
    if (success) {
      setCopiedLink(true);
      onCopyLink?.(app);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  if (featuredLayout) {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        id={highlighted ? 'featured-app' : undefined}
        onClick={locked ? handleLockedClick : undefined}
        className={`group relative overflow-hidden rounded-3xl transition-all duration-300 ${
          isVaultCard ? 'havyn-glass-vault' : 'havyn-glass'
        } ${locked ? 'cursor-pointer' : ''} ${
          adminControls && isHiddenFromPublic ? 'opacity-80' : ''
        } ${
          highlighted
            ? isVaultCard
              ? 'ring-1 ring-amber-500/40 dark:ring-amber-400/50'
              : 'ring-1 ring-slate-900/12 dark:ring-white/30'
            : ''
        }`}
      >
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          {/* Left Content Column */}
          <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
            <div className="space-y-5">
              {/* Header row with App Icon + Title + Unboxed metadata line */}
              <div className="flex items-start gap-4 sm:gap-5">
                <div
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border sm:h-20 sm:w-20 ${
                    isVaultCard
                      ? 'border-red-500/25 bg-[#1a090c] dark:border-amber-400/30 dark:bg-[#140709]'
                      : 'border-slate-900/12 bg-slate-900 dark:border-white/15 dark:bg-[#08090d]'
                  }`}
                >
                  {safeIconUrl && !iconError ? (
                    <img
                      src={safeIconUrl}
                      alt={`${app.name} icon`}
                      referrerPolicy="no-referrer"
                      onError={() => setIconError(true)}
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        locked ? 'blur-[2px] brightness-75' : ''
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-zinc-200">
                      {isVaultCard ? (
                        <Shield className="h-7 w-7 text-amber-300" />
                      ) : (
                        <span className="font-mono text-xl font-bold text-white sm:text-2xl">
                          {app.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                  )}
                  {locked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                      <Lock className="h-5 w-5 text-amber-200" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] font-medium tracking-wide uppercase">
                    <span
                      className={
                        isVaultCard
                          ? 'text-red-700 dark:text-amber-300'
                          : 'text-slate-500 dark:text-zinc-400'
                      }
                    >
                      {locked
                        ? 'Locked · Password Required'
                        : isVaultCard
                          ? 'Exclusive Release'
                          : 'Featured Release'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                      ·
                    </span>
                    <span className="text-slate-500 dark:text-zinc-400">{app.category}</span>
                    {adminControls && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                          ·
                        </span>
                        <span
                          className={
                            app.visibility === 'vault'
                              ? 'text-red-700 dark:text-red-300'
                              : 'text-slate-700 dark:text-zinc-300'
                          }
                        >
                          {app.visibility === 'vault' ? 'Hidden Apps' : 'Public Store'}
                        </span>
                        {isHiddenFromPublic && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-zinc-400">Paused</span>
                          </>
                        )}
                      </>
                    )}
                  </div>

                  <h2 className="text-balance text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-[28px]">
                    {app.name}{' '}
                    <span className="font-mono text-base font-medium text-slate-500 dark:text-zinc-400 sm:text-lg">
                      ({app.version})
                    </span>
                  </h2>

                  {/* Clean unboxed spec line with · separators */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-slate-500 dark:text-zinc-400 sm:text-xs">
                    {app.specs.map((spec, idx) => (
                      <span key={`${spec}-${idx}`} className="inline-flex items-center gap-2">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                            ·
                          </span>
                        )}
                        <span
                          className={
                            idx === 0 ? 'font-medium text-slate-800 dark:text-zinc-200' : ''
                          }
                        >
                          {spec}
                        </span>
                      </span>
                    ))}
                  </div>

                  {!locked && (
                    <div className="pt-0.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wide text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300">
                        <ShieldCheck className="h-3 w-3 shrink-0" />
                        Verified Safe · Ad-Free
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-zinc-300 sm:text-[15px]">
                {app.description}
              </p>

              {/* Feature highlights */}
              {app.highlights && app.highlights.length > 0 && (
                <div
                  className={`grid grid-cols-1 gap-x-6 gap-y-2 border-t border-slate-900/8 pt-4 dark:border-white/[0.07] sm:grid-cols-2 ${
                    locked ? 'opacity-65' : ''
                  }`}
                >
                  {app.highlights.slice(0, 4).map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-zinc-300 sm:text-[13px]"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1 w-1 shrink-0 rounded-full ${
                          isVaultCard
                            ? 'bg-red-600 dark:bg-amber-400/80'
                            : 'bg-slate-400 dark:bg-white/55'
                        }`}
                      />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {locked ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUnlockRequest?.(app);
                    }}
                    className="havyn-cta-vault inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[13px] font-semibold whitespace-nowrap transition-all"
                  >
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>Unlock App</span>
                  </motion.button>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-red-700 dark:text-amber-200/85">
                    AES-GCM encrypted download
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onDownload(app)}
                    className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold whitespace-nowrap transition-all ${
                      isVaultCard ? 'havyn-cta-vault' : 'havyn-cta-silver'
                    }`}
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>Download APK</span>
                    <span
                      className={`font-mono text-[11px] font-medium tabular-nums ${
                        isVaultCard ? 'text-white/85' : 'text-slate-300 dark:text-zinc-600'
                      }`}
                    >
                      {app.size}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onPreview(app)}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-900/12 bg-slate-900/[0.04] px-4 text-[13px] font-medium text-slate-800 whitespace-nowrap transition-colors hover:border-slate-900/25 hover:bg-slate-900/[0.08] dark:border-white/14 dark:bg-white/[0.045] dark:text-white dark:hover:border-white/28 dark:hover:bg-white/[0.09]"
                  >
                    <Eye className="h-4 w-4 shrink-0 text-slate-600 dark:text-zinc-300" />
                    <span>Preview UI</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onQrShare(app)}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-900/12 bg-slate-900/[0.03] px-4 text-[13px] font-medium text-slate-700 whitespace-nowrap transition-colors hover:border-slate-900/25 hover:bg-slate-900/[0.08] hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-white/26 dark:hover:bg-white/[0.08] dark:hover:text-white"
                  >
                    <QrCode className="h-4 w-4 shrink-0 text-slate-600 dark:text-zinc-300" />
                    <span>QR Share</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleCopyStoreLink}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-900/12 bg-slate-900/[0.03] px-4 text-[13px] font-medium text-slate-700 whitespace-nowrap transition-colors hover:border-slate-900/25 hover:bg-slate-900/[0.08] hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-white/26 dark:hover:bg-white/[0.08] dark:hover:text-white"
                  >
                    {copiedLink ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                    ) : (
                      <Copy className="h-4 w-4 shrink-0 text-slate-600 dark:text-zinc-300" />
                    )}
                    <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
                  </motion.button>
                </div>
              )}

              {adminControls && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 sm:pt-0">
                  {onToggleLive && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!isHiddenFromPublic}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLive(app);
                      }}
                      title={isHiddenFromPublic ? 'Set Live for visitors' : 'Hide from visitors'}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                        isHiddenFromPublic
                          ? 'border-slate-900/15 bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/[0.1] dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-zinc-200'
                          : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 hover:bg-emerald-500/20 dark:border-emerald-400/30 dark:bg-emerald-500/12 dark:text-emerald-200'
                      }`}
                    >
                      {isHiddenFromPublic ? (
                        <EyeOff className="h-3 w-3" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                      )}
                      {isHiddenFromPublic ? 'Hidden' : 'Live'}
                    </button>
                  )}
                  {onToggleFeatured && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(app.featured)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFeatured(app);
                      }}
                      title={app.featured ? 'Featured release' : 'Set as Featured Release'}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                        app.featured
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-900 hover:bg-amber-500/25 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200'
                          : 'border-slate-900/12 bg-white/70 text-slate-600 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-white'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${app.featured ? 'fill-current' : ''}`} />
                      Featured
                    </button>
                  )}
                  {onToggleVisibility && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleVisibility(app);
                      }}
                      title={
                        app.visibility === 'vault'
                          ? 'Move to Public Store'
                          : 'Move to Hidden Apps'
                      }
                      aria-label={
                        app.visibility === 'vault'
                          ? 'Move to Public Store'
                          : 'Move to Hidden Apps'
                      }
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white/70 text-slate-700 transition-colors hover:border-red-500/40 hover:text-red-700 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-amber-400/40 dark:hover:text-amber-200"
                    >
                      {app.visibility === 'vault' ? (
                        <Globe className="h-3.5 w-3.5" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  {onEdit && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(app);
                      }}
                      title="Edit app"
                      aria-label={`Edit ${app.name}`}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white/70 text-slate-700 transition-colors hover:border-slate-900/30 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(app);
                      }}
                      title="Delete app"
                      aria-label={`Delete ${app.name}`}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-red-700 transition-colors hover:border-red-500/50 hover:bg-red-500/20 dark:border-red-400/20 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Collapsible How to Install APK guide */}
            {!locked && (
              <div className="mt-4 border-t border-slate-900/8 pt-3 dark:border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => setInstallOpen((v) => !v)}
                  aria-expanded={installOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  <span>How to Install APK</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                      installOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {installOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <ol className="mt-2.5 space-y-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                        <li>1. Tap <strong className="font-medium text-slate-800 dark:text-zinc-200">Download APK</strong> to save the signed file directly.</li>
                        <li>2. Open the downloaded file from your notifications or Files app.</li>
                        <li>3. If Android asks, tap <strong className="font-medium text-slate-800 dark:text-zinc-200">Settings</strong> and enable <strong className="font-medium text-slate-800 dark:text-zinc-200">Install from unknown sources</strong> for your browser.</li>
                        <li>4. Tap <strong className="font-medium text-slate-800 dark:text-zinc-200">Install</strong>. You can turn that permission back off afterward.</li>
                      </ol>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Right Media Showcase Column */}
          <div
            className={`relative min-h-[220px] overflow-hidden border-t lg:col-span-5 lg:min-h-full lg:border-l lg:border-t-0 ${
              isVaultCard
                ? 'border-red-500/15 bg-[#090305] dark:border-amber-400/15'
                : 'border-slate-900/8 bg-[#050608] dark:border-white/[0.07]'
            }`}
          >
            {safeBannerUrl && !bannerError ? (
              <>
                <img
                  src={safeBannerUrl}
                  alt={`${app.name} showcase`}
                  referrerPolicy="no-referrer"
                  onError={() => setBannerError(true)}
                  className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
                    locked ? 'scale-105 blur-md brightness-50' : ''
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030305]/80 via-transparent to-[#030305]/20 lg:bg-gradient-to-l lg:from-transparent lg:via-transparent lg:to-[#030305]/45"
                />
              </>
            ) : (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 p-8 text-center">
                {isVaultCard ? (
                  <Shield className="h-12 w-12 text-amber-400/70" />
                ) : (
                  <Smartphone className="h-12 w-12 text-zinc-500" />
                )}
                <span className="font-mono text-xs text-zinc-400">
                  {app.packageName || app.name}
                </span>
              </div>
            )}

            {/* Sleek frosted Lock overlay when hidden app is locked */}
            {locked ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/35 p-6 text-center backdrop-blur-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/35 bg-black/55 text-amber-300 shadow-lg">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-amber-200">
                    Locked · Password Required
                  </div>
                  <p className="text-xs text-zinc-300">
                    Tap to enter the app passcode
                  </p>
                </div>
              </div>
            ) : (
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-zinc-200/90 tabular-nums">
                  {app.minAndroid || 'Android 9.0+'} · {app.releaseDate}
                </span>
                <button
                  type="button"
                  onClick={() => onPreview(app)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/80"
                >
                  <Eye className="h-3 w-3" />
                  Interactive Demo
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.article>
    );
  }

  // Standard compact card layout for additional public / hidden apps
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      onClick={locked ? handleLockedClick : undefined}
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 transition-all duration-300 sm:p-6 ${
        isVaultCard ? 'havyn-glass-vault' : 'havyn-glass'
      } ${locked ? 'cursor-pointer' : ''} ${
        adminControls && isHiddenFromPublic ? 'opacity-80' : ''
      }`}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className={`relative h-13 w-13 shrink-0 overflow-hidden rounded-2xl border ${
                isVaultCard
                  ? 'border-red-500/25 bg-[#1a090c] dark:border-amber-400/25 dark:bg-[#120608]'
                  : 'border-slate-900/12 bg-slate-900 dark:border-white/12 dark:bg-[#07080b]'
              }`}
            >
              {safeIconUrl && !iconError ? (
                <img
                  src={safeIconUrl}
                  alt={`${app.name} icon`}
                  referrerPolicy="no-referrer"
                  onError={() => setIconError(true)}
                  className={`h-full w-full object-cover ${locked ? 'blur-[2px] brightness-75' : ''}`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950">
                  {isVaultCard ? (
                    <Shield className="h-5 w-5 text-amber-300" />
                  ) : (
                    <span className="font-mono text-base font-bold text-white">
                      {app.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              )}
              {locked && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                  <Lock className="h-4 w-4 text-amber-200" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <span className={isVaultCard ? 'text-red-700 dark:text-amber-300' : ''}>
                  {locked ? 'Locked' : app.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{app.version}</span>
              </div>
              <h3 className="truncate text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
                {app.name}
              </h3>
            </div>
          </div>

          {adminControls && (
            <div className="flex shrink-0 items-center gap-1">
              {onToggleVisibility && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVisibility(app);
                  }}
                  title={
                    app.visibility === 'vault' ? 'Move to Public Store' : 'Move to Hidden Apps'
                  }
                  aria-label="Toggle visibility"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white/70 text-slate-700 hover:border-red-500/40 hover:text-red-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-amber-400/40 dark:hover:text-amber-200"
                >
                  {app.visibility === 'vault' ? (
                    <Globe className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(app);
                  }}
                  aria-label={`Edit ${app.name}`}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white/70 text-slate-700 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(app);
                  }}
                  aria-label={`Delete ${app.name}`}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:border-red-400/20 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {adminControls && (onToggleLive || onToggleFeatured) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {onToggleLive && (
              <button
                type="button"
                role="switch"
                aria-checked={!isHiddenFromPublic}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLive(app);
                }}
                className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                  isHiddenFromPublic
                    ? 'border-slate-900/15 bg-slate-900/[0.05] text-slate-600 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400'
                    : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/12 dark:text-emerald-200'
                }`}
              >
                {isHiddenFromPublic ? (
                  <EyeOff className="h-3 w-3" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                )}
                {isHiddenFromPublic ? 'Hidden' : 'Live'}
              </button>
            )}
            {onToggleFeatured && (
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(app.featured)}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFeatured(app);
                }}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                  app.featured
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200'
                    : 'border-slate-900/12 bg-white/70 text-slate-600 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Star className={`h-3 w-3 ${app.featured ? 'fill-current' : ''}`} />
                Featured
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
          {locked ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-red-700 dark:text-amber-300">
              <Lock className="h-3 w-3" />
              Locked · Password Required
            </span>
          ) : (
            app.specs.map((spec, idx) => (
              <span key={`${spec}-${idx}`} className="inline-flex items-center gap-2">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                    ·
                  </span>
                )}
                <span>{spec}</span>
              </span>
            ))
          )}
        </div>

        {!locked && (
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wide text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300">
              <ShieldCheck className="h-3 w-3 shrink-0" />
              Verified Safe · Ad-Free
            </span>
          </div>
        )}

        <p className="line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
          {app.description}
        </p>
      </div>

      <div className="mt-6 space-y-2.5 border-t border-slate-900/8 pt-4 dark:border-white/[0.06]">
        {locked ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUnlockRequest?.(app);
            }}
            className="havyn-cta-vault flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-xs font-semibold transition-all"
          >
            <Unlock className="h-3.5 w-3.5" />
            <span>Unlock App</span>
          </button>
        ) : (
          <>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onDownload(app)}
              className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-xs font-semibold transition-all ${
                isVaultCard ? 'havyn-cta-vault' : 'havyn-cta-silver'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download APK</span>
              <span className="font-mono text-[11px] opacity-75 tabular-nums">{app.size}</span>
            </motion.button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onPreview(app)}
                className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full border border-slate-900/12 bg-slate-900/[0.035] px-2 text-[11px] font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-900/[0.08] dark:border-white/12 dark:bg-white/[0.035] dark:text-zinc-200 dark:hover:bg-white/[0.09] dark:hover:text-white"
              >
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => onQrShare(app)}
                className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full border border-slate-900/12 bg-slate-900/[0.035] px-2 text-[11px] font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-900/[0.08] dark:border-white/12 dark:bg-white/[0.035] dark:text-zinc-200 dark:hover:bg-white/[0.09] dark:hover:text-white"
              >
                <QrCode className="h-3.5 w-3.5 shrink-0" />
                <span>QR Share</span>
              </button>
              <button
                type="button"
                onClick={handleCopyStoreLink}
                className="flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full border border-slate-900/12 bg-slate-900/[0.035] px-2 text-[11px] font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-900/[0.08] dark:border-white/12 dark:bg-white/[0.035] dark:text-zinc-200 dark:hover:bg-white/[0.09] dark:hover:text-white"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>

            <div className="border-t border-slate-900/8 pt-2.5 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setInstallOpen((v) => !v)}
                aria-expanded={installOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-[11px] font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <span>How to Install APK</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                    installOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {installOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-zinc-400">
                      Open the downloaded APK, tap Settings if prompted, allow &ldquo;Install from unknown sources&rdquo; for your browser, then tap Install.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>
    </motion.article>
  );
}
