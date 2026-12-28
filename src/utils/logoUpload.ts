const MAX_DIMENSION = 512;
const MAX_FILE_BYTES = 12 * 1024 * 1024; // 12MB raw upload cap

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('讀取圖片失敗'));
      }
    };
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('無法解析此圖片格式'));
    img.src = src;
  });
}

/**
 * Validates and resizes a user-selected logo image into a compact data URL
 * suitable for localStorage persistence while preserving aspect ratio and transparency.
 */
export async function processLogoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('請選擇圖片檔案（PNG、JPG、WebP 或 SVG）');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('圖片檔案過大，請選擇 12MB 以內的圖片');
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  // Small SVG files can be stored directly to preserve crisp vector edges
  if (file.type === 'image/svg+xml' && rawDataUrl.length < 180_000) {
    return rawDataUrl;
  }

  const img = await loadImage(rawDataUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error('無法讀取圖片尺寸');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const preferTransparency =
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    file.type === 'image/svg+xml';

  if (preferTransparency) {
    const webp = canvas.toDataURL('image/webp', 0.9);
    if (webp.startsWith('data:image/webp') && webp.length < 350_000) {
      return webp;
    }
    const png = canvas.toDataURL('image/png');
    if (png.length < 450_000) {
      return png;
    }
  }

  return canvas.toDataURL('image/jpeg', 0.9);
}

const AVATAR_DIMENSION = 128;
const AVATAR_FALLBACK_DIMENSION = 96;
const AVATAR_TARGET_CHARS = 16_000; // ~12 KB binary, ~16 KB base64 data URL
const AVATAR_HARD_CHARS = 24_000; // ~18 KB binary hard cap

function encodeAvatarCanvas(canvas: HTMLCanvasElement): string {
  // Prefer WebP when supported by the browser (typically 25-40% smaller than JPEG)
  const probeWebp = canvas.toDataURL('image/webp', 0.78);
  const supportsWebp = probeWebp.startsWith('data:image/webp');

  if (supportsWebp) {
    if (probeWebp.length <= AVATAR_TARGET_CHARS) return probeWebp;
    for (const q of [0.66, 0.54, 0.44]) {
      const candidate = canvas.toDataURL('image/webp', q);
      if (candidate.length <= AVATAR_TARGET_CHARS) return candidate;
    }
    const lowWebp = canvas.toDataURL('image/webp', 0.38);
    if (lowWebp.length <= AVATAR_HARD_CHARS) return lowWebp;
  }

  for (const q of [0.78, 0.64, 0.52, 0.42]) {
    const candidate = canvas.toDataURL('image/jpeg', q);
    if (candidate.length <= AVATAR_TARGET_CHARS) return candidate;
  }
  return canvas.toDataURL('image/jpeg', 0.36);
}

function drawSquareCenterCrop(img: HTMLImageElement, size: number): HTMLCanvasElement | null {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return null;

  const cropSide = Math.min(srcW, srcH);
  const sx = Math.round((srcW - cropSide) / 2);
  const sy = Math.round((srcH - cropSide) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fill neutral parchment backdrop so transparent PNGs compress cleanly to JPEG fallback
  ctx.fillStyle = '#F5EFE2';
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);
  return canvas;
}

/**
 * Center-crops and compresses a player avatar into a compact 192x192 WebP/JPEG data URL
 * (typically 12-35 KB) to keep Firestore user, leaderboard, and publicProfiles documents fast and economical at scale.
 */
export async function processAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('請選擇圖片檔案（PNG、JPG、WebP）');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('圖片檔案過大，請選擇 12MB 以內的圖片');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);
  const canvas = drawSquareCenterCrop(img, AVATAR_DIMENSION);
  if (!canvas) {
    throw new Error('無法讀取圖片尺寸');
  }

  const encoded = encodeAvatarCanvas(canvas);
  if (encoded.length <= AVATAR_HARD_CHARS) {
    return encoded;
  }

  // Secondary downscale pass for extremely high-frequency photos
  const smallCanvas = drawSquareCenterCrop(img, AVATAR_FALLBACK_DIMENSION);
  return smallCanvas ? encodeAvatarCanvas(smallCanvas) : encoded;
}

