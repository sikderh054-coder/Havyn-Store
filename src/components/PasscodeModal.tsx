import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Eye, EyeOff, ArrowRight, Fingerprint, ShieldAlert } from 'lucide-react';
import {
  MAX_AUTH_ATTEMPTS,
  clearLockoutState,
  formatRemainingTime,
  getLockoutState,
  recordFailedAttempt,
  sha256Hex,
} from '../utils/crypto';

interface PasscodeModalProps {
  open: boolean;
  scopeKey: string;
  targetHash: string;
  kicker: string;
  title: string;
  description: string;
  onClose: () => void;
  onUnlock: (enteredPassword: string) => Promise<void> | void;
}

export function PasscodeModal({
  open,
  scopeKey,
  targetHash,
  kicker,
  title,
  description,
  onClose,
  onUnlock,
}: PasscodeModalProps) {
  const [value, setValue] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState('');
  const [shakeTick, setShakeTick] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [lockedRemainingMs, setLockedRemainingMs] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync lockout state whenever modal opens or scope changes
  useEffect(() => {
    if (!open) return;
    setValue('');
    setError('');
    setShowKey(false);
    setVerifying(false);

    const state = getLockoutState(scopeKey);
    if (state.lockedUntil && Date.now() < state.lockedUntil) {
      setLockedRemainingMs(state.lockedUntil - Date.now());
    } else {
      setLockedRemainingMs(0);
      const t = setTimeout(() => inputRef.current?.focus(), 140);
      return () => clearTimeout(t);
    }
  }, [open, scopeKey]);

  // Countdown tick while locked out
  useEffect(() => {
    if (!open || lockedRemainingMs <= 0) return;
    const interval = window.setInterval(() => {
      const state = getLockoutState(scopeKey);
      if (state.lockedUntil && Date.now() < state.lockedUntil) {
        setLockedRemainingMs(state.lockedUntil - Date.now());
      } else {
        setLockedRemainingMs(0);
        setError('');
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [open, lockedRemainingMs, scopeKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const isLockedOut = lockedRemainingMs > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut) return;

    if (!value.trim()) {
      setError('Enter passcode to continue.');
      setShakeTick((s) => s + 1);
      return;
    }

    setVerifying(true);
    setError('');

    try {
      const enteredHash = await sha256Hex(value);
      if (enteredHash === targetHash) {
        clearLockoutState(scopeKey);
        await onUnlock(value);
        setVerifying(false);
      } else {
        const nextState = recordFailedAttempt(scopeKey);
        setVerifying(false);
        setValue('');
        setShakeTick((s) => s + 1);
        if (nextState.lockedUntil && Date.now() < nextState.lockedUntil) {
          setLockedRemainingMs(nextState.lockedUntil - Date.now());
          setError('Too many failed attempts. Locked for 5 minutes.');
        } else {
          const left = Math.max(0, MAX_AUTH_ATTEMPTS - nextState.attempts);
          setError(
            `Invalid passcode. ${left} ${left === 1 ? 'attempt' : 'attempts'} remaining.`
          );
          inputRef.current?.focus();
        }
      }
    } catch {
      setVerifying(false);
      setError('Verification failed. Please retry.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-lg dark:bg-black/85"
        >
          <motion.div
            key={shakeTick}
            initial={shakeTick > 0 ? { x: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            animate={
              shakeTick > 0
                ? { x: [0, -10, 10, -7, 7, -3, 3, 0], opacity: 1, scale: 1, y: 0 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={
              shakeTick > 0
                ? { duration: 0.4 }
                : { type: 'spring', stiffness: 360, damping: 32 }
            }
            onClick={(e) => e.stopPropagation()}
            className="havyn-modal-glass relative w-full max-w-sm overflow-hidden rounded-3xl p-6 sm:p-7"
          >
            {/* Top specular hairline */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-px ${
                isLockedOut || error
                  ? 'bg-gradient-to-r from-transparent via-red-500/65 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-amber-400/55 to-transparent'
              }`}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close passcode modal"
              className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-900/10 bg-slate-900/[0.04] text-slate-600 transition-colors hover:bg-slate-900/[0.1] hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:bg-white/[0.1] dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Biometric Optical Ring */}
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <svg
                  viewBox="0 0 80 80"
                  className="animate-scanner-slow absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    fill="none"
                    stroke={
                      isLockedOut || error
                        ? 'rgba(239,68,68,0.5)'
                        : 'rgba(148,163,184,0.35)'
                    }
                    strokeWidth="1"
                    strokeDasharray="10 8"
                  />
                </svg>
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition-colors ${
                    isLockedOut || error
                      ? 'border-red-500/45 bg-red-500/10 text-red-600 dark:text-red-300'
                      : verifying
                        ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-200'
                        : 'border-slate-900/12 bg-slate-900/[0.05] text-slate-900 dark:border-white/15 dark:bg-white/[0.05] dark:text-white'
                  }`}
                >
                  {isLockedOut ? (
                    <ShieldAlert className="h-7 w-7" />
                  ) : (
                    <Fingerprint className="h-7 w-7" />
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1 text-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-zinc-400">
                {kicker}
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
                {title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400">{description}</p>
            </div>

            {isLockedOut ? (
              <div className="mt-5 rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-center">
                <div className="font-mono text-xs font-semibold uppercase tracking-wider text-red-700 dark:text-red-300">
                  Security Lockout Active
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums dark:text-white">
                  {formatRemainingTime(lockedRemainingMs)}
                </div>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-zinc-300">
                  3 failed attempts reached. Please wait before trying again.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div className="relative">
                  <input
                    ref={inputRef}
                    type={showKey ? 'text' : 'password'}
                    value={value}
                    onChange={(e) => {
                      setValue(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Enter passcode"
                    autoComplete="off"
                    className={`h-11 w-full rounded-xl border bg-white/80 pl-4 pr-11 font-mono text-sm tracking-wide text-slate-950 placeholder:text-slate-400 outline-none transition-colors dark:bg-black/55 dark:text-white dark:placeholder:text-zinc-500 ${
                      error
                        ? 'border-red-500/60 focus:border-red-500'
                        : 'border-slate-900/15 focus:border-slate-900/45 dark:border-white/14 dark:focus:border-amber-300/60'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    aria-label={showKey ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-center font-mono text-[11px] text-red-600 dark:text-red-300"
                  >
                    {error}
                  </p>
                )}

                <motion.button
                  type="submit"
                  disabled={verifying}
                  whileTap={{ scale: 0.98 }}
                  className="havyn-cta-silver flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-xs font-semibold transition-all disabled:opacity-65"
                >
                  <span>{verifying ? 'Verifying hash...' : 'Verify & Unlock'}</span>
                  {!verifying && <ArrowRight className="h-3.5 w-3.5" />}
                </motion.button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
