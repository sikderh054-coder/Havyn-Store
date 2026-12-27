import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Check, Download } from 'lucide-react';
import { HavynApp } from '../types/havyn';
import { sanitizeDownloadUrl } from '../utils/sanitize';

interface QrShareModalProps {
  app: HavynApp | null;
  resolvedUrl?: string;
  onClose: () => void;
  onDownload: (app: HavynApp) => void;
}

export function QrShareModal({ app, resolvedUrl, onClose, onDownload }: QrShareModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!app) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [app, onClose]);

  const targetUrl = sanitizeDownloadUrl(resolvedUrl || app?.downloadUrl || '');
  const qrValue = app
    ? targetUrl || `${window.location.origin}/?app=${encodeURIComponent(app.id)}`
    : '';

  const handleCopy = async () => {
    if (!qrValue) return;
    try {
      await navigator.clipboard.writeText(qrValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const isVault = app?.visibility === 'vault';

  return (
    <AnimatePresence>
      {app && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`QR Share for ${app.name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-md dark:bg-black/80"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-sm overflow-hidden rounded-3xl p-6 text-center ${
              isVault ? 'havyn-glass-vault' : 'havyn-modal-glass'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR share modal"
              className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-slate-900/[0.04] text-slate-600 transition-colors hover:bg-slate-900/[0.1] hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.12] dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-1 pr-6 text-left">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-zinc-400">
                Direct Scan &amp; Install
              </div>
              <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{app.name}</h3>
              <p className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                {app.version} · {app.size} · Native APK
              </p>
            </div>

            <div className="mx-auto my-6 inline-flex flex-col items-center rounded-2xl border border-slate-900/8 bg-white p-4 shadow-md dark:border-transparent dark:shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)]">
              <QRCodeSVG
                value={qrValue}
                size={188}
                bgColor="#FFFFFF"
                fgColor="#030305"
                level="M"
              />
            </div>

            <p className="mx-auto max-w-[260px] text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              Point your Android camera at the code above to open the direct APK download link instantly.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-900/12 bg-slate-900/[0.04] text-xs font-medium text-slate-900 transition-colors hover:bg-slate-900/[0.09] dark:border-white/14 dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/[0.11]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => onDownload(app)}
                className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all ${
                  isVault ? 'havyn-cta-vault' : 'havyn-cta-apple'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
