import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CloudUpload,
  Loader2,
  Power,
  Megaphone,
  MessageSquareWarning,
  Users,
  Ban,
  RefreshCw,
  Eye,
  EyeOff,
  Copy,
  Check,
  Trash2,
  Plus,
  Sparkles,
  ExternalLink,
  Search,
  Sliders,
  ShieldCheck,
  AlertTriangle,
  ArrowUpCircle,
} from 'lucide-react';
import {
  FirebaseRegistryUser,
  RemoteAppProfile,
  RemoteAppUpdate,
  RemoteBanRecord,
  RemoteControlsPayload,
  RemoteDirectPopup,
} from '../types/remoteControl';
import {
  FIREBASE_RTDB_BASE_URL,
  buildAiStudioConnectPrompt,
  fetchAppControlsFromFirebase,
  fetchFirebaseRegistryUsers,
  formatRemainingCountdown,
  maskApiKey,
  mergeFirebaseControlState,
  parseRemoteControlsPayload,
  publishAppControlsToFirebase,
  sanitizeSlug,
} from '../data/remoteControls';
import { sanitizeDownloadUrl, sanitizeImageUrl } from '../utils/sanitize';
import { fetchRemoteControlsFromGithub, GithubSyncConfig } from '../utils/githubSync';
import { SyncStatusState } from './GithubSyncPanel';
import { BanUserModal } from './BanUserModal';

interface RemoteAppControlViewProps {
  profile: RemoteAppProfile;
  syncStatus: SyncStatusState;
  githubConfig?: GithubSyncConfig;
  onBack: () => void;
  onUpdateProfile: (next: RemoteAppProfile) => void;
  onDeleteProfile?: (id: string) => void;
  onPublishControlsLive: () => void;
  onNotify: (title: string, subtitle?: string, kind?: 'success' | 'info') => void;
  onSyncEntirePayload?: (payload: RemoteControlsPayload) => void;
}

