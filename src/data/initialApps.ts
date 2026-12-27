import { HavynApp, HavynCatalogPayload, StoreNotice } from '../types/havyn';
import { DEFAULT_CIPHER_APP_SHA256 } from '../utils/crypto';
import {
  sanitizeDownloadUrl,
  sanitizeImageUrl,
  sanitizeScreenshotList,
} from '../utils/sanitize';

export const HAVYN_STORAGE_KEY = 'havyn_hub_apps_v2';
export const HAVYN_NOTICE_KEY = 'havyn_store_notice_v1';
export const HAVYN_THEME_KEY = 'havyn_theme_mode_v2';

export const STUDIO_EMBLEM_URL = '/src/assets/images/hasib_studio_emblem_1798193768861.jpg';

export const DEFAULT_STORE_NOTICE: StoreNotice = {
  enabled: false,
  text: '',
};

export const INITIAL_APPS: HavynApp[] = [
  {
    id: 'havyn-calculator',
    name: 'Havyn Calculator',
    version: 'v1.0',
    size: '20.5 MB',
    category: 'Utilities',
    description:
      'Next-generation dark glassmorphism native Android calculator featuring instant Bangla/English toggle, live word conversion, Discount calculator, Split Bill, and exact Age calculator.',
    downloadUrl:
      'https://github.com/sikderh054-coder/Havyn-Calc/releases/download/v1.0/Havyn-Calculator-v1.0.apk',
    visibility: 'public',
    live: true,
    featured: true,
    iconUrl: '/src/assets/images/havyn_calc_icon_1798193767112.jpg',
    bannerUrl: '/src/assets/images/havyn_calc_showcase_1798193768522.jpg',
    specs: ['v1.0', 'Native APK', 'Offline Ready', '100% Ad-Free'],
    highlights: [
      'Instant Bangla & English numeral engine',
      'Real-time number-to-words readout',
      'Built-in Discount & Split Bill tools',
      'Precision Age calculator with countdown',
    ],
    releaseDate: '2026-12',
    minAndroid: 'Android 9.0+',
    packageName: 'dev.havyn.calculator',
    previewSlides: [
      {
        id: 'calc-1',
        title: 'Dual-Language Keypad & Live Words',
        caption:
          'Toggle instantaneously between English and বাংলা numerals while viewing live spoken-word conversion below every result.',
        type: 'calc-core',
      },
      {
        id: 'calc-2',
        title: 'Discount & Split Bill Studio',
        caption:
          'Compute retail discounts, savings deltas, and evenly split group bills with zero clutter and instant rounding.',
        type: 'calc-finance',
      },
      {
        id: 'calc-3',
        title: 'Exact Age Calculator',
        caption:
          'Calculate chronological age down to years, months, and days with an automatic countdown to your next birthday.',
        type: 'calc-age',
      },
      {
        id: 'calc-4',
        title: 'Obsidian Glass Architecture',
        caption:
          'Crafted natively for crisp 120Hz OLED readability, zero background telemetry, and true offline execution.',
        type: 'showcase-image',
        imageUrl: '/src/assets/images/havyn_calc_showcase_1798193768522.jpg',
      },
    ],
  },
  {
    id: 'havyn-cipher-tool',
    name: 'Havyn Cipher Tool',
    version: 'v1.0',
    size: '9.8 MB',
    category: 'Security',
    description:
      'Restricted zero-knowledge Android utility for offline payload hashing, local AES-256 text encryption, key entropy auditing, and ephemeral clipboard sanitization.',
    downloadUrl: '',
    visibility: 'vault',
    live: true,
    featured: true,
    iconUrl: '/src/assets/images/havyn_cipher_icon_1798193768899.jpg',
    bannerUrl: '/src/assets/images/havyn_cipher_showcase_1798193769370.jpg',
    specs: ['v1.0', 'Vault Build', 'AES-256', 'Zero-Trace'],
    highlights: [
      'Hardware-backed local key derivation',
      'Offline SHA-256 / Base64 / XOR inspection',
      'Auto-clearing encrypted clipboard timer',
      'Air-gapped build with no network permission',
    ],
    releaseDate: '2026-12',
    minAndroid: 'Android 10.0+',
    packageName: 'dev.havyn.cipher',
    passwordHash: DEFAULT_CIPHER_APP_SHA256,
    encryptedDownloadUrl: {
      salt: 'NGMRQv/NBVtjLGizjO5ysQ==',
      iv: 'SbJFWR8q6Tu+vNua',
      data: '0qXmzo2fsb/PXWJT2EOmuaj3nBtnMtElzIIw0fPwqzG1UbZ932Q7bnk8cSPUxBR5ZrpIXOIiL1eug99NI57jNs+qeFssUvsJWvvl8IyQKBeWMM5EjfyxwMQa+odXMJ/de8Jsr6l8XYOA8pRh6w==',
    },
    previewSlides: [
      {
        id: 'cipher-1',
        title: 'Offline Cipher & SHA-256 Workbench',
        caption:
          'Test real client-side SHA-256 hashing and Base64 payload encoding directly inside the restricted preview console.',
        type: 'cipher-workbench',
      },
      {
        id: 'cipher-2',
        title: 'Zero-Network Security Module',
        caption:
          'Distributed exclusively through Hidden Apps with stripped internet permissions and AES-GCM encrypted download URLs.',
        type: 'showcase-image',
        imageUrl: '/src/assets/images/havyn_cipher_showcase_1798193769370.jpg',
      },
    ],
  },
];

