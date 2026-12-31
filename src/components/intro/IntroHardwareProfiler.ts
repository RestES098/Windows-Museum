/**
 * Phase 6B-5: Zero-Probe Intelligent Hardware-Learning Auto-Profiler
 * - ZERO throwaway WebGL2 probe contexts (eliminates redundant D3D11 startup latency!).
 * - Instant (<0.1ms) CPU/RAM/mobile heuristics + warm module & localStorage GPU cache.
 * - Reads `WEBGL_debug_renderer_info` lazily ONCE via `attachWebGLContext(gl)` from the
 *   already-created cinema WebGL2 context.
 * - Rolling 45-frame EMA governor adapts smoothly across `ultra | cinema | smooth | canvas2d`.
 * - Zero Unicode emojis, zero raw dingbats, zero external dependencies.
 */

export type IntroRenderTier = 'ultra' | 'cinema' | 'smooth' | 'canvas2d';
export type IntroQualityMode = 'auto' | 'ultra' | 'cinema' | 'smooth';

export interface TierRenderConfig {
  tier: IntroRenderTier;
  shaderScale: number;
  maxDpr: number;
  octaves: number;
  enableGpuBloom: boolean;
  enableChromatic: boolean;
  particleMultiplier: number;
}

export interface HardwareProfileSnapshot {
  mode: IntroQualityMode;
  activeTier: IntroRenderTier;
  ceilingTier: IntroRenderTier;
  backend: 'webgl2' | 'canvas2d';
  gpuLabel: string;
  isMobile: boolean;
  emaFrameMs: number;
  config: TierRenderConfig;
}

export const INTRO_RENDER_TIER_STORAGE_KEY = 'win_museum_intro_render_tier_v1';

export const TIER_CONFIGS: Record<IntroRenderTier, TierRenderConfig> = {
  ultra: {
    tier: 'ultra',
    shaderScale: 1.0,
    maxDpr: 1.35,
    octaves: 3,
    enableGpuBloom: true,
    enableChromatic: true,
    particleMultiplier: 1.0,
  },
  cinema: {
    tier: 'cinema',
    shaderScale: 0.85,
    maxDpr: 1.1,
    octaves: 3,
    enableGpuBloom: true,
    enableChromatic: true,
    particleMultiplier: 0.85,
  },
  smooth: {
    tier: 'smooth',
    shaderScale: 0.68,
    maxDpr: 1.0,
    octaves: 2,
    enableGpuBloom: false,
    enableChromatic: false,
    particleMultiplier: 0.68,
  },
  canvas2d: {
    tier: 'canvas2d',
    shaderScale: 1.0,
    maxDpr: 1.5,
    octaves: 2,
    enableGpuBloom: false,
    enableChromatic: false,
    particleMultiplier: 0.65,
  },
};

const TIER_ORDER: readonly IntroRenderTier[] = ['smooth', 'cinema', 'ultra'];

interface StoredTierPref {
  mode: IntroQualityMode;
  learnedTier?: IntroRenderTier;
  gpuLabel?: string;
  ceilingTier?: IntroRenderTier;
}

interface CachedGpuInfo {
  webgl2Supported: boolean;
  ceilingTier: IntroRenderTier;
  gpuLabel: string;
}

// Warm session-wide module cache so Replay Intro never re-probes GPU info
let cachedGpuDetect: CachedGpuInfo | null = null;

function sanitizeGpuLabel(raw: string): string {
  const cleaned = raw
    .replace(/ANGLE\s*\(/i, '')
    .replace(/\)\s*$/, '')
    .replace(/Direct3D11.*$/i, '')
    .replace(/OpenGL.*$/i, '')
    .replace(/vs_\d+_\d+.*$/i, '')
    .trim();
  if (!cleaned) return 'WebGL2 GPU';
  return cleaned.length > 36 ? `${cleaned.slice(0, 33)}...` : cleaned;
}

function getDeviceBasics(): { isMobile: boolean; cores: number; memGb: number } {
  if (typeof window === 'undefined') {
    return { isMobile: false, cores: 4, memGb: 8 };
  }
  const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const isNarrow = window.innerWidth < 768;
  const isMobile = isCoarse || isNarrow;
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
  const memGb =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8)
      : 8;
  return { isMobile, cores, memGb };
}

