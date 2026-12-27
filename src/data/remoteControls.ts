import {
  ControlModuleId,
  FirebaseRegistryUser,
  RemoteAppProfile,
  RemoteAppUpdate,
  RemoteBanRecord,
  RemoteControlsPayload,
} from '../types/remoteControl';
import { sanitizeDownloadUrl, sanitizeImageUrl } from '../utils/sanitize';

export const FIREBASE_RTDB_BASE_URL = 'https://havyn-db-default-rtdb.firebaseio.com';
export const REMOTE_CONTROLS_STORAGE_KEY = 'havyn_remote_controls_v1';
export const REMOTE_CONTROLS_FILE_PATH = 'public/app-controls.json';

export const ALL_CONTROL_MODULES: {
  id: ControlModuleId;
  label: string;
  description: string;
  defaultChecked: boolean;
}[] = [
  {
    id: 'killSwitch',
    label: 'Master Kill-Switch',
    description: 'App On/Off toggle + custom maintenance message',
    defaultChecked: true,
  },
  {
    id: 'banSystem',
    label: 'Temporary & Permanent Ban System',
    description: 'User/API key bans with live countdown timer',
    defaultChecked: true,
  },
  {
    id: 'userRegistry',
    label: 'Live User & API Key Registry',
    description: 'Live Firebase RTDB user sync with masked key reveal/copy',
    defaultChecked: true,
  },
  {
    id: 'directPopup',
    label: 'Direct Personal Popup / Warning',
    description: 'Send targeted urgent popup to a specific userId',
    defaultChecked: true,
  },
  {
    id: 'noticeBanner',
    label: 'Global Notice Banner',
    description: 'In-app broadcast banner toggle & message',
    defaultChecked: false,
  },
  {
    id: 'customToggles',
    label: 'Custom Feature Toggles',
    description: 'App-specific feature flag keys (on/off)',
    defaultChecked: false,
  },
];

const VALID_MODULE_IDS = new Set<ControlModuleId>(ALL_CONTROL_MODULES.map((m) => m.id));

export const DEFAULT_HAVYN_AI_PROFILE: RemoteAppProfile = {
  id: 'havyn-ai',
  name: 'Havyn AI',
  modules: ['killSwitch', 'banSystem', 'userRegistry', 'directPopup', 'noticeBanner'],
  appEnabled: true,
  maintenanceMessage:
    'Havyn AI is undergoing brief scheduled maintenance. Please try again shortly.',
  noticeBanner: {
    enabled: false,
    text: '',
  },
  bans: [],
  popups: [],
  customToggles: [],
  updatedAt: '2026-12-26T00:00:00.000Z',
};

export const DEFAULT_REMOTE_CONTROLS: RemoteControlsPayload = {
  schemaVersion: 1,
  updatedAt: '2026-12-26T00:00:00.000Z',
  apps: {
    [DEFAULT_HAVYN_AI_PROFILE.id]: DEFAULT_HAVYN_AI_PROFILE,
  },
};

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

export function sanitizeNtfyTopic(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^https?:\/\/ntfy\.sh\//i, '')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 64);
}

export function maskApiKey(key: string): string {
  const clean = key.trim();
  if (!clean) return 'No key';
  if (clean.length <= 8) return `${clean.slice(0, 2)}••••${clean.slice(-2)}`;
  return `${clean.slice(0, 6)}••••••••${clean.slice(-4)}`;
}

