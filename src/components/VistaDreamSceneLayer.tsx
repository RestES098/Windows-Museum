/**
 * Phase 5E-2: `Windows Vista Ultimate DreamScene` — 60fps Living Canvas Wallpapers
 * - 4 hypnotic animated scenes (`vista-aurora-live`, `vista-ocean-bubbles`,
 *   `vista-golden-waterfall`, `vista-midnight-nebula`).
 * - Strictly mounts ONLY when `era === 'vista'` AND `sceneId !== 'none'` AND `!reducedMotion`.
 * - Cached immutable snapshot for `useSyncExternalStore` + clean `cancelAnimationFrame` teardown.
 * - Zero Unicode emojis.
 */
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppSpecificIcon } from './AppSpecificIcons';
import { useRealismStore } from './realismStore';
import { useSystem } from '../kernel/system';
import { Z_LAYERS } from '../kernel/zLayers';
import { useSystemSettings } from '../system/systemSettingsStore';

export type DreamSceneId =
  | 'none'
  | 'vista-aurora-live'
  | 'vista-ocean-bubbles'
  | 'vista-golden-waterfall'
  | 'vista-midnight-nebula';

export const DREAMSCENE_STORAGE_KEY = 'win_sim_dreamscene_v1';
export const DREAMSCENE_PICKER_EVENT = 'wes:open-dreamscene-picker';

export interface DreamSceneOption {
  id: DreamSceneId;
  labelEn: string;
  labelFa: string;
  descEn: string;
  descFa: string;
}

export const DREAMSCENE_OPTIONS: DreamSceneOption[] = [
  {
    id: 'none',
    labelEn: 'Static Wallpaper (Off)',
    labelFa: 'پس‌زمینه ثابت (خاموش)',
    descEn: 'Default static Vista Aurora image',
    descFa: 'تصویر زمینه استاندارد بدون انیمیشن',
  },
  {
    id: 'vista-aurora-live',
    labelEn: 'Aurora Ribbons',
    labelFa: 'شفق قطبی زنده',
    descEn: 'Flowing emerald & cyan Vista silk ribbons',
    descFa: 'نوارهای ابریشمی زمردی و فیروزه‌ای ویستا',
  },
  {
    id: 'vista-ocean-bubbles',
    labelEn: 'Crystal Ocean Bubbles',
    labelFa: 'حباب‌های اقیانوس بلورین',
    descEn: 'Rising translucent aqua glass bubbles',
    descFa: 'حباب‌های شناور شیشه‌ای در عمق آب',
  },
  {
    id: 'vista-golden-waterfall',
    labelEn: 'Golden Waterfall Mist',
    labelFa: 'آبشار طلایی درخشان',
    descEn: 'Cascading sunlit amber & emerald streams',
    descFa: 'ذرات جاری نورانی با درخشش طلایی',
  },
  {
    id: 'vista-midnight-nebula',
    labelEn: 'Midnight Nebula',
    labelFa: 'سحابی نیمه‌شب',
    descEn: 'Slow drifting cosmic sapphire & violet stars',
    descFa: 'سحابی کیهانی یاقوتی و ستارگان آرام',
  },
];

let cachedScene: DreamSceneId | null = null;
const sceneListeners = new Set<() => void>();

export function getDreamScene(): DreamSceneId {
  if (cachedScene) return cachedScene;
  if (typeof window === 'undefined') return 'none';
  try {
    const raw = localStorage.getItem(DREAMSCENE_STORAGE_KEY);
    if (
      raw === 'none' ||
      raw === 'vista-aurora-live' ||
      raw === 'vista-ocean-bubbles' ||
      raw === 'vista-golden-waterfall' ||
      raw === 'vista-midnight-nebula'
    ) {
      cachedScene = raw;
      return cachedScene;
    }
  } catch {
    /* ignore */
  }
  cachedScene = 'none';
  return cachedScene;
}

export function setDreamScene(next: DreamSceneId): void {
  cachedScene = next;
  try {
    localStorage.setItem(DREAMSCENE_STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
  sceneListeners.forEach((cb) => cb());
}

function subscribeScene(cb: () => void): () => void {
  sceneListeners.add(cb);
  return () => {
    sceneListeners.delete(cb);
  };
}

export function useDreamScene(): DreamSceneId {
  return useSyncExternalStore(subscribeScene, getDreamScene, getDreamScene);
}

export function openDreamScenePicker(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DREAMSCENE_PICKER_EVENT));
}

