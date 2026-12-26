const SAFE_IMAGE_DATA_RE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const BUNDLED_ASSET_RE = /^(?:\.?\/)?src\/assets\/images\/([A-Za-z0-9._-]+)$/;

/**
 * Strictly allows only https:// URLs for external download links.
 * Blocks javascript:, data:, vbscript:, http:, or malformed inputs.
 */
export function sanitizeDownloadUrl(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Strictly allows only https://, safe raster data:image/*;base64 URIs
 * (blocking SVG data URIs that can carry scripts), or bundled local asset images.
 */
export function sanitizeImageUrl(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const assetMatch = BUNDLED_ASSET_RE.exec(trimmed);
  if (assetMatch) {
    const base = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    return `${normalizedBase}src/assets/images/${assetMatch[1]}`;
  }

  if (SAFE_IMAGE_DATA_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeScreenshotList(urls: (string | undefined | null)[] | undefined): string[] {
  if (!Array.isArray(urls)) return [];
  const cleaned: string[] = [];
  for (const item of urls) {
    const safe = sanitizeImageUrl(item);
    if (safe) cleaned.push(safe);
  }
  return cleaned;
}

/**
 * Converts a user-selected mobile/desktop image File into a lean base64 data URI
 * (JPEG/WebP, max 900px width) so public/apps.json remains fast to fetch and sync.
 */
export function fileToSafeBase64Image(file: File, maxDimension = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type || !/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      reject(new Error('Only PNG, JPEG, WebP, or GIF images are allowed.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        const safeFallback = sanitizeImageUrl(rawDataUrl);
        if (safeFallback) resolve(safeFallback);
        else reject(new Error('Invalid image file.'));
      };
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            const safe = sanitizeImageUrl(rawDataUrl);
            if (safe) resolve(safe);
            else reject(new Error('Image compression unavailable.'));
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const output = canvas.toDataURL('image/jpeg', 0.82);
          const safe = sanitizeImageUrl(output);
          if (safe) resolve(safe);
          else reject(new Error('Sanitization rejected image output.'));
        } catch {
          const safe = sanitizeImageUrl(rawDataUrl);
          if (safe) resolve(safe);
          else reject(new Error('Could not process image.'));
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Automatically center-crops and compresses an uploaded icon on an HTML canvas
 * to 192x192 WebP (or PNG fallback) to ensure public/apps.json stays lightweight (<10KB) and fast.
 */
export function fileToSafeIconImage(file: File, size = 192): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type || !/^image\//i.test(file.type)) {
      reject(new Error('Please select an image file for the app icon.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected icon.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image file.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image data.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            const fallback = sanitizeImageUrl(rawDataUrl);
            if (fallback) resolve(fallback);
            else reject(new Error('Canvas context unavailable.'));
            return;
          }

          // Center-crop to square 1:1 ratio
          const srcW = img.width || 1;
          const srcH = img.height || 1;
          const srcAspect = srcW / srcH;
          let drawW = size;
          let drawH = size;
          let offsetX = 0;
          let offsetY = 0;

          if (srcAspect > 1) {
            // wider than tall
            drawW = size * srcAspect;
            offsetX = -(drawW - size) / 2;
          } else {
            // taller than wide
            drawH = size / srcAspect;
            offsetY = -(drawH - size) / 2;
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

          // Try WebP first for optimal ~4-8KB compression, fallback to PNG
          let output = canvas.toDataURL('image/webp', 0.88);
          if (!output.startsWith('data:image/webp')) {
            output = canvas.toDataURL('image/png');
          }
          const safe = sanitizeImageUrl(output);
          if (safe) resolve(safe);
          else resolve(output);
        } catch {
          const fallback = sanitizeImageUrl(rawDataUrl);
          if (fallback) resolve(fallback);
          else reject(new Error('Could not process icon.'));
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