const PUBLISH_LOGO_MAX_BYTES = 950 * 1024; // Strictly under 1 MB limit

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function detectTrimmedBounds(
  img: HTMLImageElement,
  srcW: number,
  srcH: number
): { sx: number; sy: number; sw: number; sh: number; cornerNavy: string } {
  const fallback = { sx: 0, sy: 0, sw: srcW, sh: srcH, cornerNavy: '#0B1E3D' };
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = srcW;
    probeCanvas.height = srcH;
    const pCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
    if (!pCtx) return fallback;
    pCtx.drawImage(img, 0, 0, srcW, srcH);
    const { data } = pCtx.getImageData(0, 0, srcW, srcH);

    // Detect whether the 4 outer corners are transparent or solid uniform padding
    const cornerIdx = [
      0,
      (srcW - 1) * 4,
      (srcH - 1) * srcW * 4,
      ((srcH - 1) * srcW + (srcW - 1)) * 4,
    ];
    const transparentCorners = cornerIdx.every((i) => data[i + 3] < 24);
    const bgR = data[0];
    const bgG = data[1];
    const bgB = data[2];
    const uniformLightPadding =
      !transparentCorners &&
      bgR > 235 &&
      bgG > 235 &&
      bgB > 235 &&
      cornerIdx.every(
        (i) =>
          Math.abs(data[i] - bgR) < 16 &&
          Math.abs(data[i + 1] - bgG) < 16 &&
          Math.abs(data[i + 2] - bgB) < 16
      );

    let minX = srcW;
    let minY = srcH;
    let maxX = -1;
    let maxY = -1;

    if (transparentCorners || uniformLightPadding) {
      for (let y = 0; y < srcH; y++) {
        for (let x = 0; x < srcW; x++) {
          const idx = (y * srcW + x) * 4;
          const isContent = transparentCorners
            ? data[idx + 3] >= 24
            : Math.abs(data[idx] - bgR) > 18 ||
              Math.abs(data[idx + 1] - bgG) > 18 ||
              Math.abs(data[idx + 2] - bgB) > 18;
          if (isContent) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
    }

    const sx = maxX > minX ? minX : 0;
    const sy = maxY > minY ? minY : 0;
    const sw = maxX > minX ? maxX - minX + 1 : srcW;
    const sh = maxY > minY ? maxY - minY + 1 : srcH;

    // Sample interior dark background near the inner corners of the trimmed emblem
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let samples = 0;
    const insetPts: [number, number][] = [
      [sx + Math.round(sw * 0.14), sy + Math.round(sh * 0.14)],
      [sx + Math.round(sw * 0.86), sy + Math.round(sh * 0.14)],
      [sx + Math.round(sw * 0.14), sy + Math.round(sh * 0.86)],
      [sx + Math.round(sw * 0.86), sy + Math.round(sh * 0.86)],
    ];
    for (const [px, py] of insetPts) {
      const cx = Math.max(0, Math.min(srcW - 1, px));
      const cy = Math.max(0, Math.min(srcH - 1, py));
      const idx = (cy * srcW + cx) * 4;
      if (data[idx + 3] > 200) {
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (lum < 110) {
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          samples++;
        }
      }
    }

    const cornerNavy =
      samples > 0
        ? `rgb(${Math.round(rSum / samples)}, ${Math.round(gSum / samples)}, ${Math.round(bSum / samples)})`
        : '#0B1E3D';

    return { sx, sy, sw, sh, cornerNavy };
  } catch {
    return fallback;
  }
}

/**
 * Trims any transparent or blank outer padding, fills a 100% opaque matching navy
 * full-bleed backdrop (so publishing platforms never show pink/white padding),
 * and exports a crisp 512x512 PNG/JPG strictly under 1 MB.
 */
export async function exportPublishLogoBlob(
  srcUrl: string
): Promise<{ blob: Blob; ext: 'png' | 'jpg'; sizeKb: number }> {
  const img = await loadImage(srcUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error('無法讀取 Logo 圖片尺寸');
  }

  const { sx, sy, sw, sh, cornerNavy } = detectTrimmedBounds(img, srcW, srcH);

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('瀏覽器不支援畫布匯出');
  }

  // Paint 100% opaque full-bleed backdrop matching the emblem's deep navy (zero transparent corners)
  ctx.fillStyle = cornerNavy;
  ctx.fillRect(0, 0, size, size);

  // Fill the full 512x512 frame edge-to-edge (center cover on trimmed bounds)
  const scale = Math.max(size / sw, size / sh);
  const drawW = Math.round(sw * scale);
  const drawH = Math.round(sh * scale);
  const dx = Math.round((size - drawW) / 2);
  const dy = Math.round((size - drawH) / 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, drawW, drawH);

  const pngBlob = await canvasToBlob(canvas, 'image/png');
  if (pngBlob && pngBlob.size <= PUBLISH_LOGO_MAX_BYTES) {
    return { blob: pngBlob, ext: 'png', sizeKb: Math.max(1, Math.round(pngBlob.size / 1024)) };
  }

  for (const q of [0.92, 0.84, 0.75]) {
    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', q);
    if (jpgBlob && jpgBlob.size <= PUBLISH_LOGO_MAX_BYTES) {
      return { blob: jpgBlob, ext: 'jpg', sizeKb: Math.max(1, Math.round(jpgBlob.size / 1024)) };
    }
  }

  const fallback = await canvasToBlob(canvas, 'image/jpeg', 0.68);
  if (!fallback) {
    throw new Error('匯出壓縮 Logo 失敗');
  }
  return { blob: fallback, ext: 'jpg', sizeKb: Math.max(1, Math.round(fallback.size / 1024)) };
}

