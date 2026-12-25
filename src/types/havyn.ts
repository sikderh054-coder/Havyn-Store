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
  | 'spec-overview';

export interface AppPreviewSlide {
  id: string;
  title: string;
  caption: string;
  type: AppPreviewType;
  imageUrl?: string;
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
  featured?: boolean;
  iconUrl?: string;
  bannerUrl?: string;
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

export type FilterCategory = 'All' | AppCategory;