function classifyGpuRenderer(rawRenderer: string, basics: { isMobile: boolean; cores: number; memGb: number }): CachedGpuInfo {
  const { isMobile, cores, memGb } = basics;
  const r = rawRenderer.toLowerCase();
  const gpuLabel = sanitizeGpuLabel(rawRenderer || 'WebGL2 GPU');

  if (/swiftshader|llvmpipe|basic render driver|software adapter|mesa software/.test(r)) {
    return {
      webgl2Supported: true,
      ceilingTier: cores <= 2 ? 'canvas2d' : 'smooth',
      gpuLabel,
    };
  }

  const isHighEndDesktop =
    !isMobile &&
    cores >= 6 &&
    memGb >= 6 &&
    /\brtx\b|\bgtx\b|geforce|radeon rx|apple m\d|quadro|\barc\b|radeon pro|rx\s*\d{4}/.test(r);
  if (isHighEndDesktop) {
    return { webgl2Supported: true, ceilingTier: 'ultra', gpuLabel };
  }

  const isMidTier =
    /apple gpu|adreno.*(6|7|8)\d\d|xclipse|iris|uhd graphics|intel|vega|radeon/.test(r) &&
    memGb > 4 &&
    cores >= 4;
  if (isMidTier) {
    return { webgl2Supported: true, ceilingTier: 'cinema', gpuLabel };
  }

  if (/mali|powervr|adreno\s*[345]/.test(r) || memGb <= 4 || cores <= 4) {
    return { webgl2Supported: true, ceilingTier: 'smooth', gpuLabel };
  }

  return {
    webgl2Supported: true,
    ceilingTier: isMobile ? 'cinema' : 'ultra',
    gpuLabel,
  };
}

function readStoredPref(): StoredTierPref | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(INTRO_RENDER_TIER_STORAGE_KEY);
    if (!raw) return null;
    if (raw === 'auto' || raw === 'ultra' || raw === 'cinema' || raw === 'smooth') {
      return { mode: raw };
    }
    const parsed = JSON.parse(raw) as Partial<StoredTierPref>;
    const mode = parsed?.mode;
    if (mode === 'auto' || mode === 'ultra' || mode === 'cinema' || mode === 'smooth') {
      const validLearned =
        parsed.learnedTier === 'ultra' ||
        parsed.learnedTier === 'cinema' ||
        parsed.learnedTier === 'smooth' ||
        parsed.learnedTier === 'canvas2d'
          ? parsed.learnedTier
          : undefined;
      const validCeiling =
        parsed.ceilingTier === 'ultra' ||
        parsed.ceilingTier === 'cinema' ||
        parsed.ceilingTier === 'smooth' ||
        parsed.ceilingTier === 'canvas2d'
          ? parsed.ceilingTier
          : undefined;
      return {
        mode,
        learnedTier: validLearned,
        gpuLabel: typeof parsed.gpuLabel === 'string' ? parsed.gpuLabel : undefined,
        ceilingTier: validCeiling,
      };
    }
  } catch {
    /* storage unavailable */
  }
  return null;
}

function writeStoredPref(pref: StoredTierPref): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(INTRO_RENDER_TIER_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    /* storage unavailable */
  }
}

function tierRank(t: IntroRenderTier): number {
  const idx = TIER_ORDER.indexOf(t);
  return idx < 0 ? -1 : idx;
}

export class IntroHardwareProfiler {
  private readonly basics: { isMobile: boolean; cores: number; memGb: number };
  private mode: IntroQualityMode;
  private ceilingTier: IntroRenderTier;
  private activeTier: IntroRenderTier;
  private learnedTier: IntroRenderTier | undefined;
  private gpuLabel: string;
  private webgl2Supported: boolean;
  private backend: 'webgl2' | 'canvas2d';
  private emaFrameMs = 16.6;
  private lastSampleNow = 0;
  private slowAccumMs = 0;
  private fastAccumMs = 0;
  private webglLost = false;