const POLL_PHOTO_MAX_DIM = 1080;
const POLL_PHOTO_FALLBACK_DIM = 800;
const POLL_PHOTO_TARGET_CHARS = 195_000;
const POLL_PHOTO_HARD_CHARS = 260_000;

function encodePollPhotoCanvas(canvas: HTMLCanvasElement): string {
  const probeWebp = canvas.toDataURL('image/webp', 0.84);
  const supportsWebp = probeWebp.startsWith('data:image/webp');

  if (supportsWebp) {
    if (probeWebp.length <= POLL_PHOTO_TARGET_CHARS) return probeWebp;
    for (const q of [0.74, 0.64, 0.54, 0.45]) {
      const candidate = canvas.toDataURL('image/webp', q);
      if (candidate.length <= POLL_PHOTO_TARGET_CHARS) return candidate;
    }
    const lowWebp = canvas.toDataURL('image/webp', 0.4);
    if (lowWebp.length <= POLL_PHOTO_HARD_CHARS) return lowWebp;
  }

  for (const q of [0.84, 0.72, 0.6, 0.5, 0.42]) {
    const candidate = canvas.toDataURL('image/jpeg', q);
    if (candidate.length <= POLL_PHOTO_TARGET_CHARS) return candidate;
  }
  return canvas.toDataURL('image/jpeg', 0.36);
}

function drawAspectFitCanvas(img: HTMLImageElement, maxDim: number): HTMLCanvasElement | null {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return null;

  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#F7F1E5';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas;
}

/**
 * Compresses an admin-attached poll reference photo/screenshot while preserving full aspect ratio
 * so text and UI details remain sharp while staying well below Firestore document size limits.
 */
export async function processPollPhotoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('請選擇圖片檔案（PNG、JPG、WebP）');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('圖片檔案過大，請選擇 12MB 以內的圖片');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const primaryCanvas = drawAspectFitCanvas(img, POLL_PHOTO_MAX_DIM);
  if (!primaryCanvas) {
    throw new Error('無法讀取圖片尺寸');
  }

  const primaryEncoded = encodePollPhotoCanvas(primaryCanvas);
  if (primaryEncoded.length <= POLL_PHOTO_HARD_CHARS) {
    return primaryEncoded;
  }

  const fallbackCanvas = drawAspectFitCanvas(img, POLL_PHOTO_FALLBACK_DIM);
  if (!fallbackCanvas) {
    throw new Error('圖片壓縮失敗，請換一張較小的圖片');
  }

  const fallbackEncoded = encodePollPhotoCanvas(fallbackCanvas);
  if (fallbackEncoded.length > POLL_PHOTO_HARD_CHARS) {
    throw new Error('圖片解析度過高，請換一張較精簡的截圖或照片');
  }
  return fallbackEncoded;
}