export function formatRemainingCountdown(expiresAt: number | null, nowMs: number): string {
  if (expiresAt === null) return 'Permanent';
  const remainingMs = expiresAt - nowMs;
  if (remainingMs <= 0) return 'Expired';
  const totalSec = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(mins)}m`;
  if (hours > 0) return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function sanitizeBanRecord(raw: unknown): RemoteBanRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const userId = typeof item.userId === 'string' ? item.userId.trim() : '';
  if (!userId) return null;
  return {
    userId,
    userName: typeof item.userName === 'string' ? item.userName.trim() : undefined,
    deviceId: typeof item.deviceId === 'string' ? item.deviceId.trim() : undefined,
    apiKeyMasked: typeof item.apiKeyMasked === 'string' ? item.apiKeyMasked.trim() : undefined,
    reason: typeof item.reason === 'string' ? item.reason.trim() : 'Policy violation',
    bannedAt: typeof item.bannedAt === 'number' && Number.isFinite(item.bannedAt) ? item.bannedAt : Date.now(),
    expiresAt:
      item.expiresAt === null
        ? null
        : typeof item.expiresAt === 'number' && Number.isFinite(item.expiresAt)
          ? item.expiresAt
          : null,
  };
}

function sanitizeAppUpdate(raw: unknown): RemoteAppUpdate | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const latestVersion = typeof obj.latestVersion === 'string' ? obj.latestVersion.trim() : '';
  const rawUrl = typeof obj.downloadUrl === 'string' ? obj.downloadUrl.trim() : '';
  const downloadUrl = rawUrl ? sanitizeDownloadUrl(rawUrl) : '';
  const releaseNotes = typeof obj.releaseNotes === 'string' ? obj.releaseNotes : '';
  const forceUpdate = Boolean(obj.forceUpdate);
  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
      ? obj.updatedAt
      : undefined;

  if (!latestVersion && !downloadUrl && !releaseNotes && !forceUpdate) {
    return undefined;
  }

  return {
    latestVersion,
    downloadUrl,
    releaseNotes,
    forceUpdate,
    ...(updatedAt !== undefined ? { updatedAt } : {}),
  };
}

export function sanitizeRemoteProfile(raw: unknown, fallbackId?: string): RemoteAppProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = sanitizeSlug(typeof obj.id === 'string' ? obj.id : fallbackId || '');
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!id || !name) return null;

  const rawModules = Array.isArray(obj.modules) ? obj.modules : [];
  const modules = rawModules.filter(
    (m): m is ControlModuleId => typeof m === 'string' && VALID_MODULE_IDS.has(m as ControlModuleId)
  );

  const safeIcon = sanitizeImageUrl(typeof obj.iconUrl === 'string' ? obj.iconUrl : undefined);
  const safeTopic = sanitizeNtfyTopic(typeof obj.ntfyTopic === 'string' ? obj.ntfyTopic : undefined);

  const rawNotice = (obj.noticeBanner && typeof obj.noticeBanner === 'object'
    ? obj.noticeBanner
    : {}) as Record<string, unknown>;

  const bans = Array.isArray(obj.bans)
    ? obj.bans.map(sanitizeBanRecord).filter((b): b is RemoteBanRecord => Boolean(b))
    : [];

  const popups = Array.isArray(obj.popups)
    ? obj.popups
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => ({
          id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `pop-${Date.now()}`,
          userId: typeof p.userId === 'string' ? p.userId.trim() : '',
          title: typeof p.title === 'string' ? p.title.trim() : 'Notice from Admin',
          message: typeof p.message === 'string' ? p.message.trim() : '',
          sentAt: typeof p.sentAt === 'number' && Number.isFinite(p.sentAt) ? p.sentAt : Date.now(),
          urgent: Boolean(p.urgent),
        }))
        .filter((p) => p.userId && p.message)
    : [];

  const customToggles = Array.isArray(obj.customToggles)
    ? obj.customToggles
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .map((t) => ({
          key: sanitizeSlug(typeof t.key === 'string' ? t.key : ''),
          label: typeof t.label === 'string' ? t.label.trim() : '',
          enabled: Boolean(t.enabled),
        }))
        .filter((t) => t.key && t.label)
    : [];

  let appEnabled = true;
  if (obj.appEnabled === false || obj.appEnabled === 'false') {
    appEnabled = false;
  } else if (obj.maintenanceMode === true || obj.maintenanceMode === 'true') {
    appEnabled = false;
  } else if (obj.appEnabled === true || obj.appEnabled === 'true') {
    appEnabled = true;
  } else if (obj.maintenanceMode === false || obj.maintenanceMode === 'false') {
    appEnabled = true;
  }

  const appUpdate = sanitizeAppUpdate(obj.appUpdate);

  return {
    id,
    name,
    iconUrl: safeIcon || undefined,
    ntfyTopic: safeTopic || undefined,
    modules: modules.length > 0 ? Array.from(new Set(modules)) : ['killSwitch'],
    appEnabled,
    maintenanceMode: !appEnabled,
    maintenanceMessage:
      typeof obj.maintenanceMessage === 'string' ? obj.maintenanceMessage : '',
    noticeBanner: {
      enabled: Boolean(rawNotice.enabled),
      text: typeof rawNotice.text === 'string' ? rawNotice.text : '',
    },
    bans,
    popups,
    customToggles,
    ...(appUpdate ? { appUpdate } : {}),
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt
        ? obj.updatedAt
        : new Date().toISOString(),
  };
}

export function parseRemoteControlsPayload(raw: unknown): RemoteControlsPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const appsMap: Record<string, RemoteAppProfile> = {};

  if (obj.apps && typeof obj.apps === 'object' && !Array.isArray(obj.apps)) {
    for (const [key, val] of Object.entries(obj.apps as Record<string, unknown>)) {
      const sanitized = sanitizeRemoteProfile(val, key);
      if (sanitized) appsMap[sanitized.id] = sanitized;
    }
  } else if (Array.isArray(obj.apps)) {
    for (const entry of obj.apps) {
      const sanitized = sanitizeRemoteProfile(entry);
      if (sanitized) appsMap[sanitized.id] = sanitized;
    }
  }

  // Always guarantee Havyn AI profile exists as the default first bubble
  if (!appsMap[DEFAULT_HAVYN_AI_PROFILE.id]) {
    appsMap[DEFAULT_HAVYN_AI_PROFILE.id] = { ...DEFAULT_HAVYN_AI_PROFILE };
  }

  return {
    schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt
        ? obj.updatedAt
        : new Date().toISOString(),
    apps: appsMap,
  };
}

export function loadStoredRemoteControls(): RemoteControlsPayload {
  try {
    const raw = window.localStorage.getItem(REMOTE_CONTROLS_STORAGE_KEY);
    if (!raw) return DEFAULT_REMOTE_CONTROLS;
    const parsed = parseRemoteControlsPayload(JSON.parse(raw));
    return parsed || DEFAULT_REMOTE_CONTROLS;
  } catch {
    return DEFAULT_REMOTE_CONTROLS;
  }
}

export function saveStoredRemoteControls(payload: RemoteControlsPayload): void {
  try {
    window.localStorage.setItem(REMOTE_CONTROLS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildAiStudioConnectPrompt(profile: {
  id: string;
  name: string;
  modules: ControlModuleId[];
  customToggles?: { key: string; label: string }[];
}): string {
  const safeId = sanitizeSlug(profile.id) || 'my-app';
  const safeName = profile.name.trim() || 'My App';
  const selectedLabels = ALL_CONTROL_MODULES.filter((m) =>
    profile.modules.includes(m.id)
  ).map((m) => `- ${m.label}: ${m.description}`);

  const lines: string[] = [
    `Connect this app ("${safeName}", App ID: "${safeId}") to the Havyn Store Remote Control Hub.`,
    ``,
    `1. Fetch real-time remote control JSON on startup and every 60 seconds (with cache-busting query ?t=\${Date.now()}):`,
    `   Primary (Real-Time Firebase RTDB): ${FIREBASE_RTDB_BASE_URL}/controls/${safeId}.json`,
    `   Fallback (Static JSON): https://sikderh054-coder.github.io/Havyn-Store/app-controls.json (read \`data.apps["${safeId}"]\`)`,
    `   Gracefully fall back to normal working state if offline.`,
    ``,
    `2. Implement ONLY these supported control modules:`,
    ...selectedLabels,
  ];

  if (profile.modules.includes('killSwitch')) {
    lines.push(
      `   • Kill-Switch: When \`appEnabled === false\`, lock the app screen and display \`maintenanceMessage\`.`
    );
  }
  if (profile.modules.includes('banSystem')) {
    lines.push(
      `   • Ban System: Match current \`userId\` against \`bans[]\`. If \`expiresAt === null\` or \`expiresAt > Date.now()\`, block access and show \`reason\` + live remaining countdown timer.`
    );
  }
  if (profile.modules.includes('userRegistry')) {
    lines.push(
      `   • Live Registry: On startup / login, PUT JSON { "userId": "HVN-XXXX", "userName": "...", "deviceId": "DEV-XXXX", "maskedKey": "...", "timestamp": Date.now() } to ${FIREBASE_RTDB_BASE_URL}/users/${safeId}/\${userId}.json.`
    );
  }
  if (profile.modules.includes('directPopup')) {
    lines.push(
      `   • Direct Popup: Check \`popups[]\` for entries matching this user's \`userId\`. Show each unseen popup once (track dismissed popup IDs in localStorage) and highlight urgent popups.`
    );
  }
  if (profile.modules.includes('noticeBanner')) {
    lines.push(
      `   • Global Notice Banner: When \`noticeBanner.enabled === true\` and \`noticeBanner.text\` is non-empty, show a sleek dismissible banner at the top of the app.`
    );
  }
  if (profile.modules.includes('customToggles')) {
    const keys =
      profile.customToggles && profile.customToggles.length > 0
        ? profile.customToggles.map((t) => `"${t.key}" (${t.label})`).join(', ')
        : 'any custom toggle keys added in Havyn Store';
    lines.push(
      `   • Custom Feature Toggles: Read \`customToggles[]\` and gate features by key: ${keys}.`
    );
  }

  return lines.join('\n');
}