  constructor() {
    this.basics = getDeviceBasics();
    const stored = readStoredPref();
    this.mode = stored?.mode ?? 'auto';
    this.learnedTier = stored?.learnedTier;

    if (cachedGpuDetect) {
      this.webgl2Supported = cachedGpuDetect.webgl2Supported;
      this.ceilingTier = cachedGpuDetect.ceilingTier;
      this.gpuLabel = cachedGpuDetect.gpuLabel;
    } else if (stored?.ceilingTier) {
      this.webgl2Supported = stored.ceilingTier !== 'canvas2d';
      this.ceilingTier = stored.ceilingTier;
      this.gpuLabel = stored.gpuLabel || 'WebGL2 GPU';
    } else {
      // Instant zero-context CPU/RAM/mobile estimate — refined lazily in attachWebGLContext(gl)
      this.webgl2Supported = true;
      this.ceilingTier =
        this.basics.isMobile || this.basics.memGb <= 4 || this.basics.cores <= 4
          ? 'smooth'
          : 'cinema';
      this.gpuLabel = 'WebGL2 GPU';
    }

    if (!this.webgl2Supported || this.ceilingTier === 'canvas2d') {
      this.backend = 'canvas2d';
      this.activeTier = 'canvas2d';
    } else {
      this.backend = 'webgl2';
      if (this.mode === 'auto') {
        const candidate =
          this.learnedTier && this.learnedTier !== 'canvas2d' ? this.learnedTier : this.ceilingTier;
        this.activeTier =
          tierRank(candidate) <= tierRank(this.ceilingTier) ? candidate : this.ceilingTier;
      } else {
        this.activeTier = this.mode;
      }
    }
  }

