import {
  ControlModuleId,
  NtfyRegistryUser,
  RemoteAppProfile,
  RemoteBanRecord,
  RemoteControlsPayload,
} from '../types/remoteControl';
import { sanitizeImageUrl } from '../utils/sanitize';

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
    description: 'Live ntfy user sync with masked key reveal/copy',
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
  ntfyTopic: 'havyn-ai-registry-hasib',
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
  ntfyTopic?: string;
  modules: ControlModuleId[];
  customToggles?: { key: string; label: string }[];
}): string {
  const safeId = sanitizeSlug(profile.id) || 'my-app';
  const safeName = profile.name.trim() || 'My App';
  const safeTopic = sanitizeNtfyTopic(profile.ntfyTopic);
  const selectedLabels = ALL_CONTROL_MODULES.filter((m) =>
    profile.modules.includes(m.id)
  ).map((m) => `- ${m.label}: ${m.description}`);

  const lines: string[] = [
    `Connect this app ("${safeName}", App ID: "${safeId}") to the Havyn Store Remote Control Hub.`,
    ``,
    `1. Fetch remote control JSON on startup and every 60 seconds (with cache-busting query ?t=\${Date.now()}):`,
    `   https://sikderh054-coder.github.io/Havyn-Store/app-controls.json`,
    `   Read the object at \`data.apps["${safeId}"]\`. Gracefully fall back to normal working state if offline.`,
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
  if (profile.modules.includes('userRegistry') && safeTopic) {
    lines.push(
      `   • Live Registry: On first launch / login, POST a JSON payload { "userId": "HVN-XXXX", "name": "...", "deviceId": "DEV-XXXX", "apiKey": "...", "platform": "android|web", "lastSeen": Date.now() } to https://ntfy.sh/${safeTopic}.`
    );
  } else if (profile.modules.includes('userRegistry')) {
    lines.push(
      `   • Live Registry: Configure an ntfy topic in Havyn Store Admin Panel and POST user heartbeats { userId, name, deviceId, apiKey, lastSeen } as JSON.`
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

function parseUserFromObject(
  payload: Record<string, unknown>,
  fallbackTime: number
): NtfyRegistryUser | null {
  const rawUserId = payload.userId || payload.user_id || payload.id;
  const rawUserName = payload.userName || payload.name || payload.username;

  // Extract and display every user who has a userId or id or userName or name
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

export async function fetchNtfyRegistryUsers(topicRaw?: string): Promise<NtfyRegistryUser[]> {
  const sanitized = sanitizeNtfyTopic(topicRaw);
  const topic = sanitized || 'havyn-ai-registry-hasib';

  const url = `https://ntfy.sh/${encodeURIComponent(topic)}/json?poll=1&since=all`;
  let res: Response;
  try {
    res = await fetch(url, { cache: 'no-store' });
  } catch (err) {
    throw new Error(
      `Unable to reach ntfy.sh: ${err instanceof Error ? err.message : 'Network error'}`
    );
  }

  if (!res.ok) {
    throw new Error(`ntfy registry fetch failed (${res.status}).`);
  }

  const text = await res.text();
  if (!text || !text.trim()) return [];

  const usersMap = new Map<string, NtfyRegistryUser>();
  const lines = text.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const entry = JSON.parse(trimmed) as Record<string, unknown>;
      if (entry.event !== 'message') continue;

      const fallbackTime =
        typeof entry.time === 'number' && Number.isFinite(entry.time)
          ? entry.time * 1000
          : Date.now();

      let payload: Record<string, unknown> | null = null;
      if (typeof entry.message === 'string') {
        try {
          const parsedMsg = JSON.parse(entry.message) as unknown;
          if (parsedMsg && typeof parsedMsg === 'object' && !Array.isArray(parsedMsg)) {
            payload = parsedMsg as Record<string, unknown>;
          }
        } catch {
          // If message is a non-JSON string, check if it contains a name or user ID
          const strMsg = entry.message.trim();
          if (strMsg) {
            payload = {
              name: strMsg,
              userId: strMsg.startsWith('HVN-') ? strMsg : undefined,
            };
          }
        }
      } else if (
        entry.message &&
        typeof entry.message === 'object' &&
        !Array.isArray(entry.message)
      ) {
        payload = entry.message as Record<string, unknown>;
      }

      if (!payload) continue;

      const candidate = parseUserFromObject(payload, fallbackTime);
      if (candidate) {
        // Deduplicate by userId (keeping newest record)
        const existing = usersMap.get(candidate.userId);
        if (!existing || candidate.timestamp >= existing.timestamp) {
          usersMap.set(candidate.userId, candidate);
        }
      }
    } catch {
      // Ignore individual malformed NDJSON lines
    }
  }

  return Array.from(usersMap.values()).sort((a, b) => b.timestamp - a.timestamp);
}
