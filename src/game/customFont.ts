import { MODULE_COLS, MODULE_ROWS } from './dotMatrixFont';

export type LedFontMode = 'bitmap' | 'uploaded-dots' | 'uploaded-smooth';

export interface CustomFontData {
  name: string; // Original filename e.g. "RetroLED.ttf"
  family: string; // Registered CSS font-family name
  dataUrl: string; // Base64 Data URL for persistence across reloads
}

export interface CustomFontSettings {
  font: CustomFontData | null;
  ledMode: LedFontMode;
  applyToUi: boolean;
  threshold: number; // 0.15 .. 0.75 luminance/alpha cutoff for dot rasterization
}

export const DEFAULT_FONT_SETTINGS: CustomFontSettings = {
  font: null,
  ledMode: 'bitmap',
  applyToUi: false,
  threshold: 0.38,
};

const STORAGE_KEY = 'familiada_custom_font_v1';
const MAX_FONT_BYTES = 2.5 * 1024 * 1024; // 2.5 MB limit for safe localStorage caching
const ALLOWED_EXT = /\.(ttf|otf|woff2?|ttc)$/i;

const loadedFamilies = new Set<string>();
const glyphCache = new Map<string, string[]>();
const titleCache = new Map<string, Uint8Array>();

export function isFontFamilyLoaded(family?: string | null): boolean {
  if (!family) return false;
  return loadedFamilies.has(family);
}

export function clearFontCaches(): void {
  glyphCache.clear();
  titleCache.clear();
}

export function loadFontSettings(): CustomFontSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FONT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CustomFontSettings>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_FONT_SETTINGS;
    return {
      font: parsed.font && parsed.font.dataUrl && parsed.font.family ? parsed.font : null,
      ledMode:
        parsed.ledMode === 'uploaded-dots' || parsed.ledMode === 'uploaded-smooth'
          ? parsed.ledMode
          : 'bitmap',
      applyToUi: Boolean(parsed.applyToUi),
      threshold:
        typeof parsed.threshold === 'number' && Number.isFinite(parsed.threshold)
          ? Math.max(0.15, Math.min(0.75, parsed.threshold))
          : 0.38,
    };
  } catch {
    return DEFAULT_FONT_SETTINGS;
  }
}

export function saveFontSettings(settings: CustomFontSettings): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    // localStorage quota exceeded (font still works for this session)
    return false;
  }
}