function drawDreamSceneFrame(
  ctx: CanvasRenderingContext2D,
  sceneId: Exclude<DreamSceneId, 'none'>,
  w: number,
  h: number,
  t: number,
): void {
  if (sceneId === 'vista-aurora-live') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#042F2E');
    g.addColorStop(0.5, '#0C4A6E');
    g.addColorStop(1, '#0F172A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      const baseY = h * (0.28 + r * 0.16);
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += Math.max(18, w / 28)) {
        const y =
          baseY +
          Math.sin(x * 0.004 + t * (0.55 + r * 0.12) + r * 1.4) * (h * 0.12) +
          Math.cos(x * 0.009 - t * 0.35 + r) * (h * 0.045);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const rg = ctx.createLinearGradient(0, baseY - 60, w, h);
      if (r % 2 === 0) {
        rg.addColorStop(0, 'rgba(45, 212, 191, 0.28)');
        rg.addColorStop(1, 'rgba(16, 185, 129, 0.06)');
      } else {
        rg.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
        rg.addColorStop(1, 'rgba(30, 64, 175, 0.08)');
      }
      ctx.fillStyle = rg;
      ctx.fill();
    }
    return;
  }

  if (sceneId === 'vista-ocean-bubbles') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0284C7');
    g.addColorStop(0.55, '#0369A1');
    g.addColorStop(1, '#082F49');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 24; i++) {
      const seed = i * 97.3;
      const r = 8 + (i % 5) * 9;
      const speed = 18 + (i % 4) * 14;
      const x = ((seed * 13) % w) + Math.sin(t * 0.9 + i) * 26;
      const y = h + r - ((t * speed + seed * 7) % (h + r * 2));
      const bg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
      bg.addColorStop(0, 'rgba(255,255,255,0.48)');
      bg.addColorStop(0.7, 'rgba(125,211,252,0.14)');
      bg.addColorStop(1, 'rgba(255,255,255,0.03)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224,242,254,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    return;
  }

  if (sceneId === 'vista-golden-waterfall') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#14532D');
    g.addColorStop(0.5, '#065F46');
    g.addColorStop(1, '#78350F');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 36; i++) {
      const x = ((i * 53) % w) + Math.sin(t * 0.6 + i) * 12;
      const len = 45 + (i % 4) * 35;
      const y = ((t * (55 + (i % 5) * 22) + i * 71) % (h + len)) - len;
      const sg = ctx.createLinearGradient(x, y, x, y + len);
      sg.addColorStop(0, 'rgba(254,240,138,0)');
      sg.addColorStop(0.6, 'rgba(250,204,21,0.38)');
      sg.addColorStop(1, 'rgba(255,255,255,0.06)');
      ctx.fillStyle = sg;
      ctx.fillRect(x, y, 2.6 + (i % 3), len);
    }
    return;
  }

  // vista-midnight-nebula
  const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.7);
  g.addColorStop(0, '#312E81');
  g.addColorStop(0.55, '#1E1B4B');
  g.addColorStop(1, '#020617');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const cloud1 = ctx.createRadialGradient(
    w * (0.35 + Math.sin(t * 0.25) * 0.1),
    h * 0.4,
    10,
    w * 0.35,
    h * 0.4,
    w * 0.38,
  );
  cloud1.addColorStop(0, 'rgba(56,189,248,0.28)');
  cloud1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cloud1;
  ctx.fillRect(0, 0, w, h);

  const cloud2 = ctx.createRadialGradient(
    w * (0.68 + Math.cos(t * 0.22) * 0.08),
    h * 0.58,
    10,
    w * 0.68,
    h * 0.58,
    w * 0.34,
  );
  cloud2.addColorStop(0, 'rgba(192,132,252,0.26)');
  cloud2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cloud2;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 65; i++) {
    const sx = (i * 89 + 17) % w;
    const sy = (i * 59 + 13) % h;
    ctx.globalAlpha = 0.25 + (Math.sin(t * 1.8 + i) * 0.5 + 0.5) * 0.7;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) * 0.7 + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export const DreamScenePreviewCanvas: React.FC<{
  sceneId: DreamSceneId;
  width?: number;
  height?: number;
  className?: string;
}> = ({ sceneId, width = 220, height = 120, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { settings } = useSystemSettings();

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    if (sceneId === 'none') {
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, '#0C4A6E');
      g.addColorStop(1, '#10B981');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Static Wallpaper', width / 2, height / 2 + 4);
      return;
    }

    if (settings.reducedMotion) {
      drawDreamSceneFrame(ctx, sceneId, width, height, 1.2);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawDreamSceneFrame(ctx, sceneId, width, height, (now - start) / 1000);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [sceneId, width, height, settings.reducedMotion]);

  return <canvas ref={ref} width={width} height={height} className={`block rounded ${className}`} />;
};

