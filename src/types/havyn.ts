import { EncryptedPayload } from '../utils/crypto';

export type AppCategory = 'Utilities' | 'Tools' | 'Security' | 'Games';

export type AppVisibility = 'public' | 'vault';

export type AppViewMode = 'store' | 'hidden' | 'admin';

export type AppPreviewType =
  | 'calc-core'
  | 'calc-finance'
  | 'calc-age'
  | 'cipher-workbench'
  | 'showcase-image'
  | 'screenshot-phone'
  | 'spec-overview';

export interface AppPreviewSlide {
  id: string;
  title: string;
  caption: string;
  type: AppPreviewType;
  imageUrl?: string;
}

export interface StoreNotice {
  enabled: boolean;
  text: string;
}

export interface HavynApp {
  id: string;
  name: string;
  version: string;
  size: string;
  category: AppCategory;
  description: string;
  downloadUrl: string;
  visibility: AppVisibility;
  /** When false, app is temporarily hidden from public visitors without deleting it */
  live?: boolean;
  featured?: boolean;
  icon?: string;
  iconUrl?: string;
  bannerUrl?: string;
  /** Optional custom screenshots displayed inside the Preview modal phone frame */
  screenshots?: string[];
  specs: string[];
  highlights?: string[];
  previewSlides?: AppPreviewSlide[];
  releaseDate: string;
  minAndroid?: string;
  packageName?: string;
  /** SHA-256 hex hash of individual password required to unlock this hidden app */
  passwordHash?: string;
  /** AES-GCM encrypted APK download URL (decrypted client-side upon password unlock) */
  encryptedDownloadUrl?: EncryptedPayload;
}

export interface HavynCatalogPayload {
  notice: StoreNotice;
  apps: HavynApp[];
}

export type FilterCategory = 'All' | AppCategory;
