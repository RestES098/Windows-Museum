/**
 * Phase 5A-R3: Reusable, Ultra-Deep Interactive OS Utilities for XP / Vista / Win 7 / Win 8
 * Zero Unicode emojis — pure React, HTML5 Canvas, inline SVG & Web Audio!
 * Exports:
 * 1. ScreenSaverStudio (4 live 60fps Canvas screensavers + Wait timer + Preview Fullscreen)
 * 2. SystemRestorePanel (Real named JSON snapshots + restore rollback + delete)
 * 3. ClearTypeTunerPanel (4-step interactive text clarity comparison wizard)
 * 4. VolumeMixerPanel (Per-app vertical faders: Master, System, Browser, Media + Mono/Spatial)
 * 5. FolderOptionsPanel (General | View tabs prepping Phase 5B VFS!)
 * 6. RegionClockPanel (12h/24h, Seconds, Live Gregorian <-> Jalali/Shamsi, First Day, FA/EN)
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  useSystemSettings,
  type CalendarTypeOption,
  type FirstDayOption,
  type ScreenSaverMode,
} from '../../system/systemSettingsStore';

export type DeepUtilEra = 'xp' | 'vista' | '7' | '8' | '10' | '11';

function getSkinClasses(era: DeepUtilEra) {
  if (era === 'xp') {
    return {
      card: 'bg-[#FCFCFE] border border-[#919B9C] rounded-[3px] text-black',
      btn: 'px-3 py-1 bg-gradient-to-b from-white to-[#DFD9C3] border border-[#003C74] rounded-[3px] text-[#111] font-semibold cursor-pointer hover:brightness-95',
      primary: 'px-3 py-1 bg-[#245EDB] text-white border border-[#003C74] rounded-[3px] font-semibold cursor-pointer',
      accent: '#245EDB',
    };
  }
  if (era === 'vista') {
    return {
      card: 'bg-[#F4FAF9] border border-[#9BBFBA] rounded text-slate-900',
      btn: 'px-3 py-1 bg-white border border-[#6E9E98] rounded text-[#0F5C52] font-semibold cursor-pointer hover:bg-teal-50',
      primary: 'px-3 py-1 bg-[#0F5C52] text-white rounded font-semibold cursor-pointer',
      accent: '#0F5C52',
    };
  }
  if (era === '7') {
    return {
      card: 'bg-[#F4F8FD] border border-[#B7D0EA] rounded text-slate-900',
      btn: 'px-3 py-1 bg-white border border-[#7DA2CE] rounded text-[#003366] font-semibold cursor-pointer hover:bg-sky-50',
      primary: 'px-3 py-1 bg-[#0066CC] text-white rounded font-semibold cursor-pointer',
      accent: '#0066CC',
    };
  }
  if (era === '8') {
    return {
      card: 'bg-[#F8F8F8] border border-slate-300 rounded-none text-slate-900',
      btn: 'px-3 py-1 bg-white border border-slate-400 rounded-none text-slate-900 font-semibold cursor-pointer hover:bg-slate-100',
      primary: 'px-3 py-1 bg-[#0072C6] text-white rounded-none font-semibold cursor-pointer',
      accent: '#0072C6',
    };
  }
  return {
    card: 'bg-white border border-slate-200 rounded-lg text-slate-900',
    btn: 'px-3 py-1 bg-slate-100 border border-slate-300 rounded-md font-semibold cursor-pointer',
    primary: 'px-3 py-1 bg-[#0078D4] text-white rounded-md font-semibold cursor-pointer',
    accent: '#0078D4',
  };
}

/* ============================================================================
 * 1. LIVE CANVAS SCREEN SAVER STUDIO
 * ============================================================================ */