export function sanitizeApp(app: HavynApp): HavynApp {
  const safeIcon = app.icon ? sanitizeImageUrl(app.icon) || undefined : undefined;
  const safeIconUrl = app.iconUrl ? sanitizeImageUrl(app.iconUrl) || undefined : undefined;
  const resolvedIcon = safeIcon || safeIconUrl;

  return {
    ...app,
    live: app.live !== false,
    downloadUrl: sanitizeDownloadUrl(app.downloadUrl),
    icon: resolvedIcon,
    iconUrl: resolvedIcon,
    bannerUrl: app.bannerUrl ? sanitizeImageUrl(app.bannerUrl) || undefined : undefined,
    screenshots: sanitizeScreenshotList(app.screenshots),
    previewSlides: app.previewSlides?.map((slide) => ({
      ...slide,
      imageUrl: slide.imageUrl ? sanitizeImageUrl(slide.imageUrl) || undefined : undefined,
    })),
  };
}

/**
 * Supports both the new `{ notice, apps }` envelope and legacy plain array `[...]` JSON.
 */
export function parseCatalogPayload(raw: unknown): HavynCatalogPayload | null {
  if (Array.isArray(raw) && raw.length > 0) {
    return {
      notice: DEFAULT_STORE_NOTICE,
      apps: raw.map((item) => sanitizeApp(item as HavynApp)),
    };
  }
  if (raw && typeof raw === 'object' && 'apps' in raw) {
    const obj = raw as { apps?: unknown; notice?: Partial<StoreNotice> };
    if (Array.isArray(obj.apps) && obj.apps.length > 0) {
      return {
        notice: {
          enabled: Boolean(obj.notice?.enabled),
          text: typeof obj.notice?.text === 'string' ? obj.notice.text.trim() : '',
        },
        apps: obj.apps.map((item) => sanitizeApp(item as HavynApp)),
      };
    }
  }
  return null;
}

export function loadStoredApps(): HavynApp[] {
  try {
    const raw = window.localStorage.getItem(HAVYN_STORAGE_KEY);
    if (!raw) {
      const legacy = window.localStorage.getItem('havyn_hub_apps_v1');
      if (legacy) {
        const parsedLegacy = JSON.parse(legacy);
        if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
          return parsedLegacy.map((item: HavynApp) => {
            if (item.id === 'havyn-cipher-tool' && !item.passwordHash) {
              return sanitizeApp({
                ...INITIAL_APPS[1],
                ...item,
                downloadUrl: '',
                passwordHash: INITIAL_APPS[1].passwordHash,
                encryptedDownloadUrl: INITIAL_APPS[1].encryptedDownloadUrl,
              });
            }
            return sanitizeApp(item);
          });
        }
      }
      return INITIAL_APPS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_APPS;
    }
    return parsed.map((item) => sanitizeApp(item as HavynApp));
  } catch {
    return INITIAL_APPS;
  }
}

export function saveStoredApps(apps: HavynApp[]): void {
  try {
    window.localStorage.setItem(HAVYN_STORAGE_KEY, JSON.stringify(apps));
  } catch {
    // Storage quota or privacy mode fallback: state remains in memory.
  }
}

export function loadStoredNotice(): StoreNotice {
  try {
    const raw = window.localStorage.getItem(HAVYN_NOTICE_KEY);
    if (!raw) return DEFAULT_STORE_NOTICE;
    const parsed = JSON.parse(raw) as Partial<StoreNotice>;
    return {
      enabled: Boolean(parsed.enabled),
      text: typeof parsed.text === 'string' ? parsed.text : '',
    };
  } catch {
    return DEFAULT_STORE_NOTICE;
  }
}

export function saveStoredNotice(notice: StoreNotice): void {
  try {
    window.localStorage.setItem(HAVYN_NOTICE_KEY, JSON.stringify(notice));
  } catch {
    // Ignore storage errors.
  }
}

export function resetStoredApps(): HavynApp[] {
  try {
    window.localStorage.removeItem(HAVYN_STORAGE_KEY);
    window.localStorage.removeItem(HAVYN_NOTICE_KEY);
  } catch {
    // Ignore storage errors.
  }
  return INITIAL_APPS;
}

export function loadStoredTheme(): 'dark' | 'light' {
  try {
    const saved = window.localStorage.getItem(HAVYN_THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveStoredTheme(theme: 'dark' | 'light'): void {
  try {
    window.localStorage.setItem(HAVYN_THEME_KEY, theme);
  } catch {
    // Ignore storage errors.
  }
}