function parseFirebaseUser(
  payload: Record<string, unknown>,
  fallbackKey: string,
  fallbackTime: number
): FirebaseRegistryUser | null {
  const rawUserId = payload.userId || payload.user_id || payload.id || fallbackKey;
  const rawUserName = payload.userName || payload.name || payload.username;

  if (!rawUserId && !rawUserName) {
    return null;
  }

  const userName =
    typeof rawUserName === 'string' && rawUserName.trim()
      ? rawUserName.trim()
      : 'Havyn User';

  const userId =
    rawUserId !== undefined && rawUserId !== null && String(rawUserId).trim()
      ? String(rawUserId).trim()
      : 'HVN-UNKNOWN';

  const rawDeviceId = payload.deviceId || payload.device_id;
  const deviceId =
    typeof rawDeviceId === 'string' && rawDeviceId.trim()
      ? rawDeviceId.trim()
      : 'Unknown';

  const rawApiKey = payload.apiKey || payload.api_key || payload.key;
  const apiKey = typeof rawApiKey === 'string' ? rawApiKey.trim() : '';

  const rawMaskedKey = payload.maskedKey || payload.keyHash;
  const maskedKey =
    rawMaskedKey && String(rawMaskedKey).trim()
      ? String(rawMaskedKey).trim()
      : apiKey
        ? maskApiKey(apiKey)
        : 'Protected';

  const rawKeyHash = payload.keyHash;
  const keyHash = typeof rawKeyHash === 'string' ? rawKeyHash.trim() : '';

  const rawTs =
    typeof payload.timestamp === 'number' && Number.isFinite(payload.timestamp)
      ? payload.timestamp
      : typeof payload.timestamp === 'string' && Number.isFinite(Number(payload.timestamp))
        ? Number(payload.timestamp)
        : typeof payload.lastSeen === 'number' && Number.isFinite(payload.lastSeen)
          ? payload.lastSeen
          : fallbackTime;

  const timestamp = rawTs > 0 && rawTs < 1e12 ? rawTs * 1000 : rawTs || fallbackTime;

  return {
    userId,
    userName,
    name: userName,
    deviceId,
    maskedKey,
    keyHash,
    apiKey,
    timestamp,
    lastSeen: timestamp,
    platform: typeof payload.platform === 'string' ? payload.platform.trim() : undefined,
  };
}

