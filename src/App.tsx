import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  Lock,
  ShieldAlert,
  Copy,
  Check,
  X,
  Instagram,
  ArrowUpRight,
  ArrowLeft,
  CloudUpload,
  Loader2,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { AppViewMode, FilterCategory, HavynApp, StoreNotice } from './types/havyn';
import { RemoteAppProfile, RemoteControlsPayload } from './types/remoteControl';
import {
  DEFAULT_STORE_NOTICE,
  loadStoredApps,
  loadStoredNotice,
  loadStoredTheme,
  parseCatalogPayload,
  resetStoredApps,
  sanitizeApp,
  saveStoredApps,
  saveStoredNotice,
  saveStoredTheme,
} from './data/initialApps';
import {
  DEFAULT_HAVYN_AI_PROFILE,
  fetchAppControlsFromFirebase,
  loadStoredRemoteControls,
  mergeFirebaseControlState,
  parseRemoteControlsPayload,
  publishAppControlsToFirebase,
  saveStoredRemoteControls,
} from './data/remoteControls';
import { MASTER_ADMIN_SHA256, decryptUrlAesGcm } from './utils/crypto';
import { sanitizeDownloadUrl } from './utils/sanitize';
import {
  GithubSyncConfig,
  fetchRemoteControlsFromGithub,
  loadGithubSyncConfig,
  publishAppsToGithub,
  publishRemoteControlsToGithub,
} from './utils/githubSync';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { TopNav } from './components/TopNav';
import { MobileDock } from './components/MobileDock';
import { AppCard } from './components/AppCard';
import { PreviewModal } from './components/PreviewModal';
import { QrShareModal } from './components/QrShareModal';
import { PasscodeModal } from './components/PasscodeModal';
import { AdminDrawer } from './components/AdminDrawer';
import { DownloadToast, ToastState } from './components/DownloadToast';
import { GithubSyncPanel, SyncStatusState } from './components/GithubSyncPanel';
import { RemoteControlHubBar } from './components/RemoteControlHubBar';
import { CreateRemoteAppModal } from './components/CreateRemoteAppModal';
import { RemoteAppControlView } from './components/RemoteAppControlView';

const FILTER_CATEGORIES: FilterCategory[] = ['All', 'Utilities', 'Tools', 'Security', 'Games'];