  /** Lazily reads GPU renderer info from the ALREADY-created cinema WebGL2 context (0 throwaway probes!). */
  public attachWebGLContext(gl: WebGL2RenderingContext): HardwareProfileSnapshot {
    let rawRenderer = '';
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const val = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        if (typeof val === 'string') rawRenderer = val;
      }
      if (!rawRenderer) {
        const fallback = gl.getParameter(gl.RENDERER);
        if (typeof fallback === 'string') rawRenderer = fallback;
      }
    } catch {
      rawRenderer = '';
    }

    const classified = classifyGpuRenderer(rawRenderer, this.basics);
    cachedGpuDetect = classified;
    this.webgl2Supported = classified.webgl2Supported;
    this.ceilingTier = classified.ceilingTier;
    this.gpuLabel = classified.gpuLabel;

    if (!this.webgl2Supported || this.ceilingTier === 'canvas2d') {
      this.backend = 'canvas2d';
      this.activeTier = 'canvas2d';
    } else if (!this.webglLost) {
      this.backend = 'webgl2';
      if (this.mode === 'auto') {
        const candidate =
          this.learnedTier && this.learnedTier !== 'canvas2d' ? this.learnedTier : this.ceilingTier;
        this.activeTier =
          tierRank(candidate) <= tierRank(this.ceilingTier) ? candidate : this.ceilingTier;
      }
    }

    this.persist();
    return this.getSnapshot();
  }

  public getSnapshot(): HardwareProfileSnapshot {
    return {
      mode: this.mode,
      activeTier: this.activeTier,
      ceilingTier: this.ceilingTier,
      backend: this.backend,
      gpuLabel: this.gpuLabel,
      isMobile: this.basics.isMobile,
      emaFrameMs: this.emaFrameMs,
      config: TIER_CONFIGS[this.activeTier],
    };
  }

  public setMode(mode: IntroQualityMode): HardwareProfileSnapshot {
    this.mode = mode;
    this.slowAccumMs = 0;
    this.fastAccumMs = 0;

    if (this.webglLost || !this.webgl2Supported || this.ceilingTier === 'canvas2d') {
      this.backend = 'canvas2d';
      this.activeTier = 'canvas2d';
    } else {
      this.backend = 'webgl2';
      if (mode === 'auto') {
        this.activeTier =
          this.learnedTier &&
          this.learnedTier !== 'canvas2d' &&
          tierRank(this.learnedTier) <= tierRank(this.ceilingTier)
            ? this.learnedTier
            : this.ceilingTier;
      } else {
        this.activeTier = mode;
      }
    }

    this.persist();
    return this.getSnapshot();
  }

  public cycleMode(): HardwareProfileSnapshot {
    if (!this.webgl2Supported || this.ceilingTier === 'canvas2d' || this.webglLost) {
      return this.getSnapshot();
    }
    const order: IntroQualityMode[] = ['auto', 'ultra', 'cinema', 'smooth'];
    const idx = order.indexOf(this.mode);
    return this.setMode(order[(idx + 1) % order.length]);
  }

  public markWebGLFallback(lost: boolean): HardwareProfileSnapshot {
    this.webglLost = lost;
    if (lost || !this.webgl2Supported) {
      this.backend = 'canvas2d';
      this.activeTier = 'canvas2d';
    } else {
      this.backend = 'webgl2';
      this.activeTier =
        this.mode === 'auto'
          ? this.learnedTier && this.learnedTier !== 'canvas2d'
            ? this.learnedTier
            : this.ceilingTier
          : this.mode;
    }
    return this.getSnapshot();
  }

  public recordFrame(
    nowMs: number,
    isPlayingActive: boolean,
  ): { changed: boolean; snapshot: HardwareProfileSnapshot } {
    if (!isPlayingActive || this.backend !== 'webgl2' || this.mode !== 'auto') {
      this.lastSampleNow = nowMs;
      return { changed: false, snapshot: this.getSnapshot() };
    }

    if (this.lastSampleNow <= 0 || nowMs <= this.lastSampleNow) {
      this.lastSampleNow = nowMs;
      return { changed: false, snapshot: this.getSnapshot() };
    }

    const dtMs = nowMs - this.lastSampleNow;
    this.lastSampleNow = nowMs;

    if (dtMs > 120 || dtMs < 1) {
      return { changed: false, snapshot: this.getSnapshot() };
    }

    const alpha = 2 / 46;
    this.emaFrameMs = this.emaFrameMs * (1 - alpha) + dtMs * alpha;

    const currentRank = tierRank(this.activeTier);
    const ceilingRank = tierRank(this.ceilingTier);

    if (this.emaFrameMs > 23.0) {
      this.slowAccumMs += dtMs;
      this.fastAccumMs = 0;
      if (this.slowAccumMs >= 1000 && currentRank > 0) {
        const nextTier = TIER_ORDER[currentRank - 1];
        this.activeTier = nextTier;
        this.learnedTier = nextTier;
        this.slowAccumMs = 0;
        this.persist();
        return { changed: true, snapshot: this.getSnapshot() };
      }
    } else if (this.emaFrameMs < 13.5 && !this.basics.isMobile) {
      this.fastAccumMs += dtMs;
      this.slowAccumMs = Math.max(0, this.slowAccumMs - dtMs * 0.5);
      if (this.fastAccumMs >= 2500 && currentRank >= 0 && currentRank < ceilingRank) {
        const nextTier = TIER_ORDER[currentRank + 1];
        this.activeTier = nextTier;
        this.learnedTier = nextTier;
        this.fastAccumMs = 0;
        this.persist();
        return { changed: true, snapshot: this.getSnapshot() };
      }
    } else {
      this.slowAccumMs = Math.max(0, this.slowAccumMs - dtMs * 0.4);
      this.fastAccumMs = Math.max(0, this.fastAccumMs - dtMs * 0.4);
    }

    return { changed: false, snapshot: this.getSnapshot() };
  }

  private persist(): void {
    writeStoredPref({
      mode: this.mode,
      learnedTier: this.learnedTier,
      gpuLabel: this.gpuLabel,
      ceilingTier: this.ceilingTier,
    });
  }
}

export function formatQualityBadgeLabel(snap: HardwareProfileSnapshot): string {
  if (snap.backend === 'canvas2d') return '2D';
  const tierText = snap.activeTier.toUpperCase();
  if (snap.mode === 'auto') return `AUTO · ${tierText}`;
  return tierText;
}
