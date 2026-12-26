import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Ban, Clock } from 'lucide-react';
import { FirebaseRegistryUser, RemoteBanRecord } from '../types/remoteControl';
import { maskApiKey } from '../data/remoteControls';

interface BanUserModalProps {
  open: boolean;
  targetUser: FirebaseRegistryUser | null;
  manualMode?: boolean;
  onClose: () => void;
  onConfirmBan: (record: RemoteBanRecord) => void;
}

type DurationPreset = '10' | '20' | '30' | '60' | '1440' | 'custom' | 'permanent';

const DURATION_OPTIONS: { id: DurationPreset; label: string }[] = [
  { id: '10', label: '10 Minutes' },
  { id: '20', label: '20 Minutes' },
  { id: '30', label: '30 Minutes' },
  { id: '60', label: '1 Hour' },
  { id: '1440', label: '24 Hours' },
  { id: 'custom', label: 'Custom Minutes' },
  { id: 'permanent', label: 'Permanent Ban' },
];

const REASON_PRESETS = [
  'API Key Abuse / Spam',
  'Terms Violation',
  'Suspicious Activity',
  'Unauthorized Access Attempt',
  'Temporary Cooldown',
  'Other (Custom)',
];

export function BanUserModal({
  open,
  targetUser,
  manualMode = false,
  onClose,
  onConfirmBan,
}: BanUserModalProps) {
  const [manualUserId, setManualUserId] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [duration, setDuration] = useState<DurationPreset>('30');
  const [customMinutes, setCustomMinutes] = useState('45');
  const [reasonPreset, setReasonPreset] = useState(REASON_PRESETS[0]);
  const [customReason, setCustomReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setManualUserId('');
    setManualName('');
    setManualKey('');
    setDuration('30');
    setCustomMinutes('45');
    setReasonPreset(REASON_PRESETS[0]);
    setCustomReason('');
    setError('');
  }, [open, targetUser, manualMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const userId = (targetUser?.userId || manualUserId).trim();
    if (!userId) {
      setError('Enter a valid User ID (e.g. HVN-XXXX) or API key identifier.');
      return;
    }

    let expiresAt: number | null = null;
    if (duration !== 'permanent') {
      const mins =
        duration === 'custom' ? Number.parseInt(customMinutes, 10) : Number.parseInt(duration, 10);
      if (!Number.isFinite(mins) || mins <= 0) {
        setError('Enter a positive number of minutes.');
        return;
      }
      expiresAt = Date.now() + mins * 60 * 1000;
    }

    const finalReason =
      customReason.trim() ||
      (reasonPreset === 'Other (Custom)' ? 'Blocked by administrator' : reasonPreset);

    onConfirmBan({
      userId,
      userName: (targetUser?.userName || targetUser?.name || manualName).trim() || undefined,
      deviceId: targetUser?.deviceId || undefined,
      apiKeyMasked: targetUser?.apiKey
        ? maskApiKey(targetUser.apiKey)
        : targetUser?.maskedKey && targetUser.maskedKey !== 'Hidden'
          ? targetUser.maskedKey
          : manualKey.trim()
            ? maskApiKey(manualKey)
            : undefined,
      reason: finalReason,
      bannedAt: Date.now(),
      expiresAt,
    });
    onClose();
  };

  const inputClass =
    'h-10 w-full rounded-xl border border-slate-900/14 bg-white/80 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-black/55 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/60';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Ban User or API Key"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-md dark:bg-black/82"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="havyn-glass-vault w-full max-w-md overflow-hidden rounded-3xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-red-500/15 px-5 py-4 dark:border-amber-400/15">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-300">
                  <Ban className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                    {targetUser ? `Ban ${targetUser.name}` : 'Ban User / API Key'}
                  </h3>
                  {targetUser && (
                    <div className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                      {targetUser.userId} · {targetUser.deviceId}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close ban modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/12 bg-white/70 text-slate-700 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {!targetUser && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      User ID (e.g. HVN-XXXX)
                    </label>
                    <input
                      type="text"
                      required
                      value={manualUserId}
                      onChange={(e) => setManualUserId(e.target.value)}
                      placeholder="HVN-1042"
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                        Name (optional)
                      </label>
                      <input
                        type="text"
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                        placeholder="User name"
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                        API Key (optional)
                      </label>
                      <input
                        type="text"
                        value={manualKey}
                        onChange={(e) => setManualKey(e.target.value)}
                        placeholder="sk-..."
                        className={`${inputClass} font-mono text-xs`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Duration Presets */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-zinc-300">
                  <Clock className="h-3.5 w-3.5 text-red-600 dark:text-amber-300" />
                  Ban Duration
                </label>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {DURATION_OPTIONS.map((opt) => {
                    const active = duration === opt.id;
                    const isPerm = opt.id === 'permanent';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDuration(opt.id)}
                        className={`h-9 cursor-pointer rounded-xl border px-2 text-[11px] font-semibold transition-colors ${
                          active
                            ? isPerm
                              ? 'border-red-600 bg-red-600 text-white'
                              : 'border-amber-500 bg-amber-500 text-slate-950 dark:bg-amber-400'
                            : 'border-slate-900/12 bg-white/75 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.09]'
                        } ${isPerm ? 'col-span-2 sm:col-span-1' : ''}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {duration === 'custom' && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      min={1}
                      max={525600}
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(e.target.value)}
                      className={`${inputClass} max-w-[140px] font-mono text-xs`}
                    />
                    <span className="text-xs text-slate-600 dark:text-zinc-400">minutes</span>
                  </div>
                )}
              </div>

              {/* Reason Preset Dropdown + Custom Text */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Ban Reason
                </label>
                <select
                  value={reasonPreset}
                  onChange={(e) => setReasonPreset(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-900/14 bg-white px-3 text-xs text-slate-950 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-[#0b0607] dark:text-white dark:focus:border-amber-300/60"
                >
                  {REASON_PRESETS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={140}
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Optional custom reason shown to the user..."
                  className={`${inputClass} text-xs`}
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-300">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 cursor-pointer rounded-full border border-slate-900/12 bg-white/75 px-4 text-xs font-medium text-slate-700 hover:bg-white dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-5 text-xs font-semibold text-white shadow-lg shadow-red-600/25 transition-colors hover:bg-red-700"
                >
                  <Ban className="h-3.5 w-3.5" />
                  {duration === 'permanent' ? 'Confirm Permanent Ban' : 'Apply Temporary Ban'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