export function RemoteAppControlView({
  profile,
  syncStatus,
  githubConfig,
  onBack,
  onUpdateProfile,
  onDeleteProfile,
  onPublishControlsLive,
  onNotify,
  onSyncEntirePayload,
}: RemoteAppControlViewProps) {
  const [registryUsers, setRegistryUsers] = useState<FirebaseRegistryUser[]>([]);
  const [registryError, setRegistryError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [userTab, setUserTab] = useState<'active' | 'banned'>('active');
  const [userSearch, setUserSearch] = useState('');

  // Track which API keys are temporarily revealed in UI
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Ban modal state
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [banTargetUser, setBanTargetUser] = useState<FirebaseRegistryUser | null>(null);

  // Direct popup composer state
  const [popupUserId, setPopupUserId] = useState('');
  const [popupTitle, setPopupTitle] = useState('Important Notice');
  const [popupMessage, setPopupMessage] = useState('');
  const [popupUrgent, setPopupUrgent] = useState(true);

  // Custom feature toggle composer state
  const [newToggleKey, setNewToggleKey] = useState('');
  const [newToggleLabel, setNewToggleLabel] = useState('');

  // OTA Update Broadcaster state
  const [otaLatestVersion, setOtaLatestVersion] = useState(
    () => profile.appUpdate?.latestVersion || ''
  );
  const [otaDownloadUrl, setOtaDownloadUrl] = useState(
    () => profile.appUpdate?.downloadUrl || ''
  );
  const [otaReleaseNotes, setOtaReleaseNotes] = useState(
    () => profile.appUpdate?.releaseNotes || ''
  );
  const [otaForceUpdate, setOtaForceUpdate] = useState(
    () => Boolean(profile.appUpdate?.forceUpdate)
  );
  const [isBroadcastingOta, setIsBroadcastingOta] = useState(false);

  // Sync OTA fields when switching apps or when Firebase RTDB refreshes profile.appUpdate
  useEffect(() => {
    setOtaLatestVersion(profile.appUpdate?.latestVersion || '');
    setOtaDownloadUrl(profile.appUpdate?.downloadUrl || '');
    setOtaReleaseNotes(profile.appUpdate?.releaseNotes || '');
    setOtaForceUpdate(Boolean(profile.appUpdate?.forceUpdate));
  }, [
    profile.id,
    profile.appUpdate?.latestVersion,
    profile.appUpdate?.downloadUrl,
    profile.appUpdate?.releaseNotes,
    profile.appUpdate?.forceUpdate,
  ]);

  // Live 1s clock for ban countdown timers
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hasKillSwitch = profile.modules.includes('killSwitch');
  const hasNoticeBanner = profile.modules.includes('noticeBanner');
  const hasDirectPopup = profile.modules.includes('directPopup');
  const hasUserRegistry = profile.modules.includes('userRegistry');
  const hasBanSystem = profile.modules.includes('banSystem');
  const hasCustomToggles = profile.modules.includes('customToggles');

  const safeIcon = sanitizeImageUrl(profile.iconUrl);
  const isDefaultAi = profile.id === 'havyn-ai';

  // Stable refs to prevent infinite re-render loops when props update
  const initialFetchDoneRef = useRef(false);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const profileIdRef = useRef(profile.id);
  profileIdRef.current = profile.id;
  const githubConfigRef = useRef(githubConfig);
  githubConfigRef.current = githubConfig;
  const onUpdateProfileRef = useRef(onUpdateProfile);
  onUpdateProfileRef.current = onUpdateProfile;
  const onSyncEntirePayloadRef = useRef(onSyncEntirePayload);
  onSyncEntirePayloadRef.current = onSyncEntirePayload;

  const runSync = useCallback(async () => {
    setIsSyncing(true);
    setRegistryError('');
    try {
      const cfg = githubConfigRef.current;
      const pid = profileIdRef.current || 'havyn-ai';

      const [githubResult, firebaseControlResult, firebaseUsersResult] = await Promise.allSettled([
        cfg ? fetchRemoteControlsFromGithub(cfg) : Promise.resolve(null),
        fetchAppControlsFromFirebase(pid),
        fetchFirebaseRegistryUsers(pid),
      ]);

      const parsedPayload =
        githubResult.status === 'fulfilled' && githubResult.value
          ? parseRemoteControlsPayload(githubResult.value)
          : null;

      const fbControlData =
        firebaseControlResult.status === 'fulfilled' ? firebaseControlResult.value : null;

      if (parsedPayload) {
        const baseApp = parsedPayload.apps[pid] || profileRef.current;
        const mergedApp = mergeFirebaseControlState(baseApp, fbControlData);
        const nextPayload: RemoteControlsPayload = {
          ...parsedPayload,
          apps: {
            ...parsedPayload.apps,
            [pid]: mergedApp,
          },
        };
        if (onSyncEntirePayloadRef.current) {
          onSyncEntirePayloadRef.current(nextPayload);
        } else if (onUpdateProfileRef.current) {
          onUpdateProfileRef.current(mergedApp);
        }
      } else if (fbControlData) {
        const mergedApp = mergeFirebaseControlState(profileRef.current, fbControlData);
        if (onUpdateProfileRef.current) {
          onUpdateProfileRef.current(mergedApp);
        }
      }

      if (firebaseUsersResult.status === 'fulfilled') {
        setRegistryUsers(firebaseUsersResult.value);
        setRegistryError('');
        setLastSyncedAt(Date.now());
      } else {
        setRegistryError(
          firebaseUsersResult.reason instanceof Error
            ? firebaseUsersResult.reason.message
            : 'Unable to fetch Firebase user registry right now.'
        );
      }
    } catch (err) {
      console.warn('[RemoteAppControlView] Sync error:', err);
    } finally {
      // Always reset isSyncing to false so button stops spinning and stays static
      setIsSyncing(false);
    }
  }, []);

  // Run the initial GitHub + Firebase RTDB fetch strictly once when opening the controller
  useEffect(() => {
    if (initialFetchDoneRef.current) return;
    initialFetchDoneRef.current = true;

    setRevealedKeys({});
    setUserTab('active');
    setUserSearch('');
    setPopupUserId('');

    runSync();
  }, [runSync]);

  // When switching between profile bubbles, sync once for the newly selected app
  const currentProfileId = profile.id;
  const lastProfileIdRef = useRef(profile.id);
  useEffect(() => {
    if (lastProfileIdRef.current !== currentProfileId) {
      lastProfileIdRef.current = currentProfileId;
      setRevealedKeys({});
      setUserTab('active');
      setUserSearch('');
      setPopupUserId('');
      runSync();
    }
  }, [currentProfileId, runSync]);

  // Helper to check if a userId is currently banned
  const activeBanIds = useMemo(() => {
    const set = new Set<string>();
    for (const ban of profile.bans) {
      if (ban.expiresAt === null || ban.expiresAt > nowMs) {
        set.add(ban.userId.toLowerCase());
      }
    }
    return set;
  }, [profile.bans, nowMs]);

  const activeUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return registryUsers.filter((u) => {
      if (activeBanIds.has(u.userId.toLowerCase())) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q) ||
        u.deviceId.toLowerCase().includes(q)
      );
    });
  }, [registryUsers, activeBanIds, userSearch]);

  const bannedRecords = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return [...profile.bans]
      .sort((a, b) => b.bannedAt - a.bannedAt)
      .filter((b) => {
        if (!q) return true;
        return (
          b.userId.toLowerCase().includes(q) ||
          (b.userName || '').toLowerCase().includes(q) ||
          b.reason.toLowerCase().includes(q)
        );
      });
  }, [profile.bans, userSearch]);

  const handleCopyPrompt = async () => {
    const prompt = buildAiStudioConnectPrompt(profile);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      onNotify(
        'Connect prompt copied!',
        `Tailored prompt for ${profile.name} (${profile.id}) is ready to paste.`,
        'success'
      );
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      onNotify('Clipboard unavailable', 'Could not copy automatically.', 'info');
    }
  };

  const handleCopyKey = async (userId: string, apiKey: string) => {
    if (!apiKey) return;
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopiedKeyId(userId);
      onNotify('API key copied', `Copied key for ${userId}.`, 'success');
      window.setTimeout(() => setCopiedKeyId(null), 1800);
    } catch {
      onNotify('Clipboard unavailable', 'Could not copy key.', 'info');
    }
  };

  const handleCopyUserId = async (userId: string) => {
    if (!userId) return;
    try {
      await navigator.clipboard.writeText(userId);
      setCopiedUserId(userId);
      onNotify('User ID copied', `Copied ${userId} to clipboard.`, 'success');
      window.setTimeout(() => setCopiedUserId(null), 1800);
    } catch {
      onNotify('Clipboard unavailable', 'Could not copy User ID.', 'info');
    }
  };

  const handleConfirmBan = async (record: RemoteBanRecord) => {
    const nextBans = [
      record,
      ...profile.bans.filter((b) => b.userId.toLowerCase() !== record.userId.toLowerCase()),
    ];
    const nextProfile: RemoteAppProfile = {
      ...profile,
      bans: nextBans,
      updatedAt: new Date().toISOString(),
    };
    onUpdateProfile(nextProfile);
    setUserTab('banned');
    try {
      await publishAppControlsToFirebase(nextProfile);
      onNotify(
        `Banned ${record.userName || record.userId}`,
        'Enforced immediately via Firebase RTDB.',
        'success'
      );
    } catch (err) {
      onNotify(
        `Ban saved locally`,
        err instanceof Error ? err.message : 'Firebase sync failed; retry Publish Live.',
        'info'
      );
    }
  };

  const handleUnban = async (userId: string) => {
    const nextProfile: RemoteAppProfile = {
      ...profile,
      bans: profile.bans.filter((b) => b.userId !== userId),
      updatedAt: new Date().toISOString(),
    };
    onUpdateProfile(nextProfile);
    try {
      await publishAppControlsToFirebase(nextProfile);
      onNotify(`Unbanned ${userId}`, 'Updated live in Firebase RTDB.', 'success');
    } catch (err) {
      onNotify(
        `Unbanned locally`,
        err instanceof Error ? err.message : 'Firebase sync failed; retry Publish Live.',
        'info'
      );
    }
  };

  const handleSendPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = popupUserId.trim();
    const msg = popupMessage.trim();
    if (!targetId || !msg) {
      onNotify('Target ID and message required', 'Enter a userId like HVN-XXXX and popup text.', 'info');
      return;
    }

    const nextPopup: RemoteDirectPopup = {
      id: `pop-${Date.now().toString(36)}`,
      userId: targetId,
      title: popupTitle.trim() || 'Admin Warning',
      message: msg,
      sentAt: Date.now(),
      urgent: popupUrgent,
    };

    const nextProfile: RemoteAppProfile = {
      ...profile,
      popups: [nextPopup, ...profile.popups].slice(0, 50),
      updatedAt: new Date().toISOString(),
    };
    onUpdateProfile(nextProfile);
    setPopupMessage('');
    try {
      await publishAppControlsToFirebase(nextProfile);
      onNotify(
        `Popup sent to ${targetId}`,
        'Delivered live to Firebase RTDB.',
        'success'
      );
    } catch (err) {
      onNotify(
        `Popup queued locally`,
        err instanceof Error ? err.message : 'Firebase sync failed; retry Publish Live.',
        'info'
      );
    }
  };

  const handleRemovePopup = async (popupId: string) => {
    const nextProfile: RemoteAppProfile = {
      ...profile,
      popups: profile.popups.filter((p) => p.id !== popupId),
      updatedAt: new Date().toISOString(),
    };
    onUpdateProfile(nextProfile);
    try {
      await publishAppControlsToFirebase(nextProfile);
    } catch {
      // Non-blocking fallback
    }
  };

  const handleAddCustomToggle = (e: React.FormEvent) => {
    e.preventDefault();
    const key = sanitizeSlug(newToggleKey);
    const label = newToggleLabel.trim() || newToggleKey.trim();
    if (!key || !label) return;
    if (profile.customToggles.some((t) => t.key === key)) {
      onNotify('Duplicate toggle key', `Key "${key}" already exists.`, 'info');
      return;
    }
    onUpdateProfile({
      ...profile,
      customToggles: [...profile.customToggles, { key, label, enabled: false }],
      updatedAt: new Date().toISOString(),
    });
    setNewToggleKey('');
    setNewToggleLabel('');
  };

  const handleBroadcastUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const version = otaLatestVersion.trim();
    const rawUrl = otaDownloadUrl.trim();
    const notes = otaReleaseNotes.trim();

    if (!version) {
      onNotify('Version required', 'Enter latestVersion (e.g. v2.1.0) before broadcasting.', 'info');
      return;
    }

    const safeUrl = rawUrl ? sanitizeDownloadUrl(rawUrl) : '';
    if (rawUrl && !safeUrl) {
      onNotify('Invalid download URL', 'Download URL must start with https://.', 'info');
      return;
    }

    const nextAppUpdate: RemoteAppUpdate = {
      latestVersion: version,
      downloadUrl: safeUrl,
      releaseNotes: notes,
      forceUpdate: otaForceUpdate,
      updatedAt: Date.now(),
    };

    const nextProfile: RemoteAppProfile = {
      ...profile,
      appUpdate: nextAppUpdate,
      updatedAt: new Date().toISOString(),
    };

    setIsBroadcastingOta(true);
    onUpdateProfile(nextProfile);

    try {
      await publishAppControlsToFirebase(nextProfile);
      onNotify(
        `Update ${version} broadcasted`,
        `Saved to appUpdate in /controls/${sanitizeSlug(profile.id) || 'havyn-ai'}.json.`,
        'success'
      );
    } catch (err) {
      onNotify(
        'OTA broadcast failed',
        err instanceof Error ? err.message : 'Unable to write appUpdate to Firebase RTDB.',
        'info'
      );
    } finally {
      setIsBroadcastingOta(false);
    }
  };

  const inputClass =
    'h-10 w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 text-xs text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/50 dark:border-white/12 dark:bg-black/45 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/55';

  return (
    <motion.div
      key={`remote-view-${profile.id}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4"
    >
      {/* Dedicated App Header */}
      <div className="havyn-glass-vault rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-500/45 shadow-[0_0_24px_-6px_rgba(245,158,11,0.5)]">
              {safeIcon ? (
                <img
                  src={safeIcon}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : isDefaultAi ? (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-600 text-white">
                  <Sparkles className="h-6 w-6" />
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-700 to-slate-950 text-lg font-bold text-white">
                  {profile.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
                  {profile.name}
                </h2>
                <span className="rounded-full border border-red-500/20 bg-white/75 px-2.5 py-0.5 font-mono text-[10px] font-medium text-red-800 dark:border-amber-400/25 dark:bg-black/45 dark:text-amber-200">
                  {profile.id}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${
                    profile.appEnabled
                      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                      : 'bg-red-500/20 text-red-800 dark:text-red-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      profile.appEnabled ? 'bg-emerald-500' : 'bg-red-500'
                    }`}
                  />
                  {profile.appEnabled ? 'Online' : 'Offline'}
                </span>
              </div>
              <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                Registry: havyn-db-default-rtdb/users/{sanitizeSlug(profile.id) || 'havyn-ai'}.json
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/75 px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-white dark:border-white/14 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.1]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Store Manager
            </button>

            <button
              type="button"
              disabled={isSyncing}
              onClick={() => runSync()}
              title="Refresh live controls from GitHub and active users from Firebase"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/75 px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-white disabled:opacity-60 dark:border-white/14 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.1]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-amber-500' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Refresh'}
            </button>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-red-500/20 bg-white/70 px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-white dark:border-white/14 dark:bg-black/40 dark:text-zinc-200 dark:hover:bg-black/60"
            >
              {copiedPrompt ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedPrompt ? 'Prompt Copied!' : 'Copy Prompt'}
            </button>

            {onDeleteProfile && !isDefaultAi && (
              <button
                type="button"
                onClick={() => onDeleteProfile(profile.id)}
                title="Delete this custom panel"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-red-700 transition-colors hover:bg-red-500/20 dark:border-red-400/25 dark:text-red-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onPublishControlsLive}
              disabled={syncStatus.kind === 'syncing'}
              className="havyn-cta-vault inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold whitespace-nowrap shadow-[0_0_24px_-6px_rgba(245,158,11,0.55)] transition-all disabled:opacity-70"
            >
              {syncStatus.kind === 'syncing' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              {syncStatus.kind === 'syncing'
                ? 'Publishing...'
                : 'Publish Remote Controls Live'}
            </button>
          </div>
        </div>

        {syncStatus.kind !== 'idle' && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${
              syncStatus.kind === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                : syncStatus.kind === 'error'
                  ? 'border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-200'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
            }`}
          >
            <span>{syncStatus.message}</span>
            {syncStatus.kind === 'success' && syncStatus.commitUrl && (
              <a
                href={syncStatus.commitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] underline underline-offset-2"
              >
                View Commit <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Controls Grid (ONLY renders modules enabled for this app) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {hasKillSwitch && (
          <div className="rounded-3xl border border-slate-900/10 bg-white/70 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#111115]/75">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    profile.appEnabled
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-red-500/20 text-red-700 dark:text-red-300'
                  }`}
                >
                  <Power className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                    Master App Kill-Switch
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Instantly enable or lock access for all users
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={profile.appEnabled}
                onClick={() => {
                  const nextEnabled = !profile.appEnabled;
                  onUpdateProfile({
                    ...profile,
                    appEnabled: nextEnabled,
                    maintenanceMode: !nextEnabled,
                    updatedAt: new Date().toISOString(),
                  });
                }}
                className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border px-3.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                  profile.appEnabled
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                    : 'border-red-500/40 bg-red-600 text-white'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    profile.appEnabled ? 'bg-emerald-500' : 'bg-white'
                  }`}
                />
                {profile.appEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                Maintenance Message (shown when OFF)
              </label>
              <input
                type="text"
                maxLength={220}
                value={profile.maintenanceMessage}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    maintenanceMessage: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                placeholder="Maintenance message shown inside the app..."
                className={inputClass}
              />
            </div>
          </div>
        )}

        {hasNoticeBanner && (
          <div className="rounded-3xl border border-slate-900/10 bg-white/70 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#111115]/75">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <Megaphone className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                    Global Notice Banner
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Broadcast message shown across {profile.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={profile.noticeBanner.enabled}
                onClick={() =>
                  onUpdateProfile({
                    ...profile,
                    noticeBanner: {
                      ...profile.noticeBanner,
                      enabled: !profile.noticeBanner.enabled,
                    },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border px-3.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                  profile.noticeBanner.enabled
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                    : 'border-slate-900/12 bg-slate-900/[0.05] text-slate-600 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400'
                }`}
              >
                {profile.noticeBanner.enabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                Banner Text
              </label>
              <input
                type="text"
                maxLength={180}
                value={profile.noticeBanner.text}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    noticeBanner: {
                      ...profile.noticeBanner,
                      text: e.target.value,
                    },
                    updatedAt: new Date().toISOString(),
                  })
                }
                placeholder={`Announcement inside ${profile.name}...`}
                className={inputClass}
              />
            </div>
          </div>
        )}
      </div>

      {/* Push App Update (OTA) Broadcaster Card */}
      <div className="rounded-3xl border border-slate-900/10 bg-white/70 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#111115]/75">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0071E3]/12 text-[#0071E3] dark:bg-[#0A84FF]/15 dark:text-[#0A84FF]">
              <ArrowUpCircle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Push App Update (OTA)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Writes <span className="font-mono">appUpdate</span> inside{' '}
                <span className="font-mono">/controls/{sanitizeSlug(profile.id) || 'havyn-ai'}.json</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={otaForceUpdate}
            onClick={() => setOtaForceUpdate((prev) => !prev)}
            className={`inline-flex h-8 w-fit cursor-pointer items-center gap-2 rounded-full border px-3.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              otaForceUpdate
                ? 'border-red-500/35 bg-red-500/15 text-red-800 dark:border-red-400/35 dark:text-red-200'
                : 'border-slate-900/12 bg-slate-900/[0.05] text-slate-600 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                otaForceUpdate ? 'bg-red-500' : 'bg-slate-400 dark:bg-zinc-500'
              }`}
            />
            forceUpdate: {otaForceUpdate ? 'ON' : 'OFF'}
          </button>
        </div>

        <form onSubmit={handleBroadcastUpdate} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                latestVersion
              </label>
              <input
                type="text"
                maxLength={32}
                value={otaLatestVersion}
                onChange={(e) => setOtaLatestVersion(e.target.value)}
                placeholder="e.g. v2.1.0"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400">
                downloadUrl
              </label>
              <input
                type="url"
                value={otaDownloadUrl}
                onChange={(e) => setOtaDownloadUrl(e.target.value)}
                placeholder="https://github.com/sikderh054-coder/.../app-release.apk"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400">
              releaseNotes
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={otaReleaseNotes}
              onChange={(e) => setOtaReleaseNotes(e.target.value)}
              placeholder="Performance improvements, bug fixes, and new features..."
              className="w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 py-2.5 text-xs text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/50 dark:border-white/12 dark:bg-black/45 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/55"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              {profile.appUpdate?.updatedAt
                ? `Last broadcasted: ${new Date(profile.appUpdate.updatedAt).toLocaleString()}`
                : 'No OTA update broadcasted yet'}
            </span>
            <button
              type="submit"
              disabled={isBroadcastingOta}
              className="havyn-cta-apple inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold whitespace-nowrap transition-all disabled:opacity-65"
            >
              {isBroadcastingOta ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowUpCircle className="h-3.5 w-3.5" />
              )}
              {isBroadcastingOta ? 'Broadcasting...' : 'Broadcast Update'}
            </button>
          </div>
        </form>
      </div>

      {/* Direct Warning / Urgent Popup */}
      {hasDirectPopup && (
        <div className="rounded-3xl border border-slate-900/10 bg-white/70 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#111115]/75">
          <div className="mb-3.5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/15 text-red-700 dark:text-red-300">
              <MessageSquareWarning className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Direct Warning / Urgent Popup
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Target any specific userId (e.g. HVN-XXXX) with a direct popup alert
              </p>
            </div>
          </div>

          <form onSubmit={handleSendPopup} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={popupUserId}
                onChange={(e) => setPopupUserId(e.target.value)}
                placeholder="Target User ID (HVN-XXXX)"
                className={`${inputClass} font-mono`}
              />
              <input
                type="text"
                maxLength={80}
                value={popupTitle}
                onChange={(e) => setPopupTitle(e.target.value)}
                placeholder="Popup Title"
                className={inputClass}
              />
              <button
                type="button"
                role="switch"
                aria-checked={popupUrgent}
                onClick={() => setPopupUrgent((u) => !u)}
                className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                  popupUrgent
                    ? 'border-red-500/35 bg-red-500/15 text-red-800 dark:text-red-200'
                    : 'border-slate-900/12 bg-white/75 text-slate-600 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {popupUrgent ? 'Urgent Warning' : 'Standard Notice'}
              </button>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                maxLength={280}
                value={popupMessage}
                onChange={(e) => setPopupMessage(e.target.value)}
                placeholder="Write popup message delivered to that specific user..."
                className={`${inputClass} flex-1`}
              />
              <button
                type="submit"
                className="havyn-cta-vault inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold whitespace-nowrap"
              >
                Send Popup
              </button>
            </div>
          </form>

          {profile.popups.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-slate-900/8 pt-3.5 dark:border-white/[0.07]">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Queued Direct Popups ({profile.popups.length})
              </div>
              <div className="space-y-1.5">
                {profile.popups.slice(0, 6).map((pop) => (
                  <div
                    key={pop.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-900/8 bg-white/60 px-3 py-2 text-xs dark:border-white/[0.07] dark:bg-black/35"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-red-700 dark:text-amber-300">
                          {pop.userId}
                        </span>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {pop.title}
                        </span>
                        {pop.urgent && (
                          <span className="rounded bg-red-500/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-red-700 dark:text-red-300">
                            Urgent
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-zinc-400">
                        {pop.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePopup(pop.id)}
                      aria-label="Remove popup"
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Custom Feature Toggles Module */}
      {hasCustomToggles && (
        <div className="rounded-3xl border border-slate-900/10 bg-white/70 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#111115]/75">
          <div className="mb-3.5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                Custom Feature Toggles
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Manage custom boolean feature flags for {profile.name}
              </p>
            </div>
          </div>

          <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {profile.customToggles.map((toggle) => (
              <div
                key={toggle.key}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-900/8 bg-white/60 px-3.5 py-2.5 dark:border-white/[0.08] dark:bg-black/35"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {toggle.label}
                  </div>
                  <div className="truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                    {toggle.key}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={toggle.enabled}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        customToggles: profile.customToggles.map((t) =>
                          t.key === toggle.key ? { ...t, enabled: !t.enabled } : t
                        ),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`h-7 cursor-pointer rounded-full border px-2.5 font-mono text-[10px] font-semibold uppercase ${
                      toggle.enabled
                        ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-900/12 bg-slate-900/[0.05] text-slate-600 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400'
                    }`}
                  >
                    {toggle.enabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        customToggles: profile.customToggles.filter((t) => t.key !== toggle.key),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-300"
                    aria-label={`Delete ${toggle.label}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCustomToggle} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newToggleKey}
              onChange={(e) => setNewToggleKey(e.target.value)}
              placeholder="toggle-key"
              className={`${inputClass} font-mono sm:max-w-[180px]`}
            />
            <input
              type="text"
              value={newToggleLabel}
              onChange={(e) => setNewToggleLabel(e.target.value)}
              placeholder="Feature display label"
              className={`${inputClass} flex-1`}
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full border border-slate-900/14 bg-white/80 px-4 text-xs font-semibold text-slate-900 hover:bg-white dark:border-white/14 dark:bg-white/[0.06] dark:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Toggle
            </button>
          </form>
        </div>
      )}

      {/* Live Active Users Registry & Separate Banned Users Tab */}
      {(hasUserRegistry || hasBanSystem) && (
        <div className="rounded-3xl border border-slate-900/10 bg-white/70 p-5 backdrop-blur-xl dark:border-white/10 dark:bg-[#111115]/75">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Tabs: Active Users / Banned Users */}
            <div className="inline-flex w-fit items-center gap-1 rounded-full border border-slate-900/10 bg-slate-900/[0.04] p-1 dark:border-white/10 dark:bg-black/40">
              <button
                type="button"
                onClick={() => setUserTab('active')}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  userTab === 'active'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-[#030305]'
                    : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Active Users ({activeUsers.length})
              </button>
              {hasBanSystem && (
                <button
                  type="button"
                  onClick={() => setUserTab('banned')}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    userTab === 'banned'
                      ? 'bg-red-600 text-white'
                      : 'text-slate-600 hover:text-red-700 dark:text-zinc-400 dark:hover:text-red-300'
                  }`}
                >
                  <Ban className="h-3.5 w-3.5" />
                  Banned Users ({profile.bans.length})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Filter name or ID..."
                  className="h-9 w-44 rounded-full border border-slate-900/12 bg-white/80 pl-8 pr-3 text-xs text-slate-950 outline-none focus:border-red-500/50 dark:border-white/12 dark:bg-black/45 dark:text-white"
                />
              </div>

              {hasBanSystem && (
                <button
                  type="button"
                  onClick={() => {
                    setBanTargetUser(null);
                    setBanModalOpen(true);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Ban ID
                </button>
              )}

              {hasUserRegistry && (
                <button
                  type="button"
                  onClick={() => runSync()}
                  disabled={isSyncing}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/80 px-3 text-xs font-medium text-slate-800 hover:bg-white disabled:opacity-60 dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.1]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  {isSyncing ? 'Syncing...' : 'Refresh'}
                </button>
              )}
            </div>
          </div>

          {lastSyncedAt && userTab === 'active' && (
            <div className="mb-3 truncate font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              Synced from {FIREBASE_RTDB_BASE_URL}/users/{sanitizeSlug(profile.id) || 'havyn-ai'}.json at{' '}
              {new Date(lastSyncedAt).toLocaleTimeString()}
            </div>
          )}

          <AnimatePresence mode="wait">
            {userTab === 'active' ? (
              <motion.div
                key="tab-active"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-2.5"
              >
                {registryError ? (
                  <div className="rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-6 text-center text-xs text-red-700 dark:text-red-300">
                    {registryError}
                  </div>
                ) : isSyncing && registryUsers.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500 dark:text-zinc-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Fetching live users from Firebase...
                  </div>
                ) : activeUsers.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-900/15 bg-white/40 px-4 py-10 text-center dark:border-white/12 dark:bg-black/25">
                    <ShieldCheck className="mx-auto mb-2 h-6 w-6 text-slate-400 dark:text-zinc-500" />
                    <div className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      No active users registered yet in Firebase.
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-zinc-500">
                      Waiting for JSON user records at /users/{sanitizeSlug(profile.id) || 'havyn-ai'}.json
                    </p>
                  </div>
                ) : (
                  activeUsers.map((user) => {
                    const isRevealed = Boolean(revealedKeys[user.userId]);
                    const isCopied = copiedKeyId === user.userId;
                    const displayMasked = user.apiKey
                      ? maskApiKey(user.apiKey)
                      : user.maskedKey || user.keyHash || 'Protected';
                    const hasRevealable = Boolean(user.apiKey || user.keyHash);
                    const copyValue = user.apiKey || user.keyHash || '';
                    const revealedText = user.apiKey
                      ? user.apiKey
                      : user.keyHash
                        ? `${displayMasked} · hash: ${user.keyHash.slice(0, 16)}...`
                        : displayMasked;
                    return (
                      <div
                        key={user.userId}
                        className="flex flex-col gap-3 rounded-2xl border border-slate-900/10 bg-white/75 p-4 dark:border-white/[0.08] dark:bg-black/35 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-950 dark:text-white">
                              {user.userName}
                            </span>
                            <span className="rounded-md bg-slate-900/[0.06] px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 dark:bg-white/[0.08] dark:text-amber-200">
                              {user.userId}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                              {user.deviceId}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
                              {new Date(user.timestamp).toLocaleString()}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                            <span className="break-all rounded-lg border border-slate-900/10 bg-slate-900/[0.03] px-2 py-1 dark:border-white/10 dark:bg-black/45">
                              {isRevealed ? revealedText : displayMasked}
                            </span>
                            {hasRevealable && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedKeys((prev) => ({
                                      ...prev,
                                      [user.userId]: !prev[user.userId],
                                    }))
                                  }
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-900/10 bg-white/80 px-2 text-[10px] font-medium text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300"
                                >
                                  {isRevealed ? (
                                    <EyeOff className="h-3 w-3" />
                                  ) : (
                                    <Eye className="h-3 w-3" />
                                  )}
                                  {isRevealed ? 'Hide' : 'Reveal'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyKey(user.userId, copyValue)}
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-900/10 bg-white/80 px-2 text-[10px] font-medium text-slate-700 hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300"
                                >
                                  {isCopied ? (
                                    <Check className="h-3 w-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                  {isCopied ? 'Copied' : user.apiKey ? 'Copy' : 'Copy Hash'}
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyUserId(user.userId)}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/80 px-3 text-xs font-medium text-slate-800 hover:bg-white dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.1]"
                          >
                            {copiedUserId === user.userId ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedUserId === user.userId ? 'Copied ID' : 'Copy ID'}
                          </button>

                          {hasDirectPopup && (
                            <button
                              type="button"
                              onClick={() => {
                                setPopupUserId(user.userId);
                                onNotify(
                                  `Selected ${user.userId}`,
                                  'Type your warning message in Direct Popup above.',
                                  'info'
                                );
                              }}
                              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/80 px-3 text-xs font-medium text-slate-800 hover:bg-white dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-200"
                            >
                              <MessageSquareWarning className="h-3.5 w-3.5" />
                              Warn
                            </button>
                          )}
                          {hasBanSystem && (
                            <button
                              type="button"
                              onClick={() => {
                                setBanTargetUser(user);
                                setBanModalOpen(true);
                              }}
                              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Ban
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </motion.div>
            ) : (
              <motion.div
                key="tab-banned"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-2.5"
              >
                {bannedRecords.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-900/15 bg-white/40 px-4 py-10 text-center dark:border-white/12 dark:bg-black/25">
                    <ShieldCheck className="mx-auto mb-2 h-6 w-6 text-emerald-500/75" />
                    <div className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      No users are currently banned.
                    </div>
                  </div>
                ) : (
                  bannedRecords.map((ban) => {
                    const countdown = formatRemainingCountdown(ban.expiresAt, nowMs);
                    const isExpired = countdown === 'Expired';
                    const isPerm = ban.expiresAt === null;

                    return (
                      <div
                        key={ban.userId}
                        className="flex flex-col gap-3 rounded-2xl border border-red-500/20 bg-red-500/[0.045] p-4 dark:border-red-400/20 dark:bg-red-950/20 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-950 dark:text-white">
                              {ban.userName || ban.userId}
                            </span>
                            <span className="rounded-md bg-red-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-red-800 dark:text-red-200">
                              {ban.userId}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tabular-nums ${
                                isPerm
                                  ? 'bg-red-600 text-white'
                                  : isExpired
                                    ? 'bg-slate-500/20 text-slate-700 dark:text-zinc-300'
                                    : 'bg-amber-500/20 text-amber-900 dark:text-amber-200'
                              }`}
                            >
                              {isPerm ? 'Permanent Ban' : isExpired ? 'Expired' : `${countdown} left`}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 dark:text-zinc-300">
                            Reason: <span className="font-medium">{ban.reason}</span>
                          </div>
                          {ban.apiKeyMasked && (
                            <div className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                              Key: {ban.apiKeyMasked}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleUnban(ban.userId)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-4 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/22 dark:text-emerald-200"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Unban Now
                        </button>
                      </div>
                    );
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <BanUserModal
        open={banModalOpen}
        targetUser={banTargetUser}
        onClose={() => setBanModalOpen(false)}
        onConfirmBan={handleConfirmBan}
      />
    </motion.div>
  );
}