export async function fetchFirebaseRegistryUsers(
  appIdRaw?: string
): Promise<FirebaseRegistryUser[]> {
  const cleanAppId = sanitizeSlug(appIdRaw || '') || 'havyn-ai';
  const url = `${FIREBASE_RTDB_BASE_URL}/users/${encodeURIComponent(cleanAppId)}.json`;

  let res: Response;
  try {
    res = await fetch(url, { cache: 'no-store' });
  } catch (err) {
    throw new Error(
      `Unable to reach Firebase RTDB: ${err instanceof Error ? err.message : 'Network error'}`
    );
  }

  if (!res.ok) {
    throw new Error(`Firebase registry fetch failed (${res.status}).`);
  }

  const data = (await res.json()) as unknown;
  if (!data || typeof data !== 'object') {
    return [];
  }

  const entries: [string, unknown][] = Array.isArray(data)
    ? data.map((item, idx) => [String(idx), item])
    : Object.entries(data as Record<string, unknown>);

  const usersMap = new Map<string, FirebaseRegistryUser>();
  const now = Date.now();

  for (const [mapKey, value] of entries) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const candidate = parseFirebaseUser(value as Record<string, unknown>, mapKey, now);
    if (candidate) {
      const existing = usersMap.get(candidate.userId);
      if (!existing || candidate.timestamp >= existing.timestamp) {
        usersMap.set(candidate.userId, candidate);
      }
    }
  }

  return Array.from(usersMap.values()).sort((a, b) => b.timestamp - a.timestamp);
}

