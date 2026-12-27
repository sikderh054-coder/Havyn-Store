import { motion, AnimatePresence } from 'framer-motion';
import { Download, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastState {
  id: number;
  title: string;
  subtitle?: string;
  progress?: number;
  kind: 'download' | 'success' | 'info';
  actionUrl?: string;
  actionLabel?: string;
}

interface DownloadToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function DownloadToast({ toast, onDismiss }: DownloadToastProps) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="fixed bottom-18 left-1/2 z-50 w-[calc(100%-24px)] max-w-sm -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          <div className="havyn-modal-glass overflow-hidden rounded-2xl p-3.5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-900/12 bg-slate-900/[0.06] text-slate-900 dark:border-white/12 dark:bg-white/[0.06] dark:text-white">
                {toast.kind === 'download' && (toast.progress ?? 0) < 100 ? (
                  <Download className="h-4 w-4" />
                ) : toast.kind === 'success' || (toast.progress ?? 0) >= 100 ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Info className="h-4 w-4 text-slate-600 dark:text-zinc-300" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-xs font-semibold text-slate-950 dark:text-white">
                    {toast.title}
                  </div>
                  {typeof toast.progress === 'number' && (
                    <span className="shrink-0 font-mono text-[11px] text-slate-600 tabular-nums dark:text-zinc-300">
                      {Math.round(toast.progress)}%
                    </span>
                  )}
                </div>
                {toast.subtitle && (
                  <p className="mt-0.5 truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                    {toast.subtitle}
                  </p>
                )}

                {typeof toast.progress === 'number' && (
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                    <motion.div
                      animate={{ width: `${Math.min(100, Math.max(0, toast.progress))}%` }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="h-full rounded-full bg-slate-900 dark:bg-white"
                    />
                  </div>
                )}

                {toast.actionUrl && toast.actionLabel && (
                  <a
                    href={toast.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-slate-900 underline decoration-slate-900/35 underline-offset-4 transition-colors hover:decoration-slate-900 dark:text-white dark:decoration-white/40 dark:hover:decoration-white"
                  >
                    {toast.actionLabel}
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:text-slate-900 dark:text-zinc-500 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
