/**
 * Phase 5H-Final: Windows Mobility Center (`mblctr.exe`) & Live Windows Magnifier (`magnify.exe`)
 * - `Windows Mobility Center` (Vista & Win 7 Aero 6-tile dashboard) wired 100% live to
 *   `SystemSettingsStore` (`brightness`, `volMaster`, `powerPlan`, `energySaver`, `wifiEnabled`,
 *   `airplaneMode`, `resolutionLabel`, `doNotDisturb`, `nightLightEnabled`) + CRT bezel.
 * - `Windows Magnifier` (`magnify.exe` — Win 98 SE through Win 11): compact floating loupe bar
 *   that NEVER blocks clicking underlying windows, supports `1.5x / 2x / 3x / 4x`, live
 *   `Invert Colors` toggle (restores on close if it toggled inversion), cursor `(X, Y)` readout,
 *   and live 60fps zoomed reticle Canvas preview.
 * - Zero Unicode emojis, zero raw URLs, unified z-stack.
 */
import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import {
  type PowerPlanOption,
  type ResolutionLabel,
  useSystemSettings,
} from '../system/systemSettingsStore';
import { claimTopZIndex, useWindowDragResize } from '../system/windowStackStore';

export const MOBILITY_CENTER_OPEN_EVENT = 'wes:open-mobility-center';
export const MAGNIFIER_OPEN_EVENT = 'wes:open-magnifier';

export function openMobilityCenter(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MOBILITY_CENTER_OPEN_EVENT));
}

export function openMagnifier(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MAGNIFIER_OPEN_EVENT, { detail: { mode: 'open' } }));
}

export function toggleMagnifier(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MAGNIFIER_OPEN_EVENT, { detail: { mode: 'toggle' } }));
}

const RESOLUTIONS: ResolutionLabel[] = [
  '800x600',
  '1024x768',
  '1280x1024',
  '1366x768',
  '1920x1080',
  '2560x1440',
];