function toArray(val: unknown): unknown[] {
  if (Array.isArray(val)) return val;
  if (val && typeof val === 'object') {
    return Object.values(val as Record<string, unknown>);
  }
  return [];
}

export async function publishAppControlsToFirebase(
  profile: RemoteAppProfile
): Promise<void> {
  const cleanAppId = sanitizeSlug(profile.id) || 'havyn-ai';
  const url = `${FIREBASE_RTDB_BASE_URL}/controls/${encodeURIComponent(cleanAppId)}.json`;
  const appEnabled = Boolean(profile.appEnabled);

  const cleanUpdate = profile.appUpdate
    ? {
        latestVersion: (profile.appUpdate.latestVersion || '').trim(),
        downloadUrl: sanitizeDownloadUrl(profile.appUpdate.downloadUrl || ''),
        releaseNotes: (profile.appUpdate.releaseNotes || '').trim(),
        forceUpdate: Boolean(profile.appUpdate.forceUpdate),
        updatedAt: profile.appUpdate.updatedAt || Date.now(),
      }
    : undefined;

  const body: Record<string, unknown> = {
    appEnabled,
    maintenanceMode: !appEnabled,
    maintenanceMessage: profile.maintenanceMessage || '',
    noticeBanner: {
      enabled: Boolean(profile.noticeBanner?.enabled),
      text: profile.noticeBanner?.text || '',
    },
    bans: Array.isArray(profile.bans) ? profile.bans : [],
    popups: Array.isArray(profile.popups) ? profile.popups : [],
    customToggles: Array.isArray(profile.customToggles) ? profile.customToggles : [],
    updatedAt: Date.now(),
  };

  if (cleanUpdate) {
    body.appUpdate = cleanUpdate;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`Firebase controls PUT failed (${res.status}).`);
  }
}

