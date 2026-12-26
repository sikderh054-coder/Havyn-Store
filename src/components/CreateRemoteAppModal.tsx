import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ImagePlus,
  Copy,
  Check,
  Plus,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { ControlModuleId, RemoteAppProfile, RemoteCustomToggle } from '../types/remoteControl';
import {
  ALL_CONTROL_MODULES,
  buildAiStudioConnectPrompt,
  sanitizeNtfyTopic,
  sanitizeSlug,
} from '../data/remoteControls';
import { fileToSafeBase64Image, sanitizeImageUrl } from '../utils/sanitize';

interface CreateRemoteAppModalProps {
  open: boolean;
  existingIds: string[];
  onClose: () => void;
  onCreate: (profile: RemoteAppProfile) => void;
  onNotify: (title: string, subtitle?: string, kind?: 'success' | 'info') => void;
}

export function CreateRemoteAppModal({
  open,
  existingIds,
  onClose,
  onCreate,
  onNotify,
}: CreateRemoteAppModalProps) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [iconUrl, setIconUrl] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [ntfyTopic, setNtfyTopic] = useState('');
  const [modules, setModules] = useState<ControlModuleId[]>(
    ALL_CONTROL_MODULES.filter((m) => m.defaultChecked).map((m) => m.id)
  );
  const [customTogglesRaw, setCustomTogglesRaw] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setSlug('');
    setSlugEdited(false);
    setIconUrl('');
    setUploadingIcon(false);
    setNtfyTopic('');
    setModules(ALL_CONTROL_MODULES.filter((m) => m.defaultChecked).map((m) => m.id));
    setCustomTogglesRaw('');
    setCopiedPrompt(false);
    setError('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const parseCustomToggles = (): RemoteCustomToggle[] => {
    return customTogglesRaw
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [rawKey, ...rest] = entry.split(':');
        const key = sanitizeSlug(rawKey || '');
        const label = rest.join(':').trim() || rawKey.trim();
        return { key, label, enabled: false };
      })
      .filter((t) => t.key && t.label);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugEdited) {
      setSlug(sanitizeSlug(val));
    }
    if (error) setError('');
  };

  const handleIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIcon(true);
    try {
      const encoded = await fileToSafeBase64Image(file, 256);
      setIconUrl(encoded);
      onNotify('Icon ready', 'Compressed profile photo attached.', 'success');
    } catch {
      onNotify('Unsupported image', 'Use PNG, JPG, WebP, or GIF.', 'info');
    } finally {
      setUploadingIcon(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const toggleModule = (id: ControlModuleId) => {
    setModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyPrompt = async () => {
    const effectiveSlug = sanitizeSlug(slug || name) || 'my-app';
    const prompt = buildAiStudioConnectPrompt({
      id: effectiveSlug,
      name: name.trim() || 'My App',
      ntfyTopic: sanitizeNtfyTopic(ntfyTopic),
      modules: modules.length > 0 ? modules : ['killSwitch'],
      customToggles: parseCustomToggles(),
    });

    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      onNotify('Connect prompt copied!', `Paste into AI Studio when building ${name.trim() || effectiveSlug}.`, 'success');
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      onNotify('Clipboard unavailable', 'Unable to copy automatically.', 'info');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = sanitizeSlug(slug || name);
    if (!cleanName) {
      setError('Enter an app name.');
      return;
    }
    if (!cleanSlug) {
      setError('Enter a valid App ID slug (letters, numbers, hyphens).');
      return;
    }
    if (existingIds.includes(cleanSlug)) {
      setError(`An admin panel with ID "${cleanSlug}" already exists.`);
      return;
    }
    if (modules.length === 0) {
      setError('Select at least one control module.');
      return;
    }

    const safeIcon = sanitizeImageUrl(iconUrl);
    if (iconUrl.trim() && !safeIcon) {
      setError('Icon URL must be a valid https:// link or uploaded image.');
      return;
    }

    const newProfile: RemoteAppProfile = {
      id: cleanSlug,
      name: cleanName,
      iconUrl: safeIcon || undefined,
      ntfyTopic: sanitizeNtfyTopic(ntfyTopic) || undefined,
      modules,
      appEnabled: true,
      maintenanceMessage: `${cleanName} is undergoing brief scheduled maintenance. Please try again shortly.`,
      noticeBanner: { enabled: false, text: '' },
      bans: [],
      popups: [],
      customToggles: modules.includes('customToggles') ? parseCustomToggles() : [],
      updatedAt: new Date().toISOString(),
    };

    onCreate(newProfile);
    onClose();
  };

  const safePreviewIcon = sanitizeImageUrl(iconUrl);
  const inputClass =
    'h-10 w-full rounded-xl border border-slate-900/14 bg-white/80 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-black/55 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/60';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Create New Admin Panel"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-md dark:bg-black/82"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="havyn-glass-vault flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-red-500/15 px-5 py-4 dark:border-amber-400/15 sm:px-6">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-red-700 dark:text-amber-300">
                  No-Code Controller Builder
                </div>
                <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                  Create New Admin Panel
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close builder modal"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white/70 text-slate-700 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6"
            >
              {/* Profile Photo / Icon Upload */}
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-red-500/30 bg-gradient-to-br from-slate-800 to-slate-950 text-white dark:border-amber-400/35">
                  {safePreviewIcon ? (
                    <img
                      src={safePreviewIcon}
                      alt="App icon preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Sparkles className="h-6 w-6 text-amber-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingIcon}
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/14 bg-white/80 px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-white disabled:opacity-60 dark:border-white/14 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/[0.12]"
                    >
                      {uploadingIcon ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      {uploadingIcon ? 'Processing...' : 'Upload Photo'}
                    </button>
                    {iconUrl && (
                      <button
                        type="button"
                        onClick={() => setIconUrl('')}
                        className="cursor-pointer text-xs text-slate-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-300"
                      >
                        Clear
                      </button>
                    )}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleIconFile}
                      className="hidden"
                    />
                  </div>
                  <input
                    type="text"
                    value={iconUrl.startsWith('data:image/') ? '' : iconUrl}
                    onChange={(e) => setIconUrl(e.target.value)}
                    placeholder={
                      iconUrl.startsWith('data:image/')
                        ? 'Uploaded photo attached'
                        : 'Or paste https:// icon URL'
                    }
                    className={`${inputClass} h-9 font-mono text-[11px]`}
                  />
                </div>
              </div>

              {/* App Name & Slug */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    App Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Havyn VPN"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    App ID (slug)
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(sanitizeSlug(e.target.value));
                      if (error) setError('');
                    }}
                    placeholder="havyn-vpn"
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>
              </div>

              {/* Optional ntfy Registry Topic */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  ntfy Registry Topic{' '}
                  <span className="text-slate-400 dark:text-zinc-500">(optional)</span>
                </label>
                <input
                  type="text"
                  value={ntfyTopic}
                  onChange={(e) => setNtfyTopic(e.target.value)}
                  placeholder="havyn-vpn-registry-hasib"
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              {/* Supported Control Modules Checkboxes */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Supported Control Modules
                </div>
                <div className="space-y-2 rounded-2xl border border-slate-900/10 bg-slate-900/[0.025] p-3 dark:border-white/10 dark:bg-black/30">
                  {ALL_CONTROL_MODULES.map((mod) => {
                    const checked = modules.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className="flex cursor-pointer items-start gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-white/60 dark:hover:bg-white/[0.04]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(mod.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-amber-500"
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-slate-900 dark:text-white">
                            {mod.label}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-zinc-400">
                            {mod.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {modules.includes('customToggles') && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Initial Custom Toggle Keys{' '}
                    <span className="text-slate-400 dark:text-zinc-500">(key:Label, comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    value={customTogglesRaw}
                    onChange={(e) => setCustomTogglesRaw(e.target.value)}
                    placeholder="pro-mode:Pro Mode, beta-ui:Beta UI"
                    className={`${inputClass} font-mono text-[11px]`}
                  />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
                >
                  {error}
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-red-500/25 bg-white/80 px-4 text-xs font-semibold text-red-800 whitespace-nowrap transition-colors hover:bg-white dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-100 dark:hover:bg-amber-500/20"
                >
                  {copiedPrompt ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedPrompt ? 'Prompt Copied!' : 'Copy AI Studio Connect Prompt'}
                </button>

                <button
                  type="submit"
                  className="havyn-cta-vault inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold whitespace-nowrap transition-all"
                >
                  <Plus className="h-4 w-4" />
                  Create Admin Panel
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
