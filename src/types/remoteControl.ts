export type ControlModuleId =
  | 'killSwitch'
  | 'banSystem'
  | 'userRegistry'
  | 'directPopup'
  | 'noticeBanner'
  | 'customToggles';

export interface RemoteBanRecord {
  userId: string;
  userName?: string;
  deviceId?: string;
  apiKeyMasked?: string;
  reason: string;
  bannedAt: number;
  /** Epoch milliseconds when temporary ban expires, or null for permanent ban */
  expiresAt: number | null;
}

export interface RemoteDirectPopup {
  id: string;
  userId: string;
  title: string;
  message: string;
  sentAt: number;
  urgent: boolean;
}

export interface RemoteCustomToggle {
  key: string;
  label: string;
  enabled: boolean;
}

export interface RemoteAppUpdate {
  latestVersion: string;
  downloadUrl: string;
  releaseNotes: string;
  forceUpdate: boolean;
  updatedAt?: number;
}

export interface RemoteAppProfile {
  id: string;
  name: string;
  iconUrl?: string;
  ntfyTopic?: string;
  modules: ControlModuleId[];
  appEnabled: boolean;
  maintenanceMode?: boolean;
  maintenanceMessage: string;
  noticeBanner: {
    enabled: boolean;
    text: string;
  };
  bans: RemoteBanRecord[];
  popups: RemoteDirectPopup[];
  customToggles: RemoteCustomToggle[];
  appUpdate?: RemoteAppUpdate;
  updatedAt: string;
}

export interface RemoteControlsPayload {
  schemaVersion: number;
  updatedAt: string;
  apps: Record<string, RemoteAppProfile>;
}

export interface FirebaseRegistryUser {
  userId: string;
  userName: string;
  name: string;
  deviceId: string;
  maskedKey: string;
  keyHash: string;
  apiKey: string;
  timestamp: number;
  lastSeen: number;
  platform?: string;
}

export type NtfyRegistryUser = FirebaseRegistryUser;

