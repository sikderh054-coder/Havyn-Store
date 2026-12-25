import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch,
  ChevronDown,
  Eye,
  EyeOff,
  Save,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import {
  GithubSyncConfig,
  clearGithubSyncToken,
  saveGithubSyncConfig,
} from '../utils/githubSync';

export type SyncStatusState =
  | { kind: 'idle' }
  | { kind: 'syncing'; message: string }
  | { kind: 'success'; message: string; commitUrl?: string }
  | { kind: 'error'; message: string };

interface GithubSyncPanelProps {
  config: GithubSyncConfig;
  expanded: boolean;
  status: SyncStatusState;
  onToggleExpanded: () => void;
  onConfigChange: (next: GithubSyncConfig) => void;
  onNotify: (title: string, subtitle?: string, kind?: 'success' | 'info') => void;
}

export function GithubSyncPanel({
  config,
  expanded,
  status,
  onToggleExpanded,
  onConfigChange,
  onNotify,
}: GithubSyncPanelProps) {
  const [draft, setDraft] = useState<GithubSyncConfig>(config);
  const [showToken, setShowToken] = useState(false);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: GithubSyncConfig = {
      owner: draft.owner.trim() || 'sikderh054-coder',
      repo: draft.repo.trim() || 'Havyn-Store',
      path: draft.path.trim().replace(/^\/+/, '') || 'public/apps.json',
      branch: draft.branch.trim() || 'main',
      token: draft.token.trim(),
    };
    saveGithubSyncConfig(cleaned);
    onConfigChange(cleaned);
    onNotify(
      'GitHub sync settings saved',
      cleaned.token
        ? `Target: ${cleaned.owner}/${cleaned.repo}/${cleaned.path}`
        : 'Saved repository path (no token stored yet).',
      'success'
    );
  };

  const handleClearToken = () => {
    const next = clearGithubSyncToken();
    setDraft(next);
    onConfigChange(next);
    onNotify('GitHub token cleared', 'Removed token from this browser.', 'info');
  };

  const inputClass =
    'h-10 w-full rounded-xl border border-slate-900/14 bg-white/80 px-3 font-mono text-xs text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/60 dark:border-white/14 dark:bg-black/55 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/60';

  return (
    <div className="mb-6 space-y-3">
      {/* Live Sync Status Banner */}
      <AnimatePresence mode="wait">
        {status.kind !== 'idle' && (
          <motion.div
            key={status.kind}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-live="polite"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-medium ${
              status.kind === 'syncing'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                : status.kind === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                  : 'border-red-500/35 bg-red-500/12 text-red-800 dark:text-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {status.kind === 'syncing' && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
              {status.kind === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              {status.kind === 'error' && <AlertCircle className="h-4 w-4 shrink-0" />}
              <span>{status.message}</span>
            </div>
            {status.kind === 'success' && status.commitUrl && (
              <a
                href={status.commitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] underline underline-offset-4 hover:opacity-80"
              >
                View commit
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible GitHub Live Sync Settings Card */}
      <div className="havyn-glass-vault overflow-hidden rounded-2xl">
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={expanded}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02] sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <GitBranch className="h-4 w-4 shrink-0 text-red-700 dark:text-amber-300" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-950 dark:text-white sm:text-[13px]">
                GitHub Live Sync Settings
              </div>
              <div className="truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                {config.owner}/{config.repo} · {config.path} ({config.branch}) ·{' '}
                {config.token ? 'Token saved locally' : 'Token required'}
              </div>
            </div>
          </div>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 dark:text-zinc-400 ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-red-500/15 dark:border-amber-400/15"
            >
              <form onSubmit={handleSave} className="space-y-3.5 p-4 sm:p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                      Repo Owner
                    </label>
                    <input
                      type="text"
                      value={draft.owner}
                      onChange={(e) => setDraft((prev) => ({ ...prev, owner: e.target.value }))}
                      placeholder="sikderh054-coder"
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                      Repo Name
                    </label>
                    <input
                      type="text"
                      value={draft.repo}
                      onChange={(e) => setDraft((prev) => ({ ...prev, repo: e.target.value }))}
                      placeholder="Havyn-Store"
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                      File Path
                    </label>
                    <input
                      type="text"
                      value={draft.path}
                      onChange={(e) => setDraft((prev) => ({ ...prev, path: e.target.value }))}
                      placeholder="public/apps.json"
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                      Branch
                    </label>
                    <input
                      type="text"
                      value={draft.branch}
                      onChange={(e) => setDraft((prev) => ({ ...prev, branch: e.target.value }))}
                      placeholder="main"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                    GitHub Personal Access Token{' '}
                    <span className="text-slate-400 dark:text-zinc-500">
                      (stored only in your browser&apos;s localStorage)
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type={showToken ? 'text' : 'password'}
                      value={draft.token}
                      onChange={(e) => setDraft((prev) => ({ ...prev, token: e.target.value }))}
                      placeholder="github_pat_... or ghp_..."
                      autoComplete="off"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((s) => !s)}
                      aria-label={showToken ? 'Hide token' : 'Show token'}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                    >
                      {showToken ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Needs fine-grained Contents (Read &amp; Write) permission on this repository.
                  </p>
                  <div className="flex items-center gap-2">
                    {config.token && (
                      <button
                        type="button"
                        onClick={handleClearToken}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-3.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-500/20 dark:border-red-400/25 dark:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Clear Token
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/15 bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:border-white/20 dark:bg-white dark:text-[#030305] dark:hover:bg-zinc-200"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Settings
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