export const VistaDreamSceneLayer: React.FC = () => {
  const era = useSystem((s) => s.era);
  const safeMode = useSystem((s) => s.safeMode);
  const { settings } = useSystemSettings();
  const sceneId = useDreamScene();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const active = era === 'vista' && sceneId !== 'none' && !safeMode && !settings.reducedMotion;

  useEffect(() => {
    if (era !== 'vista' || sceneId === 'none' || safeMode || settings.reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = Math.max(320, Math.round(window.innerWidth * 0.75));
      canvas.height = Math.max(240, Math.round(window.innerHeight * 0.75));
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawDreamSceneFrame(ctx, sceneId, canvas.width, canvas.height, (now - start) / 1000);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [era, sceneId, safeMode, settings.reducedMotion]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="vista-dreamscene-layer"
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 1 }}
    />
  );
};

export const VistaDreamScenePickerModal: React.FC = () => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const sceneId = useDreamScene();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(DREAMSCENE_PICKER_EVENT, onOpen);
    return () => window.removeEventListener(DREAMSCENE_PICKER_EVENT, onOpen);
  }, []);

  if (!open) return null;

  return (
    <div
      data-testid="vista-dreamscene-picker"
      className="fixed inset-0 flex items-center justify-center p-3 pointer-events-none"
      style={{ zIndex: Z_LAYERS.windowBase + 39 }}
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="pointer-events-auto w-[580px] max-w-[96vw] max-h-[86dvh] flex flex-col rounded-xl overflow-hidden border border-white/60 bg-slate-900/92 text-white shadow-2xl backdrop-blur-2xl text-xs"
      >
        <div
          className="px-4 py-2.5 flex items-center justify-between border-b border-white/20 shrink-0"
          style={{ background: 'linear-gradient(180deg, rgba(14,116,144,0.85) 0%, rgba(15,23,42,0.9) 100%)' }}
        >
          <span className="flex items-center gap-2 font-bold text-sm">
            <AppSpecificIcon id="dreamscene" size={18} era="vista" />
            <span>{isFa ? 'والپیپرهای زنده Vista DreamScene' : 'Windows Vista Ultimate DreamScene'}</span>
          </span>
          <button type="button" onClick={() => setOpen(false)} className="w-6 h-6 rounded hover:bg-red-600 flex items-center justify-center cursor-pointer">
            x
          </button>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DREAMSCENE_OPTIONS.map((opt) => {
            const active = sceneId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDreamScene(opt.id);
                  if (era !== 'vista' && opt.id !== 'none') {
                    useSystem.getState().switchEra('vista');
                  }
                }}
                className={`p-2 rounded-xl border-2 text-start transition-all cursor-pointer flex flex-col gap-1.5 ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 shadow-[0_0_16px_rgba(34,211,238,0.3)]'
                    : 'border-white/15 bg-white/5 hover:bg-white/10'
                }`}
              >
                <DreamScenePreviewCanvas sceneId={opt.id} width={250} height={104} className="w-full h-auto" />
                <div className="font-bold text-white flex items-center justify-between">
                  <span>{isFa ? opt.labelFa : opt.labelEn}</span>
                  {active && <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-black">ACTIVE</span>}
                </div>
                <div className="text-[10.5px] text-slate-300">{isFa ? opt.descFa : opt.descEn}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