export function removeSavedFontSettings(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function makeSafeFamilyName(filename: string): string {
  const base = filename
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .slice(0, 24);
  const stamp = Date.now().toString(36).slice(-4);
  return `CustomLED_${(base || 'Font').replace(/\s+/g, '_')}_${stamp}`;
}

export async function readFontFile(file: File): Promise<CustomFontData> {
  if (!ALLOWED_EXT.test(file.name)) {
    throw new Error('Format tidak didukung. Gunakan file .ttf, .otf, .woff, atau .woff2.');
  }
  if (file.size > MAX_FONT_BYTES) {
    throw new Error('Ukuran font terlalu besar (maks. 2,5 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca file font.'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca file font.'));
    reader.readAsDataURL(file);
  });

  return {
    name: file.name,
    family: makeSafeFamilyName(file.name),
    dataUrl,
  };
}

export async function registerCustomFont(font: CustomFontData): Promise<boolean> {
  if (loadedFamilies.has(font.family)) return true;
  try {
    const styleId = `custom-font-${font.family}`;
    let styleEl = document.getElementById(styleId) as HTMLStyleElement;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    const ext = font.name.split('.').pop()?.toLowerCase() || '';
    const format =
      ext === 'otf'
        ? 'opentype'
        : ext === 'woff2'
          ? 'woff2'
          : ext === 'woff'
            ? 'woff'
            : ext === 'ttc'
              ? 'collection'
              : 'truetype';

    styleEl.textContent = `
      @font-face {
        font-family: "${font.family}";
        src: url("${font.dataUrl}") format("${format}");
      }
    `;

    // Try FontFace API if available as auxiliary verification
    if (typeof FontFace !== 'undefined') {
      try {
        const face = new FontFace(font.family, `url("${font.dataUrl}")`);
        const loaded = await face.load();
        document.fonts.add(loaded);
      } catch {
        // Ignore FontFace load strict errors if style injection succeeded
      }
    }

    loadedFamilies.add(font.family);
    clearFontCaches();
    return true;
  } catch (err) {
    console.error('Error registering font:', err);
    return false;
  }
}

// Reusable tiny offscreen canvas for fast dot-matrix rasterization
let sampleCanvas: HTMLCanvasElement | null = null;
let sampleCtx: CanvasRenderingContext2D | null = null;

function ensureSampleCanvas(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sampleCanvas) {
    sampleCanvas = document.createElement('canvas');
    sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (sampleCanvas.width !== w) sampleCanvas.width = w;
  if (sampleCanvas.height !== h) sampleCanvas.height = h;
  return sampleCtx;
}

/**
 * Rasterizes a single character from an uploaded FontFace into a 5x7 dot-matrix glyph
 * matching the exact string[] format used by dotMatrixFont.ts.
 */
export function getCustomGlyph(
  ch: string,
  family: string,
  threshold: number = 0.38,
): string[] {
  const key = `${family}|${threshold.toFixed(2)}|${ch}`;
  const cached = glyphCache.get(key);
  if (cached) return cached;

  const empty = Array.from({ length: MODULE_ROWS }, () => '.'.repeat(MODULE_COLS));
  if (!ch || ch === ' ') {
    glyphCache.set(key, empty);
    return empty;
  }

  // Render at 4x resolution then downsample into 5x7 cells for balanced thickness
  const scale = 4;
  const cw = MODULE_COLS * scale;
  const chPx = MODULE_ROWS * scale;
  const ctx = ensureSampleCanvas(cw, chPx);
  if (!ctx) return empty;

  ctx.clearRect(0, 0, cw, chPx);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(chPx * 0.96)}px "${family}", sans-serif`;

  const metrics = ctx.measureText(ch);
  const maxWidth = cw * 0.96;
  const drawn = metrics.width > maxWidth && metrics.width > 0 ? maxWidth : undefined;
  ctx.fillText(ch, cw / 2, chPx * 0.54, drawn);

  const img = ctx.getImageData(0, 0, cw, chPx).data;
  const out: string[] = [];

  for (let row = 0; row < MODULE_ROWS; row++) {
    let line = '';
    for (let col = 0; col < MODULE_COLS; col++) {
      let alphaSum = 0;
      let peak = 0;
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const px = col * scale + sx;
          const py = row * scale + sy;
          const a = img[(py * cw + px) * 4 + 3] / 255;
          alphaSum += a;
          if (a > peak) peak = a;
        }
      }
      const avg = alphaSum / (scale * scale);
      const score = avg * 0.72 + peak * 0.28;
      line += score >= threshold ? '#' : '.';
    }
    out.push(line);
  }

  // Keep cache bounded
  if (glyphCache.size > 400) glyphCache.clear();
  glyphCache.set(key, out);
  return out;
}

/**
 * Rasterizes the giant Opening screen title directly across the full LED dot matrix
 * (e.g. 29x5 modules = 145x35 dots) for crisp high-resolution custom fonts.
 */
export function getCustomTitleBitmap(
  text: string,
  family: string,
  dotsW: number,
  dotsH: number,
  threshold: number = 0.38,
): Uint8Array {
  const key = `${family}|${threshold.toFixed(2)}|${dotsW}x${dotsH}|${text}`;
  const cached = titleCache.get(key);
  if (cached) return cached;

  const bits = new Uint8Array(dotsW * dotsH);
  const clean = text.trim();
  if (!clean) return bits;

  const scale = 2;
  const cw = dotsW * scale;
  const chPx = dotsH * scale;
  const ctx = ensureSampleCanvas(cw, chPx);
  if (!ctx) return bits;

  ctx.clearRect(0, 0, cw, chPx);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Fit font size nicely to both height and width
  let fontSize = Math.round(chPx * 0.94);
  ctx.font = `700 ${fontSize}px "${family}", sans-serif`;
  const maxW = cw * 0.96;
  let measured = ctx.measureText(clean).width;
  if (measured > maxW && measured > 0) {
    fontSize = Math.max(14, Math.floor(fontSize * (maxW / measured)));
    ctx.font = `700 ${fontSize}px "${family}", sans-serif`;
    measured = ctx.measureText(clean).width;
  }

  ctx.fillText(clean, cw / 2, chPx * 0.52, measured > maxW ? maxW : undefined);

  const img = ctx.getImageData(0, 0, cw, chPx).data;
  for (let y = 0; y < dotsH; y++) {
    for (let x = 0; x < dotsW; x++) {
      let sum = 0;
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const px = x * scale + sx;
          const py = y * scale + sy;
          sum += img[(py * cw + px) * 4 + 3] / 255;
        }
      }
      bits[y * dotsW + x] = sum / (scale * scale) >= threshold ? 1 : 0;
    }
  }

  if (titleCache.size > 40) titleCache.clear();
  titleCache.set(key, bits);
  return bits;
}