export async function fetchAppControlsFromFirebase(
  appIdRaw?: string
): Promise<Partial<RemoteAppProfile> | null> {
  const cleanAppId = sanitizeSlug(appIdRaw || '') || 'havyn-ai';
  const url = `${FIREBASE_RTDB_BASE_URL}/controls/${encodeURIComponent(cleanAppId)}.json`;

  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;

    const data = (await res.json()) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return null;
    }

    const obj = data as Record<string, unknown>;

    let appEnabled = true;
    if (obj.appEnabled === false || obj.appEnabled === 'false') {
      appEnabled = false;
    } else if (obj.maintenanceMode === true || obj.maintenanceMode === 'true') {
      appEnabled = false;
    } else if (obj.appEnabled === true || obj.appEnabled === 'true') {
      appEnabled = true;
    } else if (obj.maintenanceMode === false || obj.maintenanceMode === 'false') {
      appEnabled = true;
    }

    const rawNotice = (
      obj.noticeBanner && typeof obj.noticeBanner === 'object' ? obj.noticeBanner : {}
    ) as Record<string, unknown>;

    const bans = toArray(obj.bans)
      .map(sanitizeBanRecord)
      .filter((b): b is RemoteBanRecord => Boolean(b));

    const popups = toArray(obj.popups)
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
      .map((p) => ({
        id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `pop-${Date.now()}`,
        userId: typeof p.userId === 'string' ? p.userId.trim() : '',
        title: typeof p.title === 'string' ? p.title.trim() : 'Notice from Admin',
        message: typeof p.message === 'string' ? p.message.trim() : '',
        sentAt: typeof p.sentAt === 'number' && Number.isFinite(p.sentAt) ? p.sentAt : Date.now(),
        urgent: Boolean(p.urgent),
      }))
      .filter((p) => p.userId && p.message);

    const customToggles = toArray(obj.customToggles)
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
      .map((t) => ({
        key: sanitizeSlug(typeof t.key === 'string' ? t.key : ''),
        label: typeof t.label === 'string' ? t.label.trim() : '',
        enabled: Boolean(t.enabled),
      }))
      .filter((t) => t.key && t.label);

    const updatedAt =
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? new Date(obj.updatedAt).toISOString()
        : typeof obj.updatedAt === 'string' && obj.updatedAt
          ? obj.updatedAt
          : new Date().toISOString();

    const appUpdate = sanitizeAppUpdate(obj.appUpdate);

    return {
      appEnabled,
      maintenanceMode: !appEnabled,
      maintenanceMessage:
        typeof obj.maintenanceMessage === 'string' ? obj.maintenanceMessage : '',
      noticeBanner: {
        enabled: Boolean(rawNotice.enabled),
        text: typeof rawNotice.text === 'string' ? rawNotice.text : '',
      },
      bans,
      popups,
      customToggles,
      ...(appUpdate ? { appUpdate } : {}),
      updatedAt,
    };
  } catch (err) {
    console.warn('[FirebaseControls] Fetch error, falling back:', err);
    return null;
  }
}

export function mergeFirebaseControlState(
  base: RemoteAppProfile,
  firebaseData: Partial<RemoteAppProfile> | null
): RemoteAppProfile {
  if (!firebaseData) return base;
  const appEnabled =
    firebaseData.appEnabled !== undefined ? Boolean(firebaseData.appEnabled) : base.appEnabled;
  return {
    ...base,
    appEnabled,
    maintenanceMode: !appEnabled,
    maintenanceMessage:
      firebaseData.maintenanceMessage !== undefined
        ? firebaseData.maintenanceMessage
        : base.maintenanceMessage,
    noticeBanner: firebaseData.noticeBanner ?? base.noticeBanner,
    bans: firebaseData.bans !== undefined ? firebaseData.bans : base.bans,
    popups: firebaseData.popups !== undefined ? firebaseData.popups : base.popups,
    customToggles:
      firebaseData.customToggles !== undefined ? firebaseData.customToggles : base.customToggles,
    appUpdate: firebaseData.appUpdate !== undefined ? firebaseData.appUpdate : base.appUpdate,
    updatedAt: firebaseData.updatedAt || base.updatedAt,
  };
}


