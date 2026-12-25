import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, Plus, Save, RotateCcw, Lock, Eye, EyeOff } from 'lucide-react';
import { AppCategory, AppVisibility, HavynApp } from '../types/havyn';
import { encryptUrlAesGcm, sha256Hex } from '../utils/crypto';

interface AdminDrawerProps {
  open: boolean;
  editingApp: HavynApp | null;
  allApps: HavynApp[];
  onClose: () => void;
  onSaveApp: (app: HavynApp, isEdit: boolean) => void;
  onResetDefaults: () => void;
  onNotify: (msg: string) => void;
}

const CATEGORIES: AppCategory[] = ['Utilities', 'Tools', 'Security', 'Games'];

export function AdminDrawer({
  open,
  editingApp,
  allApps,
  onClose,
  onSaveApp,
  onResetDefaults,
  onNotify,
}: AdminDrawerProps) {
  const [name, setName] = useState('');
  const [version, setVersion] = useState('v1.0');
  const [size, setSize] = useState('12.4 MB');
  const [category, setCategory] = useState<AppCategory>('Utilities');
  const [description, setDescription] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [visibility, setVisibility] = useState<AppVisibility>('public');
  const [appPassword, setAppPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [highlightsRaw, setHighlightsRaw] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingApp) {
      setName(editingApp.name);
      setVersion(editingApp.version);
      setSize(editingApp.size);
      setCategory(editingApp.category);
      setDescription(editingApp.description);
      setDownloadUrl(editingApp.downloadUrl);
      setVisibility(editingApp.visibility);
      setAppPassword('');
      setHighlightsRaw((editingApp.highlights || []).join(', '));
    } else {
      setName('');
      setVersion('v1.0');
      setSize('12.0 MB');
      setCategory('Utilities');
      setDescription('');
      setDownloadUrl('');
      setVisibility('public');
      setAppPassword('');
      setHighlightsRaw('Native APK, Offline Ready, 100% Ad-Free');
    }
    setShowPassword(false);
    setCopiedJson(false);
    setSaving(false);
  }, [open, editingApp]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      onNotify('App name and description are required.');
      return;
    }

    const trimmedPassword = appPassword.trim();
    const isHidden = visibility === 'vault';

    if (isHidden && !trimmedPassword && !editingApp?.passwordHash) {
      onNotify('Set an individual password to protect this hidden app.');
      return;
    }

    setSaving(true);
    try {
      const cleanId =
        editingApp?.id ||
        `${name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}-${Date.now().toString(36).slice(-4)}`;

      const highlights = highlightsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const normalizedVersion = version.trim() || 'v1.0';
      const rawUrl = downloadUrl.trim();

      let passwordHash = editingApp?.passwordHash;
      let encryptedDownloadUrl = editingApp?.encryptedDownloadUrl;
      let finalDownloadUrl = rawUrl || `#download-${cleanId}`;

      if (isHidden && trimmedPassword) {
        passwordHash = await sha256Hex(trimmedPassword);
        if (rawUrl) {
          encryptedDownloadUrl = await encryptUrlAesGcm(rawUrl, trimmedPassword);
          // Do not store plaintext APK URL for encrypted hidden apps
          finalDownloadUrl = '';
        } else {
          encryptedDownloadUrl = undefined;
          finalDownloadUrl = '';
        }
      } else if (isHidden && !trimmedPassword && editingApp?.encryptedDownloadUrl && !rawUrl) {
        // Preserve existing encrypted payload when editing metadata only
        finalDownloadUrl = '';
      } else if (!isHidden) {
        passwordHash = undefined;
        encryptedDownloadUrl = undefined;
      }

      const nextApp: HavynApp = {
        id: cleanId,
        name: name.trim(),
        version: normalizedVersion,
        size: size.trim() || '12.0 MB',
        category,
        description: description.trim(),
        downloadUrl: finalDownloadUrl,
        visibility,
        featured: editingApp?.featured ?? false,
        iconUrl: editingApp?.iconUrl,
        bannerUrl: editingApp?.bannerUrl,
        specs: isHidden
          ? [normalizedVersion, 'Locked Build', size.trim() || 'APK', 'AES-GCM']
          : [normalizedVersion, 'Native APK', 'Offline Ready', '100% Ad-Free'],
        highlights: highlights.length > 0 ? highlights : undefined,
        releaseDate: editingApp?.releaseDate || new Date().toISOString().slice(0, 7),
        minAndroid: editingApp?.minAndroid || 'Android 9.0+',
        packageName:
          editingApp?.packageName ||
          `dev.havyn.${name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'app'}`,
        previewSlides: editingApp?.previewSlides,
        passwordHash,
        encryptedDownloadUrl,
      };

      onSaveApp(nextApp, Boolean(editingApp));
      onClose();
    } catch {
      onNotify('Encryption failed. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      const json = JSON.stringify(allApps, null, 2);
      await navigator.clipboard.writeText(json);
      setCopiedJson(true);
      onNotify('Config JSON copied to clipboard.');
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      onNotify('Unable to access clipboard.');
    }
  };

  const inputClass =
    'h-10 w-full rounded-xl border border-slate-900/14 bg-white/80 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-black/55 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/60';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={editingApp ? 'Edit App' : 'Publish New App'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-md dark:bg-black/80 sm:items-stretch sm:justify-end"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className="havyn-glass-vault flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-full sm:max-w-md sm:rounded-l-3xl sm:rounded-tr-none"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-red-500/15 px-5 py-4 dark:border-amber-400/15 sm:px-6">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-red-700 dark:text-amber-300">
                  Master Admin Manager
                </div>
                <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                  {editingApp ? `Edit ${editingApp.name}` : 'Publish New App'}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close admin drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white/70 text-slate-700 transition-colors hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.12] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form Body */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col space-y-4 overflow-y-auto px-5 py-5 pb-28 sm:px-6 sm:pb-6"
            >
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  App Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Havyn Drift Game"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Version
                  </label>
                  <input
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="v1.0"
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    File Size
                  </label>
                  <input
                    type="text"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    placeholder="14.2 MB"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AppCategory)}
                    className="h-10 w-full rounded-xl border border-slate-900/14 bg-white px-3 text-sm text-slate-950 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-[#0b0607] dark:text-white dark:focus:border-amber-300/60"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Visibility
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as AppVisibility)}
                    className="h-10 w-full rounded-xl border border-slate-900/14 bg-white px-3 text-sm text-slate-950 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-[#0b0607] dark:text-white dark:focus:border-amber-300/60"
                  >
                    <option value="public">Public Store</option>
                    <option value="vault">Hidden Apps</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe features, offline capability, and native UI highlights..."
                  className="w-full rounded-xl border border-slate-900/14 bg-white/80 px-3.5 py-2.5 text-sm leading-relaxed text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-black/55 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/60"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  APK Download URL
                </label>
                <input
                  type="url"
                  value={downloadUrl}
                  onChange={(e) => setDownloadUrl(e.target.value)}
                  placeholder={
                    visibility === 'vault' && editingApp?.encryptedDownloadUrl
                      ? 'Leave blank to keep encrypted URL'
                      : 'https://github.com/.../app-v1.0.apk'
                  }
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              {/* Individual App Password (AES-GCM URL Encryption) */}
              {visibility === 'vault' && (
                <div className="space-y-1.5 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-3.5 dark:border-amber-400/20 dark:bg-black/35">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-red-800 dark:text-amber-200">
                    <Lock className="h-3.5 w-3.5" />
                    Individual App Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={appPassword}
                      onChange={(e) => setAppPassword(e.target.value)}
                      placeholder={
                        editingApp?.passwordHash
                          ? 'Leave blank to keep current password'
                          : 'Required to unlock & decrypt URL'
                      }
                      autoComplete="new-password"
                      className={`${inputClass} pr-10 font-mono text-xs`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                    Stored as a SHA-256 hash. APK download URL is encrypted with AES-GCM (PBKDF2) before saving.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Key Highlights{' '}
                  <span className="text-slate-400 dark:text-zinc-500">(comma separated)</span>
                </label>
                <input
                  type="text"
                  value={highlightsRaw}
                  onChange={(e) => setHighlightsRaw(e.target.value)}
                  placeholder="Offline Ready, Dark Glass UI, Zero Ads"
                  className={`${inputClass} text-xs`}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="havyn-cta-vault flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-xs font-semibold transition-all disabled:opacity-65"
                >
                  {editingApp ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {saving
                    ? 'Encrypting & Saving...'
                    : editingApp
                      ? 'Save Changes'
                      : 'Publish to Havyn'}
                </button>
              </div>

              {/* Config Export & Reset */}
              <div className="mt-auto space-y-2.5 border-t border-slate-900/10 pt-4 dark:border-white/10">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Deployment Config ({allApps.length} apps stored locally)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/[0.08] text-xs font-medium text-red-800 transition-colors hover:bg-red-500/[0.15] dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-100 dark:hover:bg-amber-500/20"
                  >
                    {copiedJson ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedJson ? 'Copied JSON' : 'Copy Config JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      onClose();
                    }}
                    className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-900/12 bg-white/70 text-xs font-medium text-slate-700 transition-colors hover:bg-white hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Defaults
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