const ScreensaverCanvas: React.FC<{
  mode: ScreenSaverMode;
  width: number;
  height: number;
}> = ({ mode, width, height }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let tick = 0;

    // Seed stars
    const stars = Array.from({ length: 65 }, () => ({
      x: (Math.random() - 0.5) * width * 2,
      y: (Math.random() - 0.5) * height * 2,
      z: Math.random() * width + 1,
    }));

    // Seed mystify lines
    const pts = [
      { x: 40, y: 30, vx: 2.2, vy: 1.7 },
      { x: 160, y: 40, vx: -1.8, vy: 2.1 },
      { x: 140, y: 120, vx: -2.1, vy: -1.5 },
      { x: 50, y: 110, vx: 1.6, vy: -2.0 },
    ];
    const trail: Array<Array<{ x: number; y: number }>> = [];

    // Seed pipes
    let pipeX = width / 2;
    let pipeY = height / 2;
    let pipeColor = '#22D3EE';
    let dirIdx = 0;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    if (mode === 'pipes') {
      ctx.fillStyle = '#050810';
      ctx.fillRect(0, 0, width, height);
    }

    const draw = () => {
      tick += 1;
      if (mode === 'none') {
        ctx.fillStyle = '#0D1117';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('(None)', width / 2, height / 2 + 4);
        return;
      }

      if (mode === 'starfield' || mode === 'flying_windows') {
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(0, 0, width, height);
        const cx = width / 2;
        const cy = height / 2;
        for (const s of stars) {
          s.z -= mode === 'flying_windows' ? 4.2 : 3.2;
          if (s.z <= 1) {
            s.x = (Math.random() - 0.5) * width * 2;
            s.y = (Math.random() - 0.5) * height * 2;
            s.z = width;
          }
          const k = 128 / s.z;
          const px = cx + s.x * k;
          const py = cy + s.y * k;
          if (px < 0 || px > width || py < 0 || py > height) continue;
          const sz = Math.max(1.2, (1 - s.z / width) * (mode === 'flying_windows' ? 12 : 3.2));
          if (mode === 'flying_windows') {
            const half = sz / 2;
            ctx.fillStyle = '#EF4444';
            ctx.fillRect(px - half, py - half, half, half);
            ctx.fillStyle = '#22C55E';
            ctx.fillRect(px + 1, py - half, half, half);
            ctx.fillStyle = '#3B82F6';
            ctx.fillRect(px - half, py + 1, half, half);
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(px + 1, py + 1, half, half);
          } else {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(px, py, sz, sz);
          }
        }
      } else if (mode === 'mystify') {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(0, 0, width, height);
        for (const p of pts) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 4 || p.x > width - 4) p.vx *= -1;
          if (p.y < 4 || p.y > height - 4) p.vy *= -1;
        }
        trail.push(pts.map((p) => ({ x: p.x, y: p.y })));
        if (trail.length > 7) trail.shift();
        trail.forEach((poly, i) => {
          ctx.beginPath();
          poly.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.closePath();
          ctx.strokeStyle = `hsla(${(tick * 2 + i * 28) % 360}, 85%, 62%, ${(i + 1) / trail.length})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        });
      } else if (mode === 'pipes') {
        if (tick % 6 === 0) {
          if (Math.random() < 0.35) {
            dirIdx = Math.floor(Math.random() * 4);
            ctx.fillStyle = pipeColor;
            ctx.beginPath();
            ctx.arc(pipeX, pipeY, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
          const nx = pipeX + dirs[dirIdx][0] * 14;
          const ny = pipeY + dirs[dirIdx][1] * 14;
          if (nx < 10 || nx > width - 10 || ny < 10 || ny > height - 10) {
            pipeX = Math.random() * (width - 40) + 20;
            pipeY = Math.random() * (height - 40) + 20;
            pipeColor = `hsl(${Math.floor(Math.random() * 360)}, 75%, 56%)`;
          } else {
            ctx.strokeStyle = pipeColor;
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pipeX, pipeY);
            ctx.lineTo(nx, ny);
            ctx.stroke();
            pipeX = nx;
            pipeY = ny;
          }
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode, width, height]);

  return <canvas ref={ref} width={width} height={height} className="block w-full h-full" />;
};

export const ScreenSaverStudio: React.FC<{ era: DeepUtilEra; isFa: boolean }> = ({ era, isFa }) => {
  const { settings, update } = useSystemSettings();
  const [fullscreen, setFullscreen] = useState(false);
  const skin = getSkinClasses(era);

  useEffect(() => {
    if (!fullscreen) return;
    const close = () => setFullscreen(false);
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [fullscreen]);

  return (
    <div className="space-y-3">
      {/* Live CRT Preview Box */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="w-[240px] h-[150px] border-4 border-[#64748B] bg-black rounded-md overflow-hidden shadow-inner shrink-0">
          <ScreensaverCanvas mode={settings.screenSaver} width={240} height={150} />
        </div>
        <div className="space-y-2.5 flex-1 min-w-[180px] text-[11.5px]">
          <label className="block space-y-1">
            <span className="font-bold">{isFa ? 'محافظ صفحه (Screen saver):' : 'Screen saver:'}</span>
            <select
              value={settings.screenSaver}
              onChange={(e) => update({ screenSaver: e.target.value as ScreenSaverMode })}
              className="w-full px-2 py-1 bg-white border border-slate-400"
            >
              <option value="none">(None)</option>
              <option value="starfield">3D Starfield Simulation</option>
              <option value="flying_windows">Flying Windows (Vector)</option>
              <option value="mystify">Mystify Your Mind</option>
              <option value="pipes">3D Pipes</option>
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span>{isFa ? 'زمان انتظار:' : 'Wait:'}</span>
            <select
              value={settings.screenSaverWaitMin}
              onChange={(e) => update({ screenSaverWaitMin: Number(e.target.value) as 1 | 5 | 10 | 15 })}
              className="px-2 py-0.5 bg-white border border-slate-400"
            >
              {[1, 5, 10, 15].map((m) => (
                <option key={m} value={m}>{m} min</option>
              ))}
            </select>
            <button type="button" onClick={() => setFullscreen(true)} className={skin.primary}>
              {isFa ? 'پیش‌نمایش تمام‌صفحه' : 'Preview Fullscreen'}
            </button>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.screenSaverOnResumeLogon}
              onChange={(e) => update({ screenSaverOnResumeLogon: e.target.checked })}
            />
            <span>{isFa ? 'نمایش صفحه ورود هنگام بازگشت' : 'On resume, display logon screen'}</span>
          </label>
        </div>
      </div>

      {fullscreen && (
        <div
          onClick={() => setFullscreen(false)}
          className="fixed inset-0 z-[13500] bg-black cursor-pointer"
          title="Click or press any key to exit"
        >
          <ScreensaverCanvas
            mode={settings.screenSaver}
            width={Math.min(1280, window.innerWidth)}
            height={Math.min(720, window.innerHeight)}
          />
          <div className="fixed bottom-4 inset-x-0 text-center text-white/70 text-xs font-mono">
            {isFa ? 'برای خروج کلیک کنید یا کلیدی را فشار دهید' : 'Click or press any key to exit preview'}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. REAL SYSTEM RESTORE POINTS ENGINE
 * ============================================================================ */

export const SystemRestorePanel: React.FC<{ era: DeepUtilEra; isFa: boolean; muted: boolean }> = ({
  era,
  isFa,
  muted,
}) => {
  const { settings, createRestorePoint, applyRestorePoint, deleteRestorePoint } = useSystemSettings();
  const [label, setLabel] = useState('');
  const skin = getSkinClasses(era);

  const handleCreate = () => {
    const rp = createRestorePoint(label || `Manual Checkpoint (${era.toUpperCase()})`, era);
    setLabel('');
    playSnapPop(muted);
    emitOsNotification({
      title: isFa ? 'نقطه بازیابی ایجاد شد' : 'Restore Point Created',
      body: rp.label,
      appName: 'System Restore',
      iconKind: 'system',
    });
  };

  const handleRestore = (id: string) => {
    const applied = applyRestorePoint(id);
    if (!applied) return;
    playHardwarePlugChime(muted);
    emitOsNotification({
      title: isFa ? 'تنظیمات سیستم بازیابی شد' : 'System Settings Restored',
      body: `Rolled back to: ${applied.label}`,
      appName: 'System Restore',
      iconKind: 'system',
    });
  };

  return (
    <div className="space-y-3 text-[11.5px]">
      <div className={`p-3 space-y-2 ${skin.card}`}>
        <div className="font-bold">
          {isFa ? 'ایجاد نقطه بازیابی سیستم (Snapshot واقعی)' : 'Create a System Restore Point'}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={isFa ? 'مثلاً: قبل از تغییر رنگ Aero' : 'e.g. Before changing Aero Glass'}
            className="flex-1 min-w-[160px] px-2 py-1 bg-white border border-slate-400 select-text"
          />
          <button type="button" onClick={handleCreate} className={skin.primary}>
            {isFa ? 'ایجاد نقطه بازیابی' : 'Create'}
          </button>
        </div>
      </div>

      <div className={`divide-y divide-slate-200 ${skin.card}`}>
        {settings.restorePoints.map((rp) => (
          <div key={rp.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-bold truncate">{rp.label}</div>
              <div className="text-[10px] font-mono opacity-70">
                {new Date(rp.createdAt).toLocaleString()} · Era: {rp.era}
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button type="button" onClick={() => handleRestore(rp.id)} className={skin.btn}>
                {isFa ? 'بازیابی' : 'Restore'}
              </button>
              {settings.restorePoints.length > 1 && (
                <button
                  type="button"
                  onClick={() => deleteRestorePoint(rp.id)}
                  className="px-2 py-1 bg-red-600/15 text-red-700 border border-red-300 rounded text-[10.5px] cursor-pointer"
                >
                  {isFa ? 'حذف' : 'Delete'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. 4-STEP INTERACTIVE CLEARTYPE TEXT TUNER
 * ============================================================================ */

export const ClearTypeTunerPanel: React.FC<{ era: DeepUtilEra; isFa: boolean }> = ({ era, isFa }) => {
  const { settings, update } = useSystemSettings();
  const skin = getSkinClasses(era);

  const samples: Array<{ lvl: 1 | 2 | 3 | 4; label: string; style: React.CSSProperties }> = [
    { lvl: 1, label: 'Crisp Classic (No AA)', style: { fontWeight: 500, letterSpacing: '0.02em', WebkitFontSmoothing: 'none' } },
    { lvl: 2, label: 'Balanced ClearType', style: { fontWeight: 400, letterSpacing: '0em', WebkitFontSmoothing: 'auto' } },
    { lvl: 3, label: 'Smooth Subpixel', style: { fontWeight: 500, letterSpacing: '-0.01em', WebkitFontSmoothing: 'antialiased' } },
    { lvl: 4, label: 'High Contrast Bold', style: { fontWeight: 700, letterSpacing: '-0.015em', WebkitFontSmoothing: 'antialiased' } },
  ];

  return (
    <div className="space-y-2.5 text-[11.5px]">
      <div className="font-bold">
        {isFa
          ? 'تنظیم وضوح متون ClearType — نمونه واضح‌تر را انتخاب کنید:'
          : 'ClearType Text Tuner — Click the text sample that looks best to you:'}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {samples.map((s) => {
          const active = settings.clearTypeLevel === s.lvl;
          return (
            <button
              key={s.lvl}
              type="button"
              onClick={() => update({ clearTypeLevel: s.lvl })}
              className={`p-3 text-start cursor-pointer ${skin.card}`}
              style={active ? { outline: `2px solid ${skin.accent}` } : undefined}
            >
              <div className="text-[10px] font-bold opacity-70 mb-1">
                Step {s.lvl}/4 · {s.label}
              </div>
              <div className="text-[13px] leading-snug" style={s.style}>
                Windows Museum · Collector's Edition — The quick brown fox jumps over the lazy dog.
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. PER-APP VOLUME MIXER
 * ============================================================================ */

export const VolumeMixerPanel: React.FC<{
  era: DeepUtilEra;
  isFa: boolean;
  muted: boolean;
  setMuted: (m: boolean) => void;
}> = ({ era, isFa, muted, setMuted }) => {
  const { settings, update } = useSystemSettings();
  const skin = getSkinClasses(era);

  const channels: Array<{ key: 'volMaster' | 'volSystem' | 'volBrowser' | 'volMedia'; label: string }> = [
    { key: 'volMaster', label: isFa ? 'اصلی (Master)' : 'Speakers' },
    { key: 'volSystem', label: isFa ? 'صدای سیستم' : 'System Sounds' },
    { key: 'volBrowser', label: isFa ? 'مرورگر وب' : 'Web Browser' },
    { key: 'volMedia', label: isFa ? 'مدیا پلیر' : 'Media Player' },
  ];

  return (
    <div className={`p-3.5 space-y-3 text-[11.5px] ${skin.card}`}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        {channels.map((ch) => (
          <div key={ch.key} className="p-2 bg-white/80 border border-slate-300/70 space-y-2">
            <div className="font-bold text-[11px] truncate">{ch.label}</div>
            <input
              type="range"
              min={0}
              max={100}
              value={settings[ch.key]}
              onChange={(e) => update({ [ch.key]: Number(e.target.value) })}
              className="w-full"
            />
            <div className="font-mono text-[10px]">{muted ? 'MUTED' : `${settings[ch.key]}%`}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-200">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} />
          <span>{isFa ? 'بی‌صدا' : 'Mute All'}</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={settings.monoAudio} onChange={(e) => update({ monoAudio: e.target.checked })} />
          <span>Mono Audio</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={settings.spatialSound} onChange={(e) => update({ spatialSound: e.target.checked })} />
          <span>Spatial Sound</span>
        </label>
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.syncVolume();
            playHardwarePlugChime(muted);
          }}
          className={skin.btn}
        >
          {isFa ? 'تست صدا' : 'Test Chime'}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. FOLDER OPTIONS PANEL (Prepping Phase 5B VFS!)
 * ============================================================================ */

export const FolderOptionsPanel: React.FC<{ era: DeepUtilEra; isFa: boolean }> = ({ era, isFa }) => {
  const { settings, update } = useSystemSettings();
  const [tab, setTab] = useState<'general' | 'view'>('view');
  const skin = getSkinClasses(era);

  return (
    <div className="space-y-2.5 text-[11.5px]">
      <div className="flex gap-1.5">
        <button type="button" onClick={() => setTab('general')} className={tab === 'general' ? skin.primary : skin.btn}>
          General
        </button>
        <button type="button" onClick={() => setTab('view')} className={tab === 'view' ? skin.primary : skin.btn}>
          View
        </button>
      </div>
      <div className={`p-3.5 space-y-2.5 ${skin.card}`}>
        {tab === 'general' ? (
          <div className="space-y-2">
            <div className="font-bold">Click items as follows:</div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="folder-click"
                checked={settings.singleClickOpen}
                onChange={() => update({ singleClickOpen: true })}
              />
              <span>Single-click to open an item (point to select)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="folder-click"
                checked={!settings.singleClickOpen}
                onChange={() => update({ singleClickOpen: false })}
              />
              <span>Double-click to open an item (single-click to select)</span>
            </label>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showHiddenFiles}
                onChange={(e) => update({ showHiddenFiles: e.target.checked })}
              />
              <span>{isFa ? 'نمایش فایل‌ها و پوشه‌های مخفی' : 'Show hidden files, folders, and drives'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={!settings.showFileExtensions}
                onChange={(e) => update({ showFileExtensions: !e.target.checked })}
              />
              <span>{isFa ? 'مخفی کردن پسوند فایل‌های شناخته‌شده' : 'Hide extensions for known file types'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showPreviewHandlers}
                onChange={(e) => update({ showPreviewHandlers: e.target.checked })}
              />
              <span>Show preview handlers in preview pane</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. REGION & LIVE GREGORIAN / JALALI (SHAMSI) CLOCK PANEL
 * ============================================================================ */

export const RegionClockPanel: React.FC<{
  era: DeepUtilEra;
  isFa: boolean;
  setLang: (l: 'fa' | 'en') => void;
}> = ({ era, isFa, setLang }) => {
  const { settings, update } = useSystemSettings();
  const [now, setNow] = useState(() => new Date());
  const skin = getSkinClasses(era);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const previewDate = useMemo(() => {
    try {
      if (settings.calendarType === 'jalali') {
        return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).format(now);
      }
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(now);
    } catch {
      return now.toDateString();
    }
  }, [now, settings.calendarType]);

  const previewTime = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        ...(settings.clockShowSeconds ? { second: '2-digit' } : {}),
        hour12: !settings.clock24h,
      }).format(now);
    } catch {
      return now.toLocaleTimeString();
    }
  }, [now, settings.clock24h, settings.clockShowSeconds, isFa]);

  return (
    <div className={`p-3.5 space-y-3 text-[11.5px] ${skin.card}`}>
      <div className="p-2.5 bg-white border border-slate-300/70 flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-sm">{previewDate}</span>
        <span className="font-mono font-bold">{previewTime}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="font-bold">{isFa ? 'نوع تقویم نوار وظیفه:' : 'Taskbar Calendar:'}</span>
          <select
            value={settings.calendarType}
            onChange={(e) => update({ calendarType: e.target.value as CalendarTypeOption })}
            className="w-full px-2 py-1 bg-white border border-slate-400"
          >
            <option value="gregorian">Gregorian (میلادی)</option>
            <option value="jalali">Jalali / Shamsi (هجری شمسی)</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-bold">{isFa ? 'شروع هفته:' : 'First day of week:'}</span>
          <select
            value={settings.firstDayOfWeek}
            onChange={(e) => update({ firstDayOfWeek: e.target.value as FirstDayOption })}
            className="w-full px-2 py-1 bg-white border border-slate-400"
          >
            <option value="sat">Saturday (شنبه)</option>
            <option value="sun">Sunday (یکشنبه)</option>
            <option value="mon">Monday (دوشنبه)</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-3 items-center pt-1">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={settings.clock24h} onChange={(e) => update({ clock24h: e.target.checked })} />
          <span>{isFa ? 'ساعت ۲۴ ساعته' : '24-hour clock'}</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={settings.clockShowSeconds} onChange={(e) => update({ clockShowSeconds: e.target.checked })} />
          <span>{isFa ? 'نمایش ثانیه در ساعت' : 'Show seconds in tray clock'}</span>
        </label>
      </div>

      <div className="flex gap-2 pt-2 border-t border-slate-200">
        <button type="button" onClick={() => setLang('fa')} className={isFa ? skin.primary : skin.btn}>
          فارسی (FA)
        </button>
        <button type="button" onClick={() => setLang('en')} className={!isFa ? skin.primary : skin.btn}>
          English (EN)
        </button>
      </div>
    </div>
  );
};
