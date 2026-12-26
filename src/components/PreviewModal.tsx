import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { AppPreviewSlide, HavynApp } from '../types/havyn';
import { sanitizeImageUrl, sanitizeScreenshotList } from '../utils/sanitize';
import { AppPreviewStage } from './AppPreviewMockups';

interface PreviewModalProps {
  app: HavynApp | null;
  switchableApps?: HavynApp[];
  onSelectApp?: (app: HavynApp) => void;
  onClose: () => void;
  onDownload: (app: HavynApp) => void;
}

export function PreviewModal({
  app,
  switchableApps = [],
  onSelectApp,
  onClose,
  onDownload,
}: PreviewModalProps) {
  const [index, setIndex] = useState(0);

  const slides: AppPreviewSlide[] = useMemo(() => {
    if (!app) return [];
    const safeScreenshots = sanitizeScreenshotList(app.screenshots);
    if (safeScreenshots.length > 0) {
      return safeScreenshots.map((url, idx) => ({
        id: `${app.id}-shot-${idx}`,
        title: `${app.name} — Screenshot ${idx + 1}`,
        caption:
          idx === 0
            ? app.description
            : `Preview ${idx + 1} of ${safeScreenshots.length} · ${app.version}`,
        type: 'screenshot-phone',
        imageUrl: url,
      }));
    }
    if (app.previewSlides?.length) {
      return app.previewSlides;
    }
    return [
      {
        id: `${app.id}-overview`,
        title: `${app.name} Interface Overview`,
        caption: app.description,
        type: 'spec-overview',
      },
    ];
  }, [app]);

  useEffect(() => {
    setIndex(0);
  }, [app?.id]);

  useEffect(() => {
    if (!app) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && slides.length > 1) {
        setIndex((i) => (i + 1) % slides.length);
      }
      if (e.key === 'ArrowLeft' && slides.length > 1) {
        setIndex((i) => (i - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [app, onClose, slides.length]);

  const activeSlide = slides[index] || slides[0];
  const isVault = app?.visibility === 'vault';
  const showSwitcher = switchableApps.length > 1 && Boolean(onSelectApp);

  return (
    <AnimatePresence>
      {app && activeSlide && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${app.name} UI Preview`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-md dark:bg-black/80 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl ${
              isVault ? 'havyn-glass-vault' : 'havyn-glass'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-900/8 px-5 py-4 dark:border-white/[0.08] sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-900/12 bg-slate-900/[0.04] dark:border-white/12 dark:bg-black/50">
                  {sanitizeImageUrl(app.icon || app.iconUrl) ? (
                    <img
                      src={sanitizeImageUrl(app.icon || app.iconUrl)!}
                      alt={app.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-mono text-sm font-bold text-slate-500 dark:text-zinc-400">
                      {app.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-zinc-400">
                    Interactive Preview · {index + 1} / {slides.length}
                  </div>
                  <h3 className="truncate text-base font-semibold text-slate-950 dark:text-white sm:text-lg">
                    {app.name}{' '}
                    <span className="font-mono text-xs font-normal text-slate-500 dark:text-zinc-400">
                      {app.version}
                    </span>
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-slate-900/[0.04] text-slate-600 transition-colors hover:bg-slate-900/[0.1] hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.12] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Compact App Switcher Pill Bar when multiple live apps exist */}
            {showSwitcher && (
              <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-900/6 px-5 py-2.5 dark:border-white/[0.06] sm:px-6">
                {switchableApps.map((candidate) => {
                  const isActive = candidate.id === app.id;
                  return (
                    <button
                      key={candidate.id}
                      type="button"
                      onClick={() => onSelectApp?.(candidate)}
                      className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-[#030305]'
                          : 'border border-slate-900/10 bg-slate-900/[0.03] text-slate-600 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:text-white'
                      }`}
                    >
                      {candidate.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Stage */}
            <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
              <div className="relative flex items-center justify-center">
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIndex((i) => (i - 1 + slides.length) % slides.length)}
                    aria-label="Previous preview"
                    className="absolute left-0 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-900/15 bg-white/80 text-slate-900 backdrop-blur-md transition-colors hover:bg-white dark:border-white/14 dark:bg-black/60 dark:text-white dark:hover:bg-white/15 sm:left-2"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}

                <div className="w-full px-10 sm:px-14">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -18 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <AppPreviewStage app={app} slide={activeSlide} />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIndex((i) => (i + 1) % slides.length)}
                    aria-label="Next preview"
                    className="absolute right-0 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-900/15 bg-white/80 text-slate-900 backdrop-blur-md transition-colors hover:bg-white dark:border-white/14 dark:bg-black/60 dark:text-white dark:hover:bg-white/15 sm:right-2"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mx-auto mt-5 max-w-lg space-y-1.5 text-center">
                <h4 className="text-sm font-semibold text-slate-950 dark:text-white sm:text-base">
                  {activeSlide.title}
                </h4>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-400 sm:text-sm">
                  {activeSlide.caption}
                </p>
              </div>
            </div>

            {/* Footer Carousel Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/8 px-5 py-3.5 dark:border-white/[0.08] sm:px-6">
              <div className="flex items-center gap-1.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`View slide ${idx + 1}: ${s.title}`}
                    onClick={() => setIndex(idx)}
                    className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                      idx === index
                        ? isVault
                          ? 'w-7 bg-red-600 dark:bg-amber-300'
                          : 'w-7 bg-slate-900 dark:bg-white'
                        : 'w-2 bg-slate-900/20 hover:bg-slate-900/40 dark:bg-white/25 dark:hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => onDownload(app)}
                className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-semibold transition-all ${
                  isVault ? 'havyn-cta-vault' : 'havyn-cta-silver'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                Download APK ({app.size})
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
