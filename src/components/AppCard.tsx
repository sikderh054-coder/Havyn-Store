import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download,
  Eye,
  QrCode,
  Shield,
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
import { sanitizeImageUrl, sanitizeScreenshotList } from '../utils/sanitize';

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
  const [brokenGalleryUrls, setBrokenGalleryUrls] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);

  const isVaultCard = vaultMode || app.visibility === 'vault';
  const isHiddenFromPublic = app.live === false;
  const safeIconUrl = sanitizeImageUrl(app.icon || app.iconUrl);
  const safeBannerUrl = sanitizeImageUrl(app.bannerUrl);

  const galleryShots = useMemo(() => {
    const cleanShots = sanitizeScreenshotList(app.screenshots);
    if (cleanShots.length > 0) return cleanShots;
    const slideImages = (app.previewSlides || [])
      .map((s) => sanitizeImageUrl(s.imageUrl))
      .filter((u): u is string => Boolean(u));
    const merged = safeBannerUrl ? [safeBannerUrl, ...slideImages] : slideImages;
    return Array.from(new Set(merged));
  }, [app.screenshots, app.previewSlides, safeBannerUrl]);

  const hasPhoneScreenshots = useMemo(
    () => sanitizeScreenshotList(app.screenshots).length > 0,
    [app.screenshots]
  );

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

  const markGalleryBroken = (url: string) => {
    setBrokenGalleryUrls((prev) => ({ ...prev, [url]: true }));
  };

  if (featuredLayout) {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        id={highlighted ? 'featured-app' : undefined}
        onClick={locked ? handleLockedClick : undefined}
        className={`group relative overflow-hidden rounded-3xl p-6 transition-all duration-300 sm:p-8 ${
          isVaultCard
            ? 'havyn-glass-vault'
            : 'bg-[#F5F5F7] shadow-sm dark:bg-[#1C1C1E]'
        } ${locked ? 'cursor-pointer' : ''} ${
          adminControls && isHiddenFromPublic ? 'opacity-80' : ''
        }`}
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left App Identity, Description & Primary Apple Download CTA */}
          <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
            <div className="space-y-5">
              {/* Squircle Icon + Title + Version & Size */}
              <div className="flex items-start gap-4 sm:gap-5">
                <div
                  className={`relative h-18 w-18 shrink-0 overflow-hidden rounded-[22%] shadow-sm sm:h-20 sm:w-20 ${
                    isVaultCard
                      ? 'bg-[#2a0e14]'
                      : 'bg-white dark:bg-[#2C2C2E]'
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
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1D1D1F] to-[#3A3A3C] text-white">
                      {isVaultCard ? (
                        <Shield className="h-7 w-7 text-amber-300" />
                      ) : (
                        <span className="text-2xl font-bold tracking-tight">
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

                <div className="min-w-0 flex-1 space-y-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[#6E6E73] dark:text-[#86868B]">
                    <span
                      className={
                        isVaultCard
                          ? 'text-red-700 dark:text-amber-300'
                          : 'text-[#0071E3] dark:text-[#0A84FF]'
                      }
                    >
                      {locked
                        ? 'Locked · Password Required'
                        : isVaultCard
                          ? 'Exclusive'
                          : 'Featured'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{app.category}</span>
                    {adminControls && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {app.visibility === 'vault' ? 'Hidden Apps' : 'Public Store'}
                        </span>
                        {isHiddenFromPublic && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Paused</span>
                          </>
                        )}
                      </>
                    )}
                  </div>

                  <h2 className="text-balance text-2xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-[28px]">
                    {app.name}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[#6E6E73] tabular-nums dark:text-[#86868B]">
                    <span>{app.version}</span>
                    <span aria-hidden="true">·</span>
                    <span>{app.size}</span>
                    <span aria-hidden="true">·</span>
                    <span>Free</span>
                    {!locked && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{app.minAndroid || 'Android 9.0+'}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <p className="max-w-xl text-sm leading-relaxed text-[#424245] dark:text-[#A1A1A6] sm:text-[15px]">
                {app.description}
              </p>

              {/* Clean Typographic Highlights */}
              {app.highlights && app.highlights.length > 0 && (
                <div
                  className={`grid grid-cols-1 gap-x-6 gap-y-2 border-t border-black/[0.06] pt-4 dark:border-white/[0.08] sm:grid-cols-2 ${
                    locked ? 'opacity-65' : ''
                  }`}
                >
                  {app.highlights.slice(0, 4).map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 text-xs text-[#424245] dark:text-[#D1D1D6]"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1 w-1 shrink-0 rounded-full ${
                          isVaultCard
                            ? 'bg-red-600 dark:bg-amber-400'
                            : 'bg-[#0071E3] dark:bg-[#0A84FF]'
                        }`}
                      />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="space-y-3 pt-1">
              {locked ? (
                <div className="flex flex-wrap items-center gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUnlockRequest?.(app);
                    }}
                    className="havyn-cta-vault inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[13px] font-semibold whitespace-nowrap transition-all"
                  >
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>Unlock App</span>
                  </motion.button>
                  <span className="text-xs text-[#6E6E73] dark:text-[#86868B]">
                    AES-GCM encrypted release
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onDownload(app)}
                    className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[13px] font-semibold whitespace-nowrap transition-all ${
                      isVaultCard ? 'havyn-cta-vault' : 'havyn-cta-apple'
                    }`}
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>Download</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onPreview(app)}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-[#1D1D1F] shadow-sm whitespace-nowrap transition-colors hover:bg-white/80 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
                  >
                    <Eye className="h-4 w-4 shrink-0" />
                    <span>Preview</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onQrShare(app)}
                    aria-label="QR Share"
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-[#1D1D1F] shadow-sm whitespace-nowrap transition-colors hover:bg-white/80 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
                  >
                    <QrCode className="h-4 w-4 shrink-0" />
                    <span>QR</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={handleCopyStoreLink}
                    aria-label="Copy Link"
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-[#1D1D1F] shadow-sm whitespace-nowrap transition-colors hover:bg-white/80 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
                  >
                    {copiedLink ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4 shrink-0" />
                    )}
                    <span>{copiedLink ? 'Copied' : 'Share'}</span>
                  </motion.button>
                </div>
              )}

              {adminControls && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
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
                          ? 'border-slate-900/15 bg-white text-slate-600 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-400'
                          : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200'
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
                      className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                        app.featured
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-900 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-200'
                          : 'border-slate-900/12 bg-white text-slate-600 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-400'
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
                      aria-label="Toggle visibility"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white text-slate-700 hover:text-red-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-300"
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
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white text-slate-700 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-300"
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

              {/* Collapsible Install Note */}
              {!locked && (
                <div className="border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setInstallOpen((v) => !v)}
                    aria-expanded={installOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]"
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
                        <ol className="mt-2.5 space-y-1 text-xs leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6]">
                          <li>1. Tap <strong className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Download</strong> to save the signed APK file.</li>
                          <li>2. Open the file from your browser notifications or Files app.</li>
                          <li>3. Allow <strong className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Install from unknown sources</strong> if Android prompts you.</li>
                          <li>4. Tap <strong className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Install</strong> to finish setup.</li>
                        </ol>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Horizontal Scrollable Screenshot Gallery inside Phone-Like Rounded Frames */}
          <div className="relative lg:col-span-6">
            {locked ? (
              <div className="relative flex h-[280px] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-black/90 p-6 text-center shadow-sm">
                {safeBannerUrl && !bannerError && (
                  <img
                    src={safeBannerUrl}
                    alt={`${app.name} locked preview`}
                    referrerPolicy="no-referrer"
                    onError={() => setBannerError(true)}
                    className="absolute inset-0 h-full w-full scale-105 object-cover opacity-35 blur-md"
                  />
                )}
                <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-black/60 text-amber-300 backdrop-blur-md">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="relative z-10 space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                    Password Required
                  </div>
                  <p className="text-xs text-zinc-300">
                    Tap card to decrypt and unlock previews
                  </p>
                </div>
              </div>
            ) : hasPhoneScreenshots ? (
              <div className="space-y-2.5">
                <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2">
                  {galleryShots.map((url, idx) =>
                    brokenGalleryUrls[url] ? null : (
                      <button
                        key={`${app.id}-feat-shot-${idx}`}
                        type="button"
                        onClick={() => onPreview(app)}
                        aria-label={`Open ${app.name} screenshot ${idx + 1}`}
                        className="group/frame relative aspect-[9/19] w-[142px] shrink-0 snap-start cursor-pointer overflow-hidden rounded-[24px] border border-black/[0.08] bg-white p-1.5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 dark:border-white/[0.1] dark:bg-black sm:w-[156px]"
                      >
                        <div className="relative h-full w-full overflow-hidden rounded-[18px] bg-[#1D1D1F]">
                          <img
                            src={url}
                            alt={`${app.name} screenshot ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            onError={() => markGalleryBroken(url)}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                      </button>
                    )
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#86868B]">
                  <span>Swipe previews · Tap any frame to expand</span>
                  <button
                    type="button"
                    onClick={() => onPreview(app)}
                    className="cursor-pointer font-medium text-[#0071E3] hover:underline dark:text-[#0A84FF]"
                  >
                    Full Preview
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2">
                  {galleryShots.length > 0 ? (
                    galleryShots.map((url, idx) =>
                      brokenGalleryUrls[url] ? null : (
                        <button
                          key={`${app.id}-showcase-${idx}`}
                          type="button"
                          onClick={() => onPreview(app)}
                          className="relative aspect-[16/10] w-[260px] shrink-0 snap-start cursor-pointer overflow-hidden rounded-[22px] border border-black/[0.08] bg-white p-1.5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 dark:border-white/[0.1] dark:bg-black sm:w-[290px]"
                        >
                          <img
                            src={url}
                            alt={`${app.name} preview ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            onError={() => markGalleryBroken(url)}
                            className="h-full w-full rounded-[16px] object-cover"
                          />
                        </button>
                      )
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPreview(app)}
                      className="flex aspect-[16/10] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[22px] border border-black/[0.06] bg-white p-6 text-center shadow-sm dark:border-white/[0.08] dark:bg-black"
                    >
                      <Smartphone className="h-9 w-9 text-[#86868B]" />
                      <span className="text-xs font-medium text-[#6E6E73] dark:text-[#86868B]">
                        Open Interactive Preview
                      </span>
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#86868B]">
                  <span>{app.packageName || app.name}</span>
                  <button
                    type="button"
                    onClick={() => onPreview(app)}
                    className="cursor-pointer font-medium text-[#0071E3] hover:underline dark:text-[#0A84FF]"
                  >
                    Interactive Demo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.article>
    );
  }

  // Standard Apple App Store Card with Squircle Icon, Clean Metadata, Pill Download CTA & Horizontal Screenshot Gallery
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      onClick={locked ? handleLockedClick : undefined}
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 transition-all duration-300 sm:p-6 ${
        isVaultCard
          ? 'havyn-glass-vault'
          : 'bg-[#F5F5F7] shadow-sm dark:bg-[#1C1C1E]'
      } ${locked ? 'cursor-pointer' : ''} ${
        adminControls && isHiddenFromPublic ? 'opacity-80' : ''
      }`}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[22%] shadow-sm ${
                isVaultCard ? 'bg-[#2a0e14]' : 'bg-white dark:bg-[#2C2C2E]'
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
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1D1D1F] to-[#3A3A3C] text-white">
                  {isVaultCard ? (
                    <Shield className="h-5 w-5 text-amber-300" />
                  ) : (
                    <span className="text-lg font-bold">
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
              <h3 className="truncate text-lg font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                {app.name}
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-[#6E6E73] tabular-nums dark:text-[#86868B]">
                <span className={isVaultCard ? 'text-red-700 dark:text-amber-300' : ''}>
                  {locked ? 'Locked' : app.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{app.version}</span>
                <span aria-hidden="true">·</span>
                <span>{app.size}</span>
                <span aria-hidden="true">·</span>
                <span>Free</span>
              </div>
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
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white text-slate-700 hover:text-red-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300"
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
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white text-slate-700 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300"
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
                    ? 'border-slate-900/15 bg-white text-slate-600 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-400'
                    : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200'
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
                    : 'border-slate-900/12 bg-white text-slate-600 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-400'
                }`}
              >
                <Star className={`h-3 w-3 ${app.featured ? 'fill-current' : ''}`} />
                Featured
              </button>
            )}
          </div>
        )}

        <p className="line-clamp-3 text-sm leading-relaxed text-[#424245] dark:text-[#A1A1A6]">
          {app.description}
        </p>

        {/* Horizontal Scrollable Screenshot Gallery in Phone-Like Rounded Frames */}
        {!locked && galleryShots.length > 0 && (
          <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1">
            {galleryShots.map((url, idx) =>
              brokenGalleryUrls[url] ? null : (
                <button
                  key={`${app.id}-card-shot-${idx}`}
                  type="button"
                  onClick={() => onPreview(app)}
                  aria-label={`Preview ${app.name} screen ${idx + 1}`}
                  className={`relative shrink-0 snap-start cursor-pointer overflow-hidden rounded-[18px] border border-black/[0.07] bg-white p-1 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 dark:border-white/[0.09] dark:bg-black ${
                    hasPhoneScreenshots ? 'aspect-[9/19] w-[88px]' : 'aspect-[16/10] w-[178px]'
                  }`}
                >
                  <img
                    src={url}
                    alt={`${app.name} preview ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() => markGalleryBroken(url)}
                    className={`h-full w-full rounded-[13px] object-cover ${
                      hasPhoneScreenshots ? 'object-top' : ''
                    }`}
                  />
                </button>
              )
            )}
          </div>
        )}
      </div>

      <div className="mt-5 space-y-2.5 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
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
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => onDownload(app)}
                className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all ${
                  isVaultCard ? 'havyn-cta-vault' : 'havyn-cta-apple'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </motion.button>

              <button
                type="button"
                onClick={() => onPreview(app)}
                aria-label="Preview app"
                className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-medium text-[#1D1D1F] shadow-sm transition-colors hover:bg-white/80 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={() => onQrShare(app)}
                aria-label="QR Share"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#1D1D1F] shadow-sm transition-colors hover:bg-white/80 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
              >
                <QrCode className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleCopyStoreLink}
                aria-label="Copy Store Link"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#1D1D1F] shadow-sm transition-colors hover:bg-white/80 dark:bg-[#2C2C2E] dark:text-[#F5F5F7] dark:hover:bg-[#3A3A3C]"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="pt-0.5">
              <button
                type="button"
                onClick={() => setInstallOpen((v) => !v)}
                aria-expanded={installOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-[11px] font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]"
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
                    <p className="mt-2 text-[11px] leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6]">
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