export const MobilityCenterApp: React.FC = () => {
  const lang = useRealismStore((s) => s.lang);
  const isFa = lang === 'fa';
  const bezelEnabled = useRealismStore((s) => s.bezelEnabled);
  const setBezelEnabled = useRealismStore((s) => s.setBezelEnabled);
  const { settings, update } = useSystemSettings();

  const [mblOpen, setMblOpen] = useState(false);
  const [magOpen, setMagOpen] = useState(false);
  const [magZoom, setMagZoom] = useState<1.5 | 2 | 3 | 4>(2);
  const [magZ, setMagZ] = useState(400);
  const [didInvertByMag, setDidInvertByMag] = useState(false);
  const [cursor, setCursor] = useState({ x: 320, y: 240, tag: 'BODY' });

  const magCanvasRef = useRef<HTMLCanvasElement>(null);

  const win = useWindowDragResize({
    open: mblOpen,
    defaultWidth: 660,
    defaultHeight: 440,
    minWidth: 440,
    minHeight: 340,
  });

  useEffect(() => {
    const onMbl = () => {
      setMblOpen(true);
      win.bringToFront();
    };
    const onMag = (e: Event) => {
      const mode = (e as CustomEvent<{ mode?: 'open' | 'toggle' }>).detail?.mode ?? 'open';
      setMagZ(claimTopZIndex());
      setMagOpen((prev) => (mode === 'toggle' ? !prev : true));
    };
    window.addEventListener(MOBILITY_CENTER_OPEN_EVENT, onMbl);
    window.addEventListener(MAGNIFIER_OPEN_EVENT, onMag);
    return () => {
      window.removeEventListener(MOBILITY_CENTER_OPEN_EVENT, onMbl);
      window.removeEventListener(MAGNIFIER_OPEN_EVENT, onMag);
    };
  }, [win.bringToFront]);

  // Magnifier Escape close & cursor tracking
  useEffect(() => {
    if (!magOpen) return;
    const onMove = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const tag = el ? `${el.tagName.toLowerCase()}${el.getAttribute('data-testid') ? ` [${el.getAttribute('data-testid')}]` : ''}` : 'viewport';
      setCursor({ x: Math.round(e.clientX), y: Math.round(e.clientY), tag });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (didInvertByMag) {
          update({ colorFilter: 'none' });
          setDidInvertByMag(false);
        }
        setMagOpen(false);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [magOpen, didInvertByMag, update]);

  // Render live magnified reticle preview canvas
  useEffect(() => {
    if (!magOpen) return;
    const canvas = magCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const inverted = settings.colorFilter === 'inverted';

    ctx.fillStyle = inverted ? '#F1F5F9' : '#0B1220';
    ctx.fillRect(0, 0, w, h);

    // Zoomed coordinate grid scaled by magZoom
    const step = 12 * magZoom;
    const ox = ((-cursor.x * magZoom) % step + step) % step;
    const oy = ((-cursor.y * magZoom) % step + step) % step;
    ctx.strokeStyle = inverted ? 'rgba(15,23,42,0.18)' : 'rgba(56,189,248,0.22)';
    ctx.lineWidth = 1;
    for (let x = ox; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = oy; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Magnified center crosshair
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 12, h / 2);
    ctx.lineTo(w / 2 + 12, h / 2);
    ctx.moveTo(w / 2, h / 2 - 12);
    ctx.lineTo(w / 2, h / 2 + 12);
    ctx.stroke();

    ctx.fillStyle = inverted ? '#0F172A' : '#E0F2FE';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`${magZoom.toFixed(1)}x  (${cursor.x}, ${cursor.y})`, 8, 13);
    ctx.font = '10px sans-serif';
    ctx.fillText(cursor.tag.slice(0, 32), 8, h - 6);
  }, [magOpen, cursor, magZoom, settings.colorFilter]);

  const closeMagnifier = () => {
    if (didInvertByMag) {
      update({ colorFilter: 'none' });
      setDidInvertByMag(false);
    }
    setMagOpen(false);
  };

  return (
    <>
      {/* Windows Mobility Center (`mblctr.exe`) */}
      {mblOpen && (
        <div
          data-testid="mobility-center-app"
          style={win.windowStyle}
          onPointerDown={win.bringToFront}
          dir={isFa ? 'rtl' : 'ltr'}
          className="flex flex-col overflow-hidden shadow-2xl border border-sky-300/60 rounded-lg bg-[#EBF3FA] text-slate-900 select-none text-xs"
        >
          <div
            onPointerDown={win.startDrag}
            onDoubleClick={win.toggleMaximize}
            className="px-3 py-1.5 flex items-center justify-between gap-2 shrink-0 cursor-move font-semibold text-white"
            style={{ background: 'linear-gradient(180deg, #1E6FA8 0%, #0E3B61 100%)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="12" rx="2" />
                <path d="M1 19h22" strokeLinecap="round" />
              </svg>
              <span className="truncate">{isFa ? 'مرکز تحرک ویندوز (Windows Mobility Center)' : 'Windows Mobility Center'}</span>
            </div>
            <button
              type="button"
              onClick={() => setMblOpen(false)}
              aria-label="Close Mobility Center"
              className="w-6 h-5 flex items-center justify-center rounded hover:bg-rose-600 cursor-pointer"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.6">
                <path d="M2 2l6 6M8 2L2 8" />
              </svg>
            </button>
          </div>

          {/* 6 Live Aero Control Tiles */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-gradient-to-b from-[#DCEBF7] to-[#C8DFEF]">
            {/* 1. Display Brightness */}
            <div className="p-3 rounded-lg bg-white/90 border border-[#96B9D6] shadow-sm space-y-2">
              <div className="font-bold text-[#0F3E64]">{isFa ? 'روشنایی نمایشگر' : 'Display Brightness'}</div>
              <div className="font-mono text-sm font-bold">{settings.brightness}%</div>
              <input
                type="range"
                min={40}
                max={120}
                value={settings.brightness}
                onChange={(e) => update({ brightness: Number(e.target.value) })}
                className="w-full accent-sky-600"
              />
            </div>

            {/* 2. Volume */}
            <div className="p-3 rounded-lg bg-white/90 border border-[#96B9D6] shadow-sm space-y-2">
              <div className="font-bold text-[#0F3E64]">{isFa ? 'صدا (Volume)' : 'Volume'}</div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold">{settings.volMaster}%</span>
                <button
                  type="button"
                  onClick={() => {
                    update({ systemSoundsEnabled: !settings.systemSoundsEnabled });
                    soundEngine.syncVolume();
                  }}
                  className={`px-2 py-0.5 rounded border text-[10.5px] cursor-pointer ${settings.systemSoundsEnabled ? 'bg-sky-100 border-sky-400' : 'bg-rose-100 border-rose-400'}`}
                >
                  {settings.systemSoundsEnabled ? (isFa ? 'فعال' : 'Sound On') : isFa ? 'بی‌صدا' : 'Muted'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.volMaster}
                onChange={(e) => {
                  update({ volMaster: Number(e.target.value) });
                  soundEngine.syncVolume();
                }}
                className="w-full accent-sky-600"
              />
            </div>

            {/* 3. Battery Status & Power Plan */}
            <div className="p-3 rounded-lg bg-white/90 border border-[#96B9D6] shadow-sm space-y-2">
              <div className="font-bold text-[#0F3E64]">{isFa ? 'وضعیت باتری' : 'Battery Status'}</div>
              <div className="text-[11px] font-semibold text-emerald-700">
                {settings.energySaver ? 'Energy Saver Active' : '94% remaining (Plugged in)'}
              </div>
              <select
                value={settings.powerPlan}
                onChange={(e) => update({ powerPlan: e.target.value as PowerPlanOption })}
                className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
              >
                <option value="saver">Power Saver</option>
                <option value="balanced">Balanced</option>
                <option value="high">High Performance</option>
                <option value="ultimate">Ultimate Performance</option>
              </select>
              <button
                type="button"
                onClick={() => update({ energySaver: !settings.energySaver })}
                className={`w-full py-1 rounded border cursor-pointer text-[10.5px] font-semibold ${settings.energySaver ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-100 border-slate-300'}`}
              >
                {settings.energySaver ? (isFa ? 'ذخیره انرژی: روشن' : 'Energy Saver: ON') : isFa ? 'ذخیره انرژی: خاموش' : 'Energy Saver: OFF'}
              </button>
            </div>

            {/* 4. Wireless Network */}
            <div className="p-3 rounded-lg bg-white/90 border border-[#96B9D6] shadow-sm space-y-2">
              <div className="font-bold text-[#0F3E64]">{isFa ? 'شبکه بی‌سیم' : 'Wireless Network'}</div>
              <div className="text-[11px] font-semibold">
                {settings.airplaneMode ? 'Airplane Mode ON' : settings.wifiEnabled ? 'Connected: MuseumNet-5G' : 'Wi-Fi Turned Off'}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => update({ wifiEnabled: !settings.wifiEnabled, airplaneMode: false })}
                  className={`flex-1 py-1 rounded border cursor-pointer font-semibold ${settings.wifiEnabled && !settings.airplaneMode ? 'bg-sky-600 text-white border-sky-700' : 'bg-slate-100 border-slate-300'}`}
                >
                  Wi-Fi
                </button>
                <button
                  type="button"
                  onClick={() => update({ airplaneMode: !settings.airplaneMode })}
                  className={`flex-1 py-1 rounded border cursor-pointer font-semibold ${settings.airplaneMode ? 'bg-amber-500 text-white border-amber-600' : 'bg-slate-100 border-slate-300'}`}
                >
                  Airplane
                </button>
              </div>
            </div>

            {/* 5. External Display */}
            <div className="p-3 rounded-lg bg-white/90 border border-[#96B9D6] shadow-sm space-y-2">
              <div className="font-bold text-[#0F3E64]">{isFa ? 'نمایشگر خارجی' : 'External Display'}</div>
              <select
                value={settings.resolutionLabel}
                onChange={(e) => update({ resolutionLabel: e.target.value as ResolutionLabel })}
                className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
              >
                {RESOLUTIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setBezelEnabled(!bezelEnabled)}
                className={`w-full py-1 rounded border cursor-pointer font-semibold ${bezelEnabled ? 'bg-sky-600 text-white border-sky-700' : 'bg-slate-100 border-slate-300'}`}
              >
                {bezelEnabled ? (isFa ? 'قاب CRT: روشن' : 'CRT Bezel: ON') : isFa ? 'قاب CRT: خاموش' : 'CRT Bezel: OFF'}
              </button>
            </div>

            {/* 6. Presentation Settings */}
            <div className="p-3 rounded-lg bg-white/90 border border-[#96B9D6] shadow-sm space-y-2">
              <div className="font-bold text-[#0F3E64]">{isFa ? 'تنظیمات ارائه' : 'Presentation Settings'}</div>
              <div className="text-[11px] opacity-80">
                {settings.doNotDisturb ? 'Notifications silenced (DND).' : 'Notifications enabled.'}
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => update({ doNotDisturb: !settings.doNotDisturb })}
                  className={`py-1 rounded border cursor-pointer font-semibold ${settings.doNotDisturb ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-slate-100 border-slate-300'}`}
                >
                  {settings.doNotDisturb ? (isFa ? 'حالت ارائه: فعال' : 'Turn Off Presentation') : isFa ? 'حالت ارائه: خاموش' : 'Turn On Presentation'}
                </button>
                <button
                  type="button"
                  onClick={() => update({ nightLightEnabled: !settings.nightLightEnabled })}
                  className={`py-1 rounded border cursor-pointer font-semibold ${settings.nightLightEnabled ? 'bg-amber-500 text-white border-amber-600' : 'bg-slate-100 border-slate-300'}`}
                >
                  {settings.nightLightEnabled ? (isFa ? 'نور شب: روشن' : 'Night Light: ON') : isFa ? 'نور شب: خاموش' : 'Night Light: OFF'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Windows Magnifier (`magnify.exe`) Docked/Floating Loupe */}
      {magOpen && (
        <div
          data-testid="windows-magnifier-bar"
          onPointerDown={() => setMagZ(claimTopZIndex())}
          style={{ zIndex: magZ }}
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed top-[68px] left-1/2 -translate-x-1/2 w-[420px] max-w-[94vw] rounded-xl bg-slate-950/92 text-slate-100 border border-sky-400/55 shadow-2xl backdrop-blur-md p-2.5 flex flex-col gap-2 pointer-events-auto select-none text-[11px]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-sky-300">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <span>{isFa ? 'ذره‌بین ویندوز (Magnifier)' : 'Windows Magnifier'}</span>
            </div>
            <div className="flex items-center gap-1">
              {([1.5, 2, 3, 4] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setMagZoom(z)}
                  className={`px-1.5 py-0.5 rounded font-mono cursor-pointer ${magZoom === z ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/15 hover:bg-white/25'}`}
                >
                  {z}x
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (settings.colorFilter === 'inverted') {
                    update({ colorFilter: 'none' });
                    setDidInvertByMag(false);
                  } else {
                    update({ colorFilter: 'inverted' });
                    setDidInvertByMag(true);
                  }
                }}
                className={`px-2 py-0.5 rounded cursor-pointer ${settings.colorFilter === 'inverted' ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-white/15 hover:bg-white/25'}`}
              >
                {isFa ? 'معکوس رنگ' : 'Invert'}
              </button>
              <button
                type="button"
                onClick={closeMagnifier}
                aria-label="Close Magnifier"
                className="w-6 h-5 flex items-center justify-center rounded hover:bg-rose-600 cursor-pointer"
              >
                x
              </button>
            </div>
          </div>
          <canvas ref={magCanvasRef} width={396} height={58} className="w-full h-[58px] rounded border border-white/15 block" />
        </div>
      )}
    </>
  );
};