export default function App() {
  const [apps, setApps] = useState<HavynApp[]>(() => loadStoredApps());
  const [notice, setNotice] = useState<StoreNotice>(() => loadStoredNotice());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadStoredTheme());
  const [viewMode, setViewMode] = useState<AppViewMode>('store');
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [previewApp, setPreviewApp] = useState<HavynApp | null>(null);
  const [qrApp, setQrApp] = useState<HavynApp | null>(null);

  // Per-app unlock map: appId -> decrypted download URL (in-memory only)
  const [unlockedUrls, setUnlockedUrls] = useState<Record<string, string>>({});
  const [unlockTargetApp, setUnlockTargetApp] = useState<HavynApp | null>(null);

  // Master Admin modal & drawer
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<HavynApp | null>(null);

  // App Remote Control Hub state (zero extra password inside unlocked Master Admin)
  const [remoteControls, setRemoteControls] = useState<RemoteControlsPayload>(() =>
    loadStoredRemoteControls()
  );
  const [activeRemoteAppId, setActiveRemoteAppId] = useState<string | null>(null);
  const [createPanelOpen, setCreatePanelOpen] = useState(false);
  const [remoteSyncStatus, setRemoteSyncStatus] = useState<SyncStatusState>({ kind: 'idle' });

  // GitHub Live Sync state (PAT stored strictly in localStorage)
  const [githubConfig, setGithubConfig] = useState<GithubSyncConfig>(() =>
    loadGithubSyncConfig()
  );
  const [syncExpanded, setSyncExpanded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatusState>({ kind: 'idle' });

  const [toast, setToast] = useState<ToastState | null>(null);
  const [copiedConfigHeader, setCopiedConfigHeader] = useState(false);

  const downloadTimerRef = useRef<number | null>(null);
  const toastHideTimerRef = useRef<number | null>(null);

  const [deepLinkAppId] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('app');
    } catch {
      return null;
    }
  });

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#000000' : '#FFFFFF');
    }
    saveStoredTheme(theme);
  }, [theme]);

  // Fetch live catalog from ./apps.json?t=<timestamp> with offline fallback
  useEffect(() => {
    let active = true;
    const fetchLiveCatalog = async () => {
      try {
        const res = await fetch(`./apps.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as unknown;
        if (!active) return;
        const parsed = parseCatalogPayload(data);
        if (parsed && parsed.apps.length > 0) {
          setApps(parsed.apps);
          setNotice(parsed.notice);
        }
      } catch {
        // Offline or unreachable: keep bundled/localStorage fallback apps
      }
    };
    fetchLiveCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Persist apps, store notice & remote controls to localStorage
  useEffect(() => {
    saveStoredApps(apps);
  }, [apps]);

  useEffect(() => {
    saveStoredNotice(notice);
  }, [notice]);

  useEffect(() => {
    saveStoredRemoteControls(remoteControls);
  }, [remoteControls]);

  // Fetch live remote controls directly from Firebase RTDB + GitHub / local fallback
  useEffect(() => {
    let active = true;
    const fetchLiveControls = async () => {
      try {
        const raw = await fetchRemoteControlsFromGithub(githubConfig);
        if (!active) return;
        const parsed = raw ? parseRemoteControlsPayload(raw) : null;
        const basePayload = parsed || loadStoredRemoteControls();

        const updatedEntries = await Promise.all(
          Object.entries(basePayload.apps).map(async ([id, prof]) => {
            const fbData = await fetchAppControlsFromFirebase(id);
            return [id, mergeFirebaseControlState(prof, fbData)] as const;
          })
        );

        if (!active) return;
        setRemoteControls({
          ...basePayload,
          apps: Object.fromEntries(updatedEntries),
        });
      } catch {
        // Offline or unreachable: keep localStorage fallback
      }
    };
    fetchLiveControls();
    return () => {
      active = false;
    };
  }, [githubConfig]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (downloadTimerRef.current) window.clearInterval(downloadTimerRef.current);
      if (toastHideTimerRef.current) window.clearTimeout(toastHideTimerRef.current);
    };
  }, []);

  // 15-minute inactivity auto-lock for Master Admin Panel
  useEffect(() => {
    if (!adminAuthenticated) return;
    const IDLE_LIMIT_MS = 15 * 60 * 1000;
    let idleTimer = window.setTimeout(() => {
      setAdminAuthenticated(false);
      setAdminDrawerOpen(false);
      setEditingApp(null);
      setActiveRemoteAppId(null);
      setCreatePanelOpen(false);
      setViewMode((prev) => (prev === 'admin' ? 'store' : prev));
      setSelectedCategory('All');
      setSearchQuery('');
      setToast({
        id: Date.now(),
        title: 'Admin auto-locked',
        subtitle: 'Session closed after 15 minutes of inactivity.',
        kind: 'info',
      });
      if (toastHideTimerRef.current) window.clearTimeout(toastHideTimerRef.current);
      toastHideTimerRef.current = window.setTimeout(() => setToast(null), 4000);
    }, IDLE_LIMIT_MS);

    const resetIdleTimer = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setAdminAuthenticated(false);
        setAdminDrawerOpen(false);
        setEditingApp(null);
        setActiveRemoteAppId(null);
        setCreatePanelOpen(false);
        setViewMode((prev) => (prev === 'admin' ? 'store' : prev));
        setSelectedCategory('All');
        setSearchQuery('');
        setToast({
          id: Date.now(),
          title: 'Admin auto-locked',
          subtitle: 'Session closed after 15 minutes of inactivity.',
          kind: 'info',
        });
        if (toastHideTimerRef.current) window.clearTimeout(toastHideTimerRef.current);
        toastHideTimerRef.current = window.setTimeout(() => setToast(null), 4000);
      }, IDLE_LIMIT_MS);
    };

    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'scroll',
      'touchstart',
      'mousemove',
    ];
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));

    return () => {
      window.clearTimeout(idleTimer);
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, [adminAuthenticated]);

  const showNotice = (title: string, subtitle?: string, kind: 'success' | 'info' = 'info') => {
    if (downloadTimerRef.current) {
      window.clearInterval(downloadTimerRef.current);
      downloadTimerRef.current = null;
    }
    if (toastHideTimerRef.current) {
      window.clearTimeout(toastHideTimerRef.current);
    }
    setToast({ id: Date.now(), title, subtitle, kind });
    toastHideTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const getResolvedDownloadUrl = (app: HavynApp): string => {
    return unlockedUrls[app.id] || app.downloadUrl || '';
  };

  const handleDownloadApk = (app: HavynApp) => {
    if (downloadTimerRef.current) {
      window.clearInterval(downloadTimerRef.current);
      downloadTimerRef.current = null;
    }
    if (toastHideTimerRef.current) {
      window.clearTimeout(toastHideTimerRef.current);
    }

    const fileName = `${app.name.toLowerCase().replace(/\s+/g, '-')}-${app.version}.apk`;
    const resolvedUrl = sanitizeDownloadUrl(getResolvedDownloadUrl(app));
    const hasRealUrl = Boolean(resolvedUrl);

    // Trigger real APK download immediately on the very first click
    if (hasRealUrl) {
      const anchor = document.createElement('a');
      anchor.href = resolvedUrl;
      anchor.setAttribute('download', fileName);
      anchor.rel = 'noopener noreferrer';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setToast({
        id: Date.now(),
        title: `Download started: ${app.name}`,
        subtitle: `${fileName} · ${app.size}`,
        kind: 'success',
      });
      toastHideTimerRef.current = window.setTimeout(() => setToast(null), 3500);
    } else {
      setToast({
        id: Date.now(),
        title: `No direct APK URL for ${app.name}`,
        subtitle: 'Add a valid download link in Master Admin.',
        kind: 'info',
      });
      toastHideTimerRef.current = window.setTimeout(() => setToast(null), 3500);
    }
  };

  const allPublicApps = useMemo(() => apps.filter((a) => a.visibility === 'public'), [apps]);
  const allHiddenApps = useMemo(() => apps.filter((a) => a.visibility === 'vault'), [apps]);

  const sortFeaturedFirst = (list: HavynApp[]) =>
    [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

  const publicApps = useMemo(
    () => sortFeaturedFirst(allPublicApps.filter((a) => a.live !== false)),
    [allPublicApps]
  );
  const hiddenApps = useMemo(
    () => sortFeaturedFirst(allHiddenApps.filter((a) => a.live !== false)),
    [allHiddenApps]
  );

  const activeCatalogApps =
    viewMode === 'hidden'
      ? hiddenApps
      : viewMode === 'admin'
        ? sortFeaturedFirst(allHiddenApps)
        : publicApps;

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeCatalogApps.filter((app) => {
      const catMatch = selectedCategory === 'All' || app.category === selectedCategory;
      const textMatch =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.version.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [activeCatalogApps, searchQuery, selectedCategory]);

  const featuredApp = useMemo(() => {
    if (deepLinkAppId && viewMode === 'store') {
      const linked = filteredApps.find((a) => a.id === deepLinkAppId);
      if (linked) return linked;
    }
    return filteredApps.find((a) => a.featured) || filteredApps[0] || null;
  }, [filteredApps, deepLinkAppId, viewMode]);

  const secondaryApps = useMemo(() => {
    if (!featuredApp) return [];
    return filteredApps.filter((a) => a.id !== featuredApp.id);
  }, [filteredApps, featuredApp]);

  const adminPublicApps = useMemo(() => sortFeaturedFirst(allPublicApps), [allPublicApps]);

  const isAppLocked = (app: HavynApp): boolean => {
    if (adminAuthenticated && viewMode === 'admin') return false;
    if (app.visibility !== 'vault') return false;
    if (!app.passwordHash) return false;
    return !Object.prototype.hasOwnProperty.call(unlockedUrls, app.id);
  };

  const handleChangeView = (nextView: 'store' | 'hidden') => {
    setViewMode(nextView);
    setSelectedCategory('All');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleTriggerAdminModal = () => {
    if (adminAuthenticated && viewMode === 'admin') {
      handleExitAdmin();
    } else if (adminAuthenticated) {
      setViewMode('admin');
      setSelectedCategory('All');
      setSearchQuery('');
    } else {
      setAdminModalOpen(true);
    }
  };

  const handleUnlockMasterAdmin = () => {
    setAdminModalOpen(false);
    setAdminAuthenticated(true);
    setViewMode('admin');
    setSelectedCategory('All');
    setSearchQuery('');
    showNotice('Master Admin unlocked', 'Publish, edit, and encrypt apps live.', 'success');
  };

  const handleExitAdmin = () => {
    setAdminAuthenticated(false);
    setAdminDrawerOpen(false);
    setEditingApp(null);
    setActiveRemoteAppId(null);
    setCreatePanelOpen(false);
    setViewMode('store');
    setSelectedCategory('All');
    setSearchQuery('');
    showNotice('Admin session locked', 'Returned to Public App Store.', 'info');
  };

  const remoteProfileList = useMemo(() => {
    const entries = Object.values(remoteControls.apps);
    return entries.sort((a, b) => {
      if (a.id === DEFAULT_HAVYN_AI_PROFILE.id) return -1;
      if (b.id === DEFAULT_HAVYN_AI_PROFILE.id) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [remoteControls.apps]);

  const activeRemoteProfile =
    viewMode === 'admin' && activeRemoteAppId
      ? remoteControls.apps[activeRemoteAppId] || null
      : null;

  const handleCreateRemoteApp = (newProfile: RemoteAppProfile) => {
    const nowIso = new Date().toISOString();
    setRemoteControls((prev) => ({
      ...prev,
      updatedAt: nowIso,
      apps: {
        ...prev.apps,
        [newProfile.id]: { ...newProfile, updatedAt: nowIso },
      },
    }));
    setActiveRemoteAppId(newProfile.id);
    setRemoteSyncStatus({ kind: 'idle' });
    showNotice(
      `Created ${newProfile.name}`,
      'Controller panel ready. Publish Remote Controls Live to sync.',
      'success'
    );
  };

  const handleUpdateRemoteApp = (nextProfile: RemoteAppProfile) => {
    const nowIso = new Date().toISOString();
    setRemoteControls((prev) => ({
      ...prev,
      updatedAt: nowIso,
      apps: {
        ...prev.apps,
        [nextProfile.id]: {
          ...nextProfile,
          appEnabled: Boolean(nextProfile.appEnabled),
          maintenanceMode: !Boolean(nextProfile.appEnabled),
          updatedAt: nowIso,
        },
      },
    }));
  };

  const handleDeleteRemoteApp = (id: string) => {
    if (id === DEFAULT_HAVYN_AI_PROFILE.id) return;
    const removedName = remoteControls.apps[id]?.name || id;
    setRemoteControls((prev) => {
      const nextApps = { ...prev.apps };
      delete nextApps[id];
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        apps: nextApps,
      };
    });
    setActiveRemoteAppId(null);
    showNotice(`Removed ${removedName}`, 'Publish Remote Controls Live to update GitHub.', 'info');
  };

  const handlePublishRemoteControlsLive = async () => {
    const nowIso = new Date().toISOString();
    const payloadToCommit: RemoteControlsPayload = {
      ...remoteControls,
      updatedAt: nowIso,
      apps: Object.fromEntries(
        Object.entries(remoteControls.apps).map(([key, appProf]) => [
          key,
          {
            ...appProf,
            appEnabled: Boolean(appProf.appEnabled),
            maintenanceMode: !Boolean(appProf.appEnabled),
            updatedAt: appProf.updatedAt || nowIso,
          },
        ])
      ),
    };

    const hasGithubToken = Boolean(githubConfig.token.trim());
    setRemoteSyncStatus({
      kind: 'syncing',
      message: hasGithubToken
        ? 'Publishing live to Firebase RTDB & public/app-controls.json...'
        : 'Publishing live to Firebase RTDB...',
    });

    try {
      // Step 1: Immediate PUT to Firebase Realtime Database for real-time enforcement
      await Promise.all(
        Object.values(payloadToCommit.apps).map((prof) => publishAppControlsToFirebase(prof))
      );
      setRemoteControls(payloadToCommit);

      // Step 2: Sync public/app-controls.json to GitHub if token is configured
      if (hasGithubToken) {
        const result = await publishRemoteControlsToGithub(githubConfig, payloadToCommit);
        setRemoteSyncStatus({
          kind: 'success',
          message: 'Remote Controls published live to Firebase RTDB & public/app-controls.json!',
          commitUrl: result.commitUrl,
        });
        showNotice(
          'Remote Controls Live!',
          'Updated Firebase RTDB in real time and synced public/app-controls.json.',
          'success'
        );
      } else {
        setRemoteSyncStatus({
          kind: 'success',
          message: 'Published live to Firebase RTDB! (Add GitHub PAT below to also sync public/app-controls.json)',
        });
        showNotice(
          'Firebase Live!',
          'Controls published to Firebase RTDB in real time.',
          'success'
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to publish remote controls.';
      setRemoteSyncStatus({ kind: 'error', message: msg });
      if (hasGithubToken) setSyncExpanded(true);
      showNotice('Remote publish failed', msg, 'info');
    }
  };

  const handleUnlockSpecificApp = async (enteredPassword: string) => {
    const app = unlockTargetApp;
    if (!app) return;

    let decryptedUrl = app.downloadUrl || '';
    if (app.encryptedDownloadUrl) {
      decryptedUrl = await decryptUrlAesGcm(app.encryptedDownloadUrl, enteredPassword);
    }

    setUnlockedUrls((prev) => ({
      ...prev,
      [app.id]: decryptedUrl,
    }));
    setUnlockTargetApp(null);
    showNotice(
      `Unlocked ${app.name}`,
      'Preview UI and encrypted APK download are now active.',
      'success'
    );
  };

  const handleSaveApp = (rawNextApp: HavynApp, isEdit: boolean) => {
    const nextApp = sanitizeApp(rawNextApp);
    setApps((prev) => {
      const updated = isEdit
        ? prev.map((item) => (item.id === nextApp.id ? nextApp : item))
        : [nextApp, ...prev];
      if (!nextApp.featured) return updated;
      return updated.map((item) =>
        item.visibility === nextApp.visibility && item.id !== nextApp.id
          ? { ...item, featured: false }
          : item
      );
    });
    // If edited password/encryption, clear any stale cached unlocked URL
    setUnlockedUrls((prev) => {
      if (!(nextApp.id in prev)) return prev;
      const copy = { ...prev };
      delete copy[nextApp.id];
      return copy;
    });
    showNotice(
      isEdit ? `Updated ${nextApp.name}` : `Published ${nextApp.name}`,
      nextApp.visibility === 'vault'
        ? 'Encrypted & saved to Hidden Apps'
        : 'Live on Public Store',
      'success'
    );
  };

  const handleDeleteApp = (app: HavynApp) => {
    setApps((prev) => prev.filter((item) => item.id !== app.id));
    showNotice(`Removed ${app.name}`, 'Updated local store configuration.', 'info');
  };

  const handleToggleVisibility = (app: HavynApp) => {
    const nextVis = app.visibility === 'vault' ? 'public' : 'vault';
    setApps((prev) =>
      prev.map((item) => (item.id === app.id ? { ...item, visibility: nextVis } : item))
    );
    showNotice(
      `Moved ${app.name}`,
      nextVis === 'vault' ? 'Now listed in Hidden Apps.' : 'Now live on Public Store.',
      'success'
    );
  };

  const handleToggleLive = (app: HavynApp) => {
    const nextLive = app.live === false;
    setApps((prev) =>
      prev.map((item) => (item.id === app.id ? { ...item, live: nextLive } : item))
    );
    showNotice(
      nextLive ? `${app.name} is now Live` : `${app.name} is now Hidden`,
      nextLive
        ? 'Visible to visitors after publishing live.'
        : 'Temporarily hidden from visitors without deleting.',
      'info'
    );
  };

  const handleToggleFeatured = (app: HavynApp) => {
    const nextFeatured = !app.featured;
    setApps((prev) =>
      prev.map((item) => {
        if (item.id === app.id) {
          return { ...item, featured: nextFeatured };
        }
        if (nextFeatured && item.visibility === app.visibility) {
          return { ...item, featured: false };
        }
        return item;
      })
    );
    showNotice(
      nextFeatured ? `Featured ${app.name}` : `Removed featured badge`,
      nextFeatured
        ? 'Will display at the top of the catalog.'
        : `${app.name} reverted to standard order.`,
      'success'
    );
  };

  const handleResetDefaults = () => {
    const restored = resetStoredApps();
    setApps(restored);
    setNotice(DEFAULT_STORE_NOTICE);
    setUnlockedUrls({});
    showNotice('Catalog reset', 'Restored pre-loaded Havyn defaults.', 'info');
  };

  const handleCopyConfigQuick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ notice, apps }, null, 2));
      setCopiedConfigHeader(true);
      showNotice('Config JSON copied', 'Ready to paste into public/apps.json.', 'success');
      setTimeout(() => setCopiedConfigHeader(false), 1800);
    } catch {
      showNotice('Clipboard unavailable', 'Use the Admin drawer to copy.', 'info');
    }
  };

  const handlePublishLive = async () => {
    if (!githubConfig.token.trim()) {
      setSyncExpanded(true);
      setSyncStatus({
        kind: 'error',
        message: 'Add and save your GitHub Personal Access Token below first.',
      });
      return;
    }

    setSyncStatus({ kind: 'syncing', message: 'Syncing...' });
    try {
      const result = await publishAppsToGithub(githubConfig, apps, notice);
      setSyncStatus({
        kind: 'success',
        message: 'Published Live! Changes appear for all visitors within 30 seconds',
        commitUrl: result.commitUrl,
      });
      showNotice(
        'Published Live!',
        'Changes appear for all visitors within 30 seconds.',
        'success'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to publish changes to GitHub.';
      setSyncStatus({ kind: 'error', message: msg });
      setSyncExpanded(true);
      showNotice('Live publish failed', msg, 'info');
    }
  };

  const isVaultAccent = viewMode === 'admin' || viewMode === 'hidden';

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100svh] bg-white text-[#1D1D1F] transition-colors duration-300 dark:bg-black dark:text-[#F5F5F7]">
        <AmbientBackdrop vaultActive={isVaultAccent} theme={theme} />

        <div className="relative z-10 flex min-h-[100svh] flex-col">
          <TopNav
            viewMode={viewMode}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onTriggerAdminModal={handleTriggerAdminModal}
            onChangeView={handleChangeView}
          />

          <main className="flex-1 pb-28 md:pb-20">
            <section
              id="catalog-sector"
              aria-label={
                viewMode === 'admin'
                  ? 'Master Admin Panel'
                  : viewMode === 'hidden'
                    ? 'Hidden Exclusive Apps'
                    : 'Public App Store'
              }
              className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12"
            >
              <AnimatePresence mode="wait">
                {viewMode === 'admin' ? (
                  <motion.div
                    key="admin-header"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24 }}
                  >
                    <RemoteControlHubBar
                      profiles={remoteProfileList}
                      activeAppId={activeRemoteAppId}
                      onSelectApp={(id) => {
                        setActiveRemoteAppId(id);
                        setRemoteSyncStatus({ kind: 'idle' });
                      }}
                      onOpenCreate={() => setCreatePanelOpen(true)}
                    />

                    {activeRemoteProfile ? (
                      <>
                        <RemoteAppControlView
                          profile={activeRemoteProfile}
                          syncStatus={remoteSyncStatus}
                          githubConfig={githubConfig}
                          onBack={() => {
                            setActiveRemoteAppId(null);
                            setRemoteSyncStatus({ kind: 'idle' });
                          }}
                          onUpdateProfile={handleUpdateRemoteApp}
                          onDeleteProfile={handleDeleteRemoteApp}
                          onPublishControlsLive={handlePublishRemoteControlsLive}
                          onNotify={showNotice}
                          onSyncEntirePayload={(payload) => setRemoteControls(payload)}
                        />
                        <div className="mt-4">
                          <GithubSyncPanel
                            config={githubConfig}
                            expanded={syncExpanded}
                            status={remoteSyncStatus}
                            onToggleExpanded={() => setSyncExpanded((prev) => !prev)}
                            onConfigChange={(next) => {
                              setGithubConfig(next);
                              if (remoteSyncStatus.kind === 'error') {
                                setRemoteSyncStatus({ kind: 'idle' });
                              }
                            }}
                            onNotify={showNotice}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="havyn-glass-vault mb-4 flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-red-700 dark:text-amber-300">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Master Admin Panel
                            </div>
                            <h1 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
                              Private Releases &amp; Live Admin
                            </h1>
                            <p className="max-w-lg text-xs text-slate-600 dark:text-zinc-300 sm:text-sm">
                              Publish public or password-locked apps with AES-GCM encrypted APK URLs, edit builds, and push live to GitHub.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={handlePublishLive}
                              disabled={syncStatus.kind === 'syncing'}
                              className="havyn-cta-vault inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-semibold whitespace-nowrap transition-all disabled:opacity-70"
                            >
                              {syncStatus.kind === 'syncing' ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <CloudUpload className="h-4 w-4" />
                              )}
                              {syncStatus.kind === 'syncing'
                                ? 'Syncing...'
                                : 'Publish Changes Live'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingApp(null);
                                setAdminDrawerOpen(true);
                              }}
                              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-red-500/25 bg-white/75 px-4 text-xs font-semibold text-red-800 whitespace-nowrap transition-colors hover:bg-white dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-100 dark:hover:bg-amber-500/20"
                            >
                              <Plus className="h-4 w-4" />
                              Publish New App
                            </button>

                            <button
                              type="button"
                              onClick={handleCopyConfigQuick}
                              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-red-500/20 bg-white/65 px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-white dark:border-white/14 dark:bg-black/40 dark:text-zinc-200 dark:hover:bg-black/60"
                            >
                              {copiedConfigHeader ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              Copy JSON
                            </button>

                            <button
                              type="button"
                              onClick={handleExitAdmin}
                              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/70 px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-white dark:border-white/14 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.1] dark:hover:text-white"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              Exit Admin
                            </button>
                          </div>
                        </div>

                        <div className="mb-4 rounded-2xl border border-red-500/20 bg-white/65 p-4 backdrop-blur-xl dark:border-amber-400/20 dark:bg-[#111115]/75">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2">
                              <Megaphone className="h-4 w-4 text-red-700 dark:text-amber-300" />
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                Store Notice Banner
                              </span>
                              <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                                (Zero layout shift when off)
                              </span>
                            </div>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={notice.enabled}
                              onClick={() =>
                                setNotice((prev) => ({ ...prev, enabled: !prev.enabled }))
                              }
                              className={`inline-flex h-7 w-fit cursor-pointer items-center gap-2 rounded-full border px-3 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                                notice.enabled
                                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                                  : 'border-slate-900/12 bg-slate-900/[0.04] text-slate-600 dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-400'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  notice.enabled
                                    ? 'bg-emerald-500 dark:bg-emerald-400'
                                    : 'bg-slate-400 dark:bg-zinc-500'
                                }`}
                              />
                              {notice.enabled ? 'Enabled' : 'Disabled'}
                            </button>
                          </div>
                          <input
                            type="text"
                            maxLength={140}
                            value={notice.text}
                            onChange={(e) =>
                              setNotice((prev) => ({ ...prev, text: e.target.value }))
                            }
                            placeholder="Short announcement shown above the search bar..."
                            className="mt-3 h-10 w-full rounded-xl border border-slate-900/12 bg-white/80 px-3.5 text-xs text-slate-950 placeholder:text-slate-400 outline-none focus:border-red-500/50 dark:border-white/12 dark:bg-black/45 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-300/55"
                          />
                        </div>

                        <GithubSyncPanel
                          config={githubConfig}
                          expanded={syncExpanded}
                          status={syncStatus}
                          onToggleExpanded={() => setSyncExpanded((prev) => !prev)}
                          onConfigChange={(next) => {
                            setGithubConfig(next);
                            if (syncStatus.kind === 'error') {
                              setSyncStatus({ kind: 'idle' });
                            }
                          }}
                          onNotify={showNotice}
                        />
                      </>
                    )}
                  </motion.div>
                ) : viewMode === 'hidden' ? (
                  <motion.div
                    key="hidden-header"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24 }}
                    className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-red-700 dark:text-amber-300">
                        <Lock className="h-3.5 w-3.5" />
                        Exclusive Access
                      </div>
                      <h1 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
                        Hidden / Exclusive Apps
                      </h1>
                      <p className="text-sm text-slate-600 dark:text-zinc-400">
                        Each private build is individually locked. Tap any app card to enter its passcode and decrypt the download.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleChangeView('store')}
                      className="inline-flex h-9 w-fit cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/12 bg-white/75 px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-white dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.1]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Store
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="public-header"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="py-6 sm:py-10"
                  >
                    <h1 className="text-balance text-4xl font-bold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-5xl lg:text-[54px] lg:leading-[1.06]">
                      Havyn Store
                    </h1>
                    <p className="mt-3 max-w-xl text-base leading-relaxed text-[#6E6E73] dark:text-[#86868B] sm:text-xl">
                      Pure intelligence and utility, crafted for you.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Optional Live Notice Banner (renders nothing when disabled or empty) */}
              {viewMode === 'store' && notice.enabled && notice.text.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 flex w-fit max-w-full items-center gap-2 rounded-full bg-[#F5F5F7] px-4 py-1.5 text-xs font-medium text-[#1D1D1F] shadow-sm dark:bg-[#1C1C1E] dark:text-[#F5F5F7]"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0071E3] dark:bg-[#0A84FF]"
                  />
                  <span className="truncate">{notice.text.trim()}</span>
                </motion.div>
              )}

              {/* Search, Category Filters & App Cards (hidden while viewing a dedicated Remote Control panel) */}
              {!activeRemoteProfile && (
                <>
              {/* Search & Interactive Category Filters */}
              <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      viewMode === 'store'
                        ? 'Search Havyn apps'
                        : 'Search hidden releases'
                    }
                    aria-label="Search apps"
                    className={`h-11 w-full rounded-full border pl-10 pr-9 text-sm text-[#1D1D1F] placeholder:text-[#86868B] outline-none transition-colors dark:text-[#F5F5F7] dark:placeholder:text-[#86868B] ${
                      isVaultAccent
                        ? 'border-red-500/20 bg-white focus:border-red-500/45 dark:border-amber-400/20 dark:bg-[#1C1C1E] dark:focus:border-amber-400/50'
                        : 'border-black/[0.04] bg-[#F5F5F7] focus:border-[#0071E3]/40 focus:bg-white focus:shadow-sm dark:border-white/[0.06] dark:bg-[#1C1C1E] dark:focus:border-[#0A84FF]/50 dark:focus:bg-[#2C2C2E]'
                    }`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Category Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Filter by category"
                  className={`no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full p-1 ${
                    isVaultAccent
                      ? 'border border-red-500/20 bg-white/80 dark:border-amber-400/18 dark:bg-[#1C1C1E]'
                      : 'bg-[#F5F5F7] dark:bg-[#1C1C1E]'
                  }`}
                >
                  {FILTER_CATEGORIES.map((category) => {
                    const active = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(category)}
                        className={`relative h-9 cursor-pointer rounded-full px-4 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? isVaultAccent
                              ? 'text-white'
                              : 'text-white dark:text-black'
                            : 'text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={isVaultAccent ? 'vaultFilterActive' : 'publicFilterActive'}
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className={`absolute inset-0 rounded-full shadow-sm ${
                              isVaultAccent
                                ? 'bg-gradient-to-r from-amber-500 to-red-600'
                                : 'bg-[#1D1D1F] dark:bg-[#F5F5F7]'
                            }`}
                          />
                        )}
                        <span className="relative z-10">{category}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* App Catalog Grid */}
              <AnimatePresence mode="popLayout">
                {featuredApp ? (
                  <div className="space-y-6">
                    <AppCard
                      key={featuredApp.id}
                      app={featuredApp}
                      featuredLayout
                      vaultMode={isVaultAccent}
                      adminControls={viewMode === 'admin'}
                      locked={isAppLocked(featuredApp)}
                      highlighted={true}
                      onUnlockRequest={(a) => setUnlockTargetApp(a)}
                      onPreview={setPreviewApp}
                      onQrShare={setQrApp}
                      onDownload={handleDownloadApk}
                      onCopyLink={(a) =>
                        showNotice('Link Copied!', `Ready to share ${a.name}.`, 'success')
                      }
                      onEdit={(a) => {
                        setEditingApp(a);
                        setAdminDrawerOpen(true);
                      }}
                      onToggleVisibility={handleToggleVisibility}
                      onToggleLive={handleToggleLive}
                      onToggleFeatured={handleToggleFeatured}
                      onDelete={handleDeleteApp}
                    />

                    {secondaryApps.length > 0 && (
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {secondaryApps.map((app) => (
                          <AppCard
                            key={app.id}
                            app={app}
                            vaultMode={isVaultAccent}
                            adminControls={viewMode === 'admin'}
                            locked={isAppLocked(app)}
                            onUnlockRequest={(a) => setUnlockTargetApp(a)}
                            onPreview={setPreviewApp}
                            onQrShare={setQrApp}
                            onDownload={handleDownloadApk}
                            onCopyLink={(a) =>
                              showNotice('Link Copied!', `Ready to share ${a.name}.`, 'success')
                            }
                            onEdit={(a) => {
                              setEditingApp(a);
                              setAdminDrawerOpen(true);
                            }}
                            onToggleVisibility={handleToggleVisibility}
                            onToggleLive={handleToggleLive}
                            onToggleFeatured={handleToggleFeatured}
                            onDelete={handleDeleteApp}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-3xl px-6 py-14 text-center ${
                      isVaultAccent ? 'havyn-glass-vault' : 'havyn-glass'
                    }`}
                  >
                    <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-900/10 bg-white/70 text-slate-700 dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-200">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold tracking-tight text-slate-950 dark:text-white">
                      {searchQuery.trim()
                        ? 'No matching releases'
                        : 'More Releases Coming Soon'}
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                      {searchQuery.trim()
                        ? 'Try a different keyword or switch back to all categories.'
                        : `New ${selectedCategory === 'All' ? 'Havyn' : selectedCategory} builds are currently in development. Check back shortly.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('All');
                      }}
                      className="mt-5 inline-flex h-9 cursor-pointer items-center rounded-full border border-slate-900/15 bg-white/80 px-4 text-xs font-medium text-slate-900 transition-colors hover:bg-white dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.12]"
                    >
                      View All Apps
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Inside Master Admin: Manage Public Store Apps too */}
              {viewMode === 'admin' && adminPublicApps.length > 0 && (
                <div className="mt-12 space-y-4">
                  <div className="flex items-center justify-between border-t border-slate-900/10 pt-8 dark:border-white/10">
                    <div>
                      <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                        Public Store Apps ({adminPublicApps.length})
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Toggle Live/Hidden status, set Featured Release, lock into Hidden Apps, or edit APK URLs.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {adminPublicApps.map((app) => (
                      <AppCard
                        key={`admin-pub-${app.id}`}
                        app={app}
                        adminControls
                        onPreview={setPreviewApp}
                        onQrShare={setQrApp}
                        onDownload={handleDownloadApk}
                        onCopyLink={(a) =>
                          showNotice('Link Copied!', `Ready to share ${a.name}.`, 'success')
                        }
                        onEdit={(a) => {
                          setEditingApp(a);
                          setAdminDrawerOpen(true);
                        }}
                        onToggleVisibility={handleToggleVisibility}
                        onToggleLive={handleToggleLive}
                        onToggleFeatured={handleToggleFeatured}
                        onDelete={handleDeleteApp}
                      />
                    ))}
                  </div>
                </div>
              )}
                </>
              )}
            </section>
          </main>

          {/* Clean Minimal Apple Footer */}
          <footer className="border-t border-black/[0.06] px-4 py-8 pb-28 dark:border-white/[0.08] sm:px-6 md:pb-10">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-xs text-[#6E6E73] dark:text-[#86868B] sm:flex-row">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Havyn Store</span>
                <span aria-hidden="true">·</span>
                <span>Crafted by Hasib Shikder</span>
              </div>
              <a
                href="https://www.instagram.com/aura_of_wine_"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#6E6E73] transition-colors hover:text-[#1D1D1F] dark:text-[#86868B] dark:hover:text-[#F5F5F7]"
              >
                <Instagram className="h-3.5 w-3.5" />
                <span>@aura_of_wine_</span>
                <ArrowUpRight className="h-3 w-3 opacity-60" />
              </a>
            </div>
          </footer>
        </div>

        {/* Mobile Floating Bottom Dock */}
        <MobileDock
          viewMode={viewMode}
          onSelectStore={() => handleChangeView('store')}
          onPreviewFeatured={() => {
            const candidate =
              (featuredApp && !isAppLocked(featuredApp) ? featuredApp : null) ||
              publicApps[0] ||
              null;
            if (candidate) {
              setPreviewApp(candidate);
            } else if (featuredApp) {
              setUnlockTargetApp(featuredApp);
            }
          }}
          onSelectAccess={() => handleChangeView('hidden')}
          onOpenAdminPublish={() => {
            setEditingApp(null);
            setAdminDrawerOpen(true);
          }}
        />

        {/* Interactive Modals & Drawers */}
        <PreviewModal
          app={previewApp}
          switchableApps={
            viewMode === 'admin'
              ? apps
              : viewMode === 'hidden'
                ? hiddenApps.filter((a) => !isAppLocked(a))
                : publicApps
          }
          onSelectApp={(a) => setPreviewApp(a)}
          onClose={() => setPreviewApp(null)}
          onDownload={handleDownloadApk}
        />

        <QrShareModal
          app={qrApp}
          resolvedUrl={qrApp ? getResolvedDownloadUrl(qrApp) : undefined}
          onClose={() => setQrApp(null)}
          onDownload={handleDownloadApk}
        />

        {/* Per-App Passcode Modal (SHA-256 + 3-attempt 5-min lockout + AES-GCM decrypt) */}
        <PasscodeModal
          open={Boolean(unlockTargetApp)}
          scopeKey={unlockTargetApp ? `app_${unlockTargetApp.id}` : 'app_none'}
          targetHash={unlockTargetApp?.passwordHash || ''}
          kicker="Locked Exclusive App"
          title={unlockTargetApp ? `Unlock ${unlockTargetApp.name}` : 'Unlock App'}
          description="Enter the individual app passcode to decrypt its APK link and unlock interactive previews."
          onClose={() => setUnlockTargetApp(null)}
          onUnlock={handleUnlockSpecificApp}
        />

        {/* Master Admin Passcode Modal (ONLY via triple-tap top-left 'H' logo) */}
        <PasscodeModal
          open={adminModalOpen}
          scopeKey="master_admin"
          targetHash={MASTER_ADMIN_SHA256}
          kicker="Restricted Sector"
          title="Master Admin Panel"
          description="Enter master administrator passcode to publish, encrypt, and manage Havyn releases."
          onClose={() => setAdminModalOpen(false)}
          onUnlock={handleUnlockMasterAdmin}
        />

        <AdminDrawer
          open={adminDrawerOpen}
          editingApp={editingApp}
          allApps={apps}
          notice={notice}
          onClose={() => setAdminDrawerOpen(false)}
          onSaveApp={handleSaveApp}
          onResetDefaults={handleResetDefaults}
          onNotify={(msg) => showNotice(msg, undefined, 'success')}
        />

        <CreateRemoteAppModal
          open={createPanelOpen}
          existingIds={Object.keys(remoteControls.apps)}
          onClose={() => setCreatePanelOpen(false)}
          onCreate={handleCreateRemoteApp}
          onNotify={showNotice}
        />

        <DownloadToast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    </MotionConfig>
  );
}
