/**
 * Phase 5A-3: Ground-Up Dedicated Control Panels for:
 * - WinVistaControlPanel (2007: Emerald-teal Aurora left rail + 4-pillar Security Center + Brick-Wall Defender + WEI 5.9)
 * - Win7ControlPanel (2009: Airy white Crystal Aero canvas + View by Category/Large/Small + White Flag Action Center + 16-swatch Aero Color Mixer + WEI 7.9)
 * - Win8ControlPanel (2012-13: True Dual Architecture — Full-Bleed Metro PC Settings [8.0 vs 8.1] + Classic Desktop Control Panel w/ Fortress Defender)
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { playHardwarePlugChime, playSnapPop } from '../../browser/retroBrowserAudio';
import { ERA_AVATARS, EraAvatarSvg, saveUserProfile, useUserProfile } from '../../data/eraAvatars';
import {
  bumpDriverPatch,
  computeWeiBaseScore,
  resolveEraHardwareProfile,
  type DeviceCategoryId,
  type DeviceNodeItem,
} from '../../data/eraHardwareRegistry';
import { useSystem } from '../../kernel/system';
import { emitOsNotification } from '../../system/EraNotificationToast';
import {
  ActionCenterFlagSvg,
  AeroIcon,
  DefenderBrickShieldSvg,
  DefenderFortressShieldSvg,
  MetroGlyph,
  VistaSecurityShieldSvg,
  type AeroIconKind,
  type MetroGlyphKind,
} from './AeroMetroIcons';
import { DEFENDER_EVENT, DefenderScannerEngine, loadDefenderState } from './DefenderScannerEngine';

export interface AeroMetroContext {
  era: 'vista' | '7' | '8';
  win8Edition: '8' | '8.1';
  onChangeWin8Edition: (ed: '8' | '8.1') => void;
  aeroGlassTint: string;
  setAeroGlassTint: (hex: string) => void;
  aeroGlassAlpha: number;
  setAeroGlassAlpha: (alpha: number) => void;
  aeroGlass: boolean;
  setAeroGlass: (on: boolean) => void;
  accentColor: string;
  setAccentColor: (hex: string) => void;
  crtEnabled: boolean;
  setCrtEnabled: (on: boolean) => void;
  nightLight: boolean;
  setNightLight: (on: boolean) => void;
  pointerTrails: boolean;
  setPointerTrails: (on: boolean) => void;
  authenticBoot: boolean;
  setAuthenticBoot: (on: boolean) => void;
  isFa: boolean;
  setLang: (lang: 'fa' | 'en') => void;
  muted: boolean;
  setMuted: (m: boolean) => void;
  soundVolume: number;
  setSoundVolume: (v: number) => void;
  initialSection?: string;
}

type AeroSection =
  | 'home'
  | 'security'
  | 'defender'
  | 'action-center'
  | 'personalize'
  | 'network'
  | 'system'
  | 'programs'
  | 'power'
  | 'users'
  | 'sound'
  | 'clock';

const AERO_16_SWATCHES = [
  { name: 'Sky', hex: '#2B88D8' },
  { name: 'Twilight', hex: '#4F6BED' },
  { name: 'Sea', hex: '#0099BC' },
  { name: 'Leaf', hex: '#107C10' },
  { name: 'Lime', hex: '#498205' },
  { name: 'Sun', hex: '#FFB900' },
  { name: 'Honey', hex: '#CA5010' },
  { name: 'Frost', hex: '#88A6B8' },
  { name: 'Lavender', hex: '#8764B8' },
  { name: 'Graphite', hex: '#4A5459' },
  { name: 'Ruby', hex: '#C50F1F' },
  { name: 'Fuchsia', hex: '#C239B3' },
  { name: 'Rose', hex: '#E3008C' },
  { name: 'Chocolate', hex: '#7A5230' },
  { name: 'Slate', hex: '#5D6A78' },
  { name: 'Ice', hex: '#38BDF8' },
];

const WIN8_START_PATTERNS = [
  { id: 'ribs', label: 'Diagonal Ribs' },
  { id: 'lines', label: 'Metro Waves' },
  { id: 'tartan', label: 'Prism Grid' },
  { id: 'rays', label: 'Sunburst' },
  { id: 'blocks', label: 'Mosaic Blocks' },
  { id: 'stars', label: 'Aurora Dots' },
];

const METRO_ACCENTS = ['#4617B4', '#0072C6', '#008299', '#008A00', '#D24726', '#AC193D', '#094AB2', '#5133AB'];

/* ============================================================================
 * Shared Interactive Views (Network Map, Aero Color Mixer, WEI + Device Mgr,
 * Programs & Features, Power, Users/UAC, Action Center, Sound/Mouse/Clock)
 * ============================================================================ */

const NetworkMapView: React.FC<{ ctx: AeroMetroContext }> = ({ ctx }) => {
  const [node, setNode] = useState<'pc' | 'router' | 'net'>('router');
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagResult, setDiagResult] = useState<string | null>(null);
  const profile = useUserProfile();

  const runDiag = () => {
    setDiagnosing(true);
    setDiagResult(null);
    window.setTimeout(() => {
      setDiagnosing(false);
      playHardwarePlugChime(ctx.muted);
      setDiagResult(
        ctx.isFa
          ? 'بررسی شبکه کامل شد: اتصال به اینترنت و DNS بدون خطا برقرار است (پینگ 14ms).'
          : 'Diagnostics complete: IPv4, Gateway & DNS are healthy (14ms latency).',
      );
    }, 1100);
  };

  const nodeBox = (id: 'pc' | 'router' | 'net', title: string, sub: string) => (
    <button
      type="button"
      onClick={() => setNode(id)}
      className={`px-3 py-2.5 border text-center min-w-[100px] cursor-pointer transition-colors ${
        ctx.era === '8' ? 'rounded-none' : 'rounded-lg'
      } ${
        node === id
          ? 'bg-sky-50 border-sky-500 text-sky-900 shadow-sm'
          : 'bg-white border-slate-300 hover:bg-slate-50'
      }`}
    >
      <div className="font-bold text-xs">{title}</div>
      <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="p-4 bg-white border border-slate-200 flex flex-wrap items-center justify-center gap-2 sm:gap-4">
        {nodeBox('pc', profile.computerName, ctx.isFa ? 'این رایانه' : 'This computer')}
        <span className="h-[3px] w-10 bg-emerald-500 hidden sm:inline-block" />
        {nodeBox('router', ctx.isFa ? 'شبکه محلی' : 'Local Network', '192.168.1.1')}
        <span className="h-[3px] w-10 bg-emerald-500 hidden sm:inline-block" />
        {nodeBox('net', ctx.isFa ? 'اینترنت' : 'Internet', 'Connected')}
      </div>

      <div className="p-3 bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="font-mono">
          {node === 'pc' && `IPv4: 192.168.1.42 · Adapter: ${ctx.era === 'vista' ? 'Intel PRO/1000 PL' : 'Realtek GBE'}`}
          {node === 'router' && 'Gateway: 192.168.1.1 · DHCP: Enabled · Signal: 100%'}
          {node === 'net' && 'DNS: 8.8.8.8 / 1.1.1.1 · Access Type: Internet (HTTP/TLS)'}
        </div>
        <button
          type="button"
          disabled={diagnosing}
          onClick={runDiag}
          className={`px-3 py-1 text-[11px] font-bold text-white cursor-pointer disabled:opacity-60 ${
            ctx.era === '8' ? 'bg-[#0072C6]' : 'rounded bg-[#0284C7] hover:brightness-110'
          }`}
        >
          {diagnosing
            ? ctx.isFa
              ? 'در حال بررسی...'
              : 'Diagnosing...'
            : ctx.isFa
              ? 'عیب‌یابی و تعمیر'
              : 'Diagnose and repair'}
        </button>
      </div>
      {diagResult && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-900 text-[11px] font-medium">
          {diagResult}
        </div>
      )}
    </div>
  );
};

const AeroColorMixerView: React.FC<{ ctx: AeroMetroContext }> = ({ ctx }) => (
  <div className="space-y-3">
    <div className="p-3 bg-white border border-slate-200 space-y-2.5">
      <div className="font-bold text-xs">
        {ctx.isFa
          ? 'تغییر رنگ و شفافیت شیشه پنجره‌ها (Aero Glass Mixer)'
          : 'Change the color of your window borders, Start menu, and taskbar'}
      </div>
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {AERO_16_SWATCHES.map((sw) => {
          const active = ctx.aeroGlassTint.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.hex}
              type="button"
              title={sw.name}
              onClick={() => {
                ctx.setAeroGlassTint(sw.hex);
                playSnapPop(ctx.muted);
              }}
              className={`h-10 border cursor-pointer transition-transform ${
                active ? 'ring-2 ring-slate-900 scale-105 border-white' : 'border-black/25 hover:scale-105'
              } ${ctx.era === '8' ? '' : 'rounded-md'}`}
              style={{
                background: `linear-gradient(160deg, rgba(255,255,255,0.45) 0%, ${sw.hex} 55%, ${sw.hex} 100%)`,
              }}
            />
          );
        })}
      </div>

      <label className="flex items-center gap-2 text-[11px] cursor-pointer pt-1">
        <input type="checkbox" checked={ctx.aeroGlass} onChange={(e) => ctx.setAeroGlass(e.target.checked)} />
        <span>{ctx.isFa ? 'فعال‌سازی شفافیت شیشه‌ای (Enable transparency)' : 'Enable transparency'}</span>
      </label>

      <div className="space-y-1">
        <div className="flex justify-between text-[11px]">
          <span>{ctx.isFa ? 'شدت رنگ (Color intensity):' : 'Color intensity:'}</span>
          <span className="font-mono font-bold">{Math.round(ctx.aeroGlassAlpha * 100)}%</span>
        </div>
        <input
          type="range"
          min={35}
          max={92}
          value={Math.round(ctx.aeroGlassAlpha * 100)}
          onChange={(e) => ctx.setAeroGlassAlpha(Number(e.target.value) / 100)}
          className="w-full accent-sky-600"
        />
      </div>

      <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-200 text-[11px]">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={ctx.nightLight} onChange={(e) => ctx.setNightLight(e.target.checked)} />
          <span>{ctx.isFa ? 'نور شب گرم (Night Light)' : 'Night Light'}</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={ctx.crtEnabled} onChange={(e) => ctx.setCrtEnabled(e.target.checked)} />
          <span>{ctx.isFa ? 'خطوط مانیتور CRT' : 'CRT Scanlines'}</span>
        </label>
      </div>
    </div>
  </div>
);

const SystemWeiDeviceMgrView: React.FC<{ ctx: AeroMetroContext; startDevMgr?: boolean }> = ({
  ctx,
  startDevMgr,
}) => {
  const userProfile = useUserProfile();
  const profile = useMemo(
    () => resolveEraHardwareProfile(ctx.era, '98', ctx.win8Edition),
    [ctx.era, ctx.win8Edition],
  );
  const [sub, setSub] = useState<'system' | 'devmgr'>(startDevMgr ? 'devmgr' : 'system');
  const [weiRunning, setWeiRunning] = useState(false);
  const [weiPct, setWeiPct] = useState(0);
  const [weiDone, setWeiDone] = useState(false);
  const [expanded, setExpanded] = useState<Partial<Record<DeviceCategoryId, boolean>>>({
    computer: true,
    display: true,
    sound: true,
  });
  const [selectedDev, setSelectedDev] = useState<DeviceNodeItem | null>(
    profile.categories[1]?.devices[0] ?? null,
  );
  const [updatedDrivers, setUpdatedDrivers] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
  }, []);

  const baseScore = computeWeiBaseScore(profile.wei);

  const runWei = () => {
    if (weiRunning) return;
    setWeiRunning(true);
    setWeiDone(false);
    setWeiPct(14);
    [32, 54, 76, 92, 100].forEach((p, idx) => {
      const t = window.setTimeout(() => {
        setWeiPct(p);
        if (p === 100) {
          setWeiRunning(false);
          setWeiDone(true);
          playSnapPop(ctx.muted);
          emitOsNotification({
            title: `WEI: ${baseScore.toFixed(1)} / ${profile.wei.scaleMax.toFixed(1)}`,
            body: `${profile.osTitleEn} performance index refreshed.`,
            appName: 'Performance Information',
            iconKind: 'system',
          });
        }
      }, (idx + 1) * 520);
      timersRef.current.push(t);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 border-b border-slate-300 pb-1">
        <button
          type="button"
          onClick={() => setSub('system')}
          className={`px-3 py-1 text-[11px] font-semibold cursor-pointer ${
            sub === 'system' ? 'bg-[#0284C7] text-white' : 'bg-white border border-slate-300'
          }`}
        >
          {ctx.isFa ? 'مشخصات سیستم و WEI' : 'System & WEI'}
        </button>
        <button
          type="button"
          onClick={() => setSub('devmgr')}
          className={`px-3 py-1 text-[11px] font-semibold cursor-pointer ${
            sub === 'devmgr' ? 'bg-[#0284C7] text-white' : 'bg-white border border-slate-300'
          }`}
        >
          {ctx.isFa ? 'مدیریت دستگاه‌ها (Device Manager)' : 'Device Manager'}
        </button>
      </div>

      {sub === 'system' ? (
        <div className="space-y-3">
          <div className="p-3.5 bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-[#003399]">
                {ctx.isFa ? profile.osTitleFa : profile.osTitleEn}
              </div>
              <div className="text-[11px] text-slate-600 font-mono mt-0.5">
                {profile.cpu} · {profile.ram}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-0.5">
                {userProfile.computerName} · {userProfile.displayName} · Build {profile.build}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div
                className="w-14 h-14 flex flex-col items-center justify-center text-white font-black shadow"
                style={{
                  borderRadius: ctx.era === '8' ? 0 : 8,
                  background: ctx.era === 'vista' ? '#0F766E' : '#0284C7',
                }}
              >
                <span className="text-xl leading-none">{weiRunning ? '...' : baseScore.toFixed(1)}</span>
                <span className="text-[8.5px] opacity-85">/ {profile.wei.scaleMax.toFixed(1)}</span>
              </div>
              <button
                type="button"
                disabled={weiRunning}
                onClick={runWei}
                className="px-3 py-1.5 bg-[#0284C7] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
              >
                {weiRunning ? `${weiPct}%` : ctx.isFa ? 'اجرای WEI' : 'Run WEI'}
              </button>
            </div>
          </div>

          {(weiRunning || weiDone) && (
            <div className="h-2 bg-slate-200 overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${weiPct}%` }} />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-center font-mono text-[10.5px]">
            {(
              [
                ['CPU', profile.wei.cpu],
                ['RAM', profile.wei.ram],
                ['Graphics', profile.wei.graphics],
                ['3D Gaming', profile.wei.gaming],
                ['Disk', profile.wei.disk],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="p-2 bg-white border border-slate-200">
                <div className="text-[9.5px] text-slate-500">{k}</div>
                <div className="font-bold text-slate-900">{v.toFixed(1)}</div>
              </div>
            ))}
          </div>

          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10.5px] flex items-center justify-between">
            <span>Windows is activated · Genuine Museum License</span>
            <span className="font-mono font-bold">ID: 00371-OEM-{ctx.era.toUpperCase()}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-bold">{userProfile.computerName}</span>
            <button
              type="button"
              onClick={() => {
                playHardwarePlugChime(ctx.muted);
                emitOsNotification({
                  title: ctx.isFa ? 'اسکن سخت‌افزار انجام شد' : 'Scan for Hardware Changes',
                  body: `All 7 device classes verified on ${profile.osTitleEn}.`,
                  appName: 'Device Manager',
                  iconKind: 'system',
                });
              }}
              className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-sky-50 text-[10.5px] font-semibold cursor-pointer"
            >
              {ctx.isFa ? 'اسکن تغییرات سخت‌افزار' : 'Scan for Hardware Changes'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <div className="md:col-span-7 bg-white border border-slate-300 p-2 max-h-[240px] overflow-y-auto space-y-1 text-[11px]">
              {profile.categories.map((cat) => {
                const open = Boolean(expanded[cat.id]);
                return (
                  <div key={cat.id}>
                    <button
                      type="button"
                      onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
                      className="w-full text-start font-bold px-1 py-0.5 hover:bg-slate-100 cursor-pointer"
                    >
                      {open ? '▾ ' : '▸ '}
                      {ctx.isFa ? cat.labelFa : cat.labelEn}
                    </button>
                    {open &&
                      cat.devices.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedDev(d)}
                          className={`w-full text-start ps-5 pe-1 py-0.5 truncate cursor-pointer ${
                            selectedDev?.id === d.id ? 'bg-[#0284C7] text-white' : 'hover:bg-sky-50'
                          }`}
                        >
                          {d.name}
                        </button>
                      ))}
                  </div>
                );
              })}
            </div>
            <div className="md:col-span-5 bg-white border border-slate-300 p-2.5 flex flex-col justify-between gap-2 text-[10.5px]">
              {selectedDev && (
                <>
                  <div className="space-y-1">
                    <div className="font-bold border-b border-slate-200 pb-1">{selectedDev.name}</div>
                    <div>Vendor: {selectedDev.vendor}</div>
                    <div className="font-mono">
                      Driver: {updatedDrivers[selectedDev.id] ?? selectedDev.driverVersion}
                    </div>
                    <div className="font-mono">Resource: {selectedDev.resource}</div>
                    <div className="text-emerald-700 font-semibold">
                      {ctx.isFa ? selectedDev.statusFa : selectedDev.statusEn}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={updatingId !== null}
                    onClick={() => {
                      setUpdatingId(selectedDev.id);
                      window.setTimeout(() => {
                        const next = bumpDriverPatch(
                          updatedDrivers[selectedDev.id] ?? selectedDev.driverVersion,
                        );
                        setUpdatedDrivers((prev) => ({ ...prev, [selectedDev.id]: next }));
                        setUpdatingId(null);
                        playHardwarePlugChime(ctx.muted);
                      }, 1000);
                    }}
                    className="w-full py-1.5 bg-emerald-600 text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {updatingId === selectedDev.id
                      ? ctx.isFa
                        ? 'در حال نصب...'
                        : 'Updating...'
                      : ctx.isFa
                        ? 'به‌روزرسانی درایور...'
                        : 'Update Driver...'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ProgRow {
  id: string;
  name: string;
  publisher: string;
  sizeMb: number;
  version: string;
}

const MODERN_PROGS: ProgRow[] = [
  { id: 'vcredist', name: 'Microsoft Visual C++ 2010 Redistributable', publisher: 'Microsoft Corp.', sizeMb: 13.8, version: '10.0.40219' },
  { id: 'vlc2', name: 'VLC Media Player 2.1', publisher: 'VideoLAN', sizeMb: 42.1, version: '2.1.5' },
  { id: 'winrar4', name: 'WinRAR 4.20 (40-day trial)', publisher: 'win.rar GmbH', sizeMb: 3.6, version: '4.20.0' },
  { id: 'flash11', name: 'Adobe Flash Player 11 Plugin', publisher: 'Adobe Systems', sizeMb: 18.4, version: '11.9.900' },
  { id: 'skype6', name: 'Skype 6.3', publisher: 'Microsoft / Skype', sizeMb: 54.2, version: '6.3.0.105' },
];

const ProgramsFeaturesView: React.FC<{ ctx: AeroMetroContext }> = ({ ctx }) => {
  const key = `win_sim_prog_${ctx.era}_v1`;
  const [rows, setRows] = useState<ProgRow[]>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return MODERN_PROGS;
      const removed = JSON.parse(raw) as string[];
      return Array.isArray(removed) ? MODERN_PROGS.filter((r) => !removed.includes(r.id)) : MODERN_PROGS;
    } catch {
      return MODERN_PROGS;
    }
  });
  const [sortBy, setSortBy] = useState<'name' | 'sizeMb'>('name');

  const sorted = useMemo(
    () =>
      [...rows].sort((a, b) =>
        sortBy === 'name' ? a.name.localeCompare(b.name) : b.sizeMb - a.sizeMb,
      ),
    [rows, sortBy],
  );

  const uninstall = (id: string, name: string) => {
    const next = rows.filter((r) => r.id !== id);
    setRows(next);
    const removed = MODERN_PROGS.filter((d) => !next.some((x) => x.id === d.id)).map((d) => d.id);
    try {
      localStorage.setItem(key, JSON.stringify(removed));
    } catch {
      /* ignore */
    }
    playHardwarePlugChime(ctx.muted);
    emitOsNotification({
      title: ctx.isFa ? 'برنامه حذف شد' : 'Uninstall Complete',
      body: `${name} removed cleanly.`,
      appName: 'Programs and Features',
      iconKind: 'system',
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setSortBy('name')} className="px-2 py-0.5 bg-white border border-slate-300 cursor-pointer">
            Sort: Name
          </button>
          <button type="button" onClick={() => setSortBy('sizeMb')} className="px-2 py-0.5 bg-white border border-slate-300 cursor-pointer">
            Sort: Size
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setRows(MODERN_PROGS);
            try {
              localStorage.removeItem(key);
            } catch {
              /* ignore */
            }
          }}
          className="px-2.5 py-0.5 bg-white border border-slate-300 hover:bg-sky-50 cursor-pointer"
        >
          {ctx.isFa ? 'بازگردانی همه' : 'Restore Defaults'}
        </button>
      </div>
      <div className="bg-white border border-slate-300 overflow-x-auto">
        <table className="w-full text-[11px] text-start">
          <thead className="bg-slate-100 border-b border-slate-300">
            <tr>
              <th className="p-2 text-start">Name</th>
              <th className="p-2 text-start">Publisher</th>
              <th className="p-2 text-start">Size</th>
              <th className="p-2 text-start">Version</th>
              <th className="p-2 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {sorted.map((r) => (
              <tr key={r.id} className="hover:bg-sky-50">
                <td className="p-2 font-semibold">{r.name}</td>
                <td className="p-2 text-slate-600">{r.publisher}</td>
                <td className="p-2 font-mono">{r.sizeMb.toFixed(1)} MB</td>
                <td className="p-2 font-mono">{r.version}</td>
                <td className="p-2 text-end">
                  <button
                    type="button"
                    onClick={() => uninstall(r.id, r.name)}
                    className="px-2 py-0.5 bg-white border border-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    Uninstall
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const PowerOptionsView: React.FC<{ ctx: AeroMetroContext }> = ({ ctx }) => {
  const [plan, setPlan] = useState<'balanced' | 'saver' | 'high'>('balanced');
  return (
    <div className="space-y-2.5">
      {(
        [
          { id: 'balanced', title: 'Balanced (recommended)', desc: 'Automatically balances performance with energy consumption.' },
          { id: 'saver', title: 'Power saver', desc: 'Saves energy by reducing performance where possible.' },
          { id: 'high', title: 'High performance', desc: 'Favors performance, but may use more energy.' },
        ] as const
      ).map((item) => (
        <label
          key={item.id}
          className={`flex items-start gap-2.5 p-3 bg-white border cursor-pointer ${
            plan === item.id ? 'border-[#0284C7] bg-sky-50/60' : 'border-slate-200'
          }`}
        >
          <input type="radio" name={`power-${ctx.era}`} checked={plan === item.id} onChange={() => setPlan(item.id)} className="mt-0.5" />
          <div>
            <div className="font-bold text-xs">{item.title}</div>
            <div className="text-[10.5px] text-slate-600">{item.desc}</div>
          </div>
        </label>
      ))}
    </div>
  );
};

const UserAccountsAeroView: React.FC<{ ctx: AeroMetroContext }> = ({ ctx }) => {
  const profile = useUserProfile();
  const [name, setName] = useState(profile.displayName);
  const [uacLevel, setUacLevel] = useState(2);
  const avatars = ERA_AVATARS[ctx.era];

  return (
    <div className="space-y-3">
      <div className="p-3 bg-white border border-slate-200 flex flex-wrap items-center gap-3">
        <EraAvatarSvg era={ctx.era} avatarId={profile.eraAvatars[ctx.era]} displayName={name} size={48} />
        <div className="flex-1 min-w-[160px] space-y-1.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-2 py-1 border border-slate-300 text-xs font-bold select-text"
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                saveUserProfile({ displayName: name });
                playHardwarePlugChime(ctx.muted);
              }}
              className="px-2.5 py-1 bg-[#0284C7] text-white text-[10.5px] font-bold cursor-pointer"
            >
              {ctx.isFa ? 'ذخیره نام' : 'Save Name'}
            </button>
            <button
              type="button"
              onClick={() => useSystem.getState().setUACRequest({ appId: 'regedit' })}
              className="px-2.5 py-1 bg-amber-500 text-white text-[10.5px] font-bold cursor-pointer"
            >
              {ctx.isFa ? 'آزمایش پنجره UAC' : 'Test UAC Prompt'}
            </button>
          </div>
        </div>
      </div>

      <div className="p-3 bg-white border border-slate-200 space-y-2">
        <div className="font-bold text-[11px]">
          {ctx.isFa ? 'انتخاب تصویر کاربری:' : 'Change your picture:'}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {avatars.map((av) => (
            <button
              key={av.id}
              type="button"
              onClick={() => saveUserProfile({ eraAvatars: { ...profile.eraAvatars, [ctx.era]: av.id } })}
              className={`p-1.5 border flex flex-col items-center gap-1 cursor-pointer ${
                profile.eraAvatars[ctx.era] === av.id ? 'border-2 border-sky-600 bg-sky-50' : 'border-slate-200'
              }`}
            >
              <EraAvatarSvg era={ctx.era} avatarId={av.id} displayName={name} size={32} />
              <span className="text-[9px] truncate w-full text-center">{av.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 bg-white border border-slate-200 space-y-1.5">
        <div className="font-bold text-[11px]">User Account Control (UAC) Level: {uacLevel + 1}/4</div>
        <input type="range" min={0} max={3} value={uacLevel} onChange={(e) => setUacLevel(Number(e.target.value))} className="w-full accent-amber-600" />
      </div>
    </div>
  );
};

const ActionCenterView: React.FC<{ ctx: AeroMetroContext; onOpenDefender: () => void }> = ({
  ctx,
  onOpenDefender,
}) => {
  const [secOpen, setSecOpen] = useState(true);
  const [maintOpen, setMaintOpen] = useState(true);
  const [troubleshootState, setTroubleshootState] = useState<'idle' | 'running' | 'done'>('idle');
  const [defState, setDefState] = useState(() => loadDefenderState());

  useEffect(() => {
    const onDef = () => setDefState(loadDefenderState());
    window.addEventListener(DEFENDER_EVENT, onDef);
    return () => window.removeEventListener(DEFENDER_EVENT, onDef);
  }, []);

  const runTroubleshooter = () => {
    setTroubleshootState('running');
    window.setTimeout(() => {
      setTroubleshootState('done');
      playHardwarePlugChime(ctx.muted);
    }, 1500);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 p-3 bg-white border border-slate-200">
        <ActionCenterFlagSvg size={38} badge={defState.realtime ? 'none' : 'alert'} />
        <div>
          <div className="font-bold text-sm">
            {ctx.era === 'vista'
              ? ctx.isFa
                ? 'مرکز امنیت ویستا'
                : 'Windows Security Center'
              : ctx.isFa
                ? 'مرکز عملیات (Action Center)'
                : 'Action Center'}
          </div>
          <div className="text-[11px] text-slate-600">
            {defState.realtime
              ? ctx.isFa
                ? 'هیچ خطای حیاتی در حال حاضر شناسایی نشد.'
                : 'No current issues have been detected.'
              : ctx.isFa
                ? 'محافظت لحظه‌ای Defender خاموش است!'
                : 'Real-time protection in Windows Defender is turned off!'}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200">
        <button
          type="button"
          onClick={() => setSecOpen((v) => !v)}
          className="w-full px-3 py-2 bg-slate-100 font-bold flex justify-between cursor-pointer"
        >
          <span>{ctx.isFa ? 'امنیت (Security)' : 'Security'}</span>
          <span>{secOpen ? '˄' : '˅'}</span>
        </button>
        {secOpen && (
          <div className="p-3 space-y-1.5 text-[11px] border-t border-slate-200">
            <div className="flex justify-between">
              <span>Network firewall</span>
              <span className="font-bold text-emerald-700">On</span>
            </div>
            <div className="flex justify-between">
              <span>Windows Update</span>
              <span className="font-bold text-emerald-700">Install updates automatically</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Virus & Spyware protection (Windows Defender)</span>
              <button
                type="button"
                onClick={onOpenDefender}
                className="text-[#0284C7] font-bold underline cursor-pointer"
              >
                {defState.realtime ? 'Open Defender (On)' : 'Turn On Defender!'}
              </button>
            </div>
            <div className="flex justify-between">
              <span>User Account Control (UAC)</span>
              <span className="font-bold text-emerald-700">On</span>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200">
        <button
          type="button"
          onClick={() => setMaintOpen((v) => !v)}
          className="w-full px-3 py-2 bg-slate-100 font-bold flex justify-between cursor-pointer"
        >
          <span>{ctx.isFa ? 'نگهداری و عیب‌یابی (Maintenance)' : 'Maintenance & Troubleshooting'}</span>
          <span>{maintOpen ? '˄' : '˅'}</span>
        </button>
        {maintOpen && (
          <div className="p-3 space-y-2 border-t border-slate-200 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {troubleshootState === 'idle' &&
                  (ctx.isFa ? 'عیب‌یاب خودکار ویندوز آماده اجرا است.' : 'Check for solutions to system problems.')}
                {troubleshootState === 'running' &&
                  (ctx.isFa ? 'در حال شناسایی مشکلات...' : 'Detecting problems...')}
                {troubleshootState === 'done' &&
                  (ctx.isFa ? 'عیب‌یابی تکمیل شد! مشکلی یافت نشد.' : 'Troubleshooting has completed! No issues found.')}
              </span>
              <button
                type="button"
                disabled={troubleshootState === 'running'}
                onClick={runTroubleshooter}
                className="px-3 py-1 bg-[#0284C7] text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                {ctx.isFa ? 'اجرای عیب‌یاب' : 'Run Troubleshooter'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SoundMouseRegionView: React.FC<{ ctx: AeroMetroContext; mode: 'sound' | 'clock' }> = ({
  ctx,
  mode,
}) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  if (mode === 'clock') {
    return (
      <div className="p-4 bg-white border border-slate-200 space-y-3 text-[11px]">
        <div className="text-xl font-mono font-bold">
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} — {now.toLocaleDateString()}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => ctx.setLang('fa')}
            className={`px-3 py-1.5 border cursor-pointer ${ctx.isFa ? 'bg-[#0284C7] text-white font-bold' : 'bg-white border-slate-300'}`}
          >
            فارسی (RTL)
          </button>
          <button
            type="button"
            onClick={() => ctx.setLang('en')}
            className={`px-3 py-1.5 border cursor-pointer ${!ctx.isFa ? 'bg-[#0284C7] text-white font-bold' : 'bg-white border-slate-300'}`}
          >
            English (LTR)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 bg-white border border-slate-200 space-y-3 text-[11px]">
      <div className="flex justify-between items-center font-bold">
        <span>{ctx.isFa ? 'صدای اصلی سیستم' : 'Master Volume'}</span>
        <span className="font-mono">{ctx.muted ? 'MUTED' : `${ctx.soundVolume}%`}</span>
      </div>
      <input type="range" min={0} max={100} value={ctx.soundVolume} onChange={(e) => ctx.setSoundVolume(Number(e.target.value))} className="w-full accent-sky-600" />
      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={ctx.muted} onChange={(e) => ctx.setMuted(e.target.checked)} />
          <span>Mute</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={ctx.pointerTrails} onChange={(e) => ctx.setPointerTrails(e.target.checked)} />
          <span>Pointer Trails</span>
        </label>
      </div>
      <button
        type="button"
        onClick={() => {
          soundEngine.unlock();
          soundEngine.syncVolume();
          soundEngine.playStartupChime(ctx.era);
        }}
        className="px-3 py-1.5 bg-[#0284C7] text-white font-bold cursor-pointer"
      >
        {ctx.isFa ? 'پخش صدای شروع این نسل' : 'Test Era Startup Chime'}
      </button>
    </div>
  );
};

/* ============================================================================
 * 1. WINDOWS VISTA (2007) — Emerald-Teal Aurora Left Rail + Glass Breadcrumb
 * ============================================================================ */
const VISTA_CATS: Array<{ id: AeroSection; icon: AeroIconKind; title: string; titleFa: string }> = [
  { id: 'system', icon: 'deviceManager', title: 'System and Maintenance', titleFa: 'سیستم و نگهداری (WEI 5.9)' },
  { id: 'security', icon: 'systemSecurity', title: 'Security Center', titleFa: 'مرکز امنیت ویستا' },
  { id: 'defender', icon: 'systemSecurity', title: 'Windows Defender', titleFa: 'ویندوز دیفندر (دیوار آبی)' },
  { id: 'network', icon: 'networkInternet', title: 'Network and Internet', titleFa: 'شبکه و نقشه اتصال' },
  { id: 'sound', icon: 'hardwareSound', title: 'Hardware and Sound', titleFa: 'سخت‌افزار و صدا' },
  { id: 'programs', icon: 'programs', title: 'Programs and Features', titleFa: 'برنامه‌ها و امکانات' },
  { id: 'users', icon: 'userAccounts', title: 'User Accounts & UAC', titleFa: 'حساب‌ها و UAC' },
  { id: 'personalize', icon: 'appearance', title: 'Appearance & Aero Color', titleFa: 'شخصی‌سازی و رنگ Aero' },
  { id: 'clock', icon: 'clockRegion', title: 'Clock, Language & Region', titleFa: 'ساعت، زبان و منطقه' },
  { id: 'power', icon: 'powerOptions', title: 'Power Options', titleFa: 'گزینه‌های برق' },
];

export const WinVistaControlPanel: React.FC<AeroMetroContext> = (ctx) => {
  const [section, setSection] = useState<AeroSection>(() => {
    if (ctx.initialSection === 'defender') return 'defender';
    if (ctx.initialSection === 'security-center') return 'security';
    if (ctx.initialSection === 'device-manager') return 'system';
    return 'home';
  });
  const [classic, setClassic] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? VISTA_CATS.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()) || c.titleFa.includes(query))
    : VISTA_CATS;

  const activeTitle = VISTA_CATS.find((c) => c.id === section)?.title;

  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="vista-control-panel"
      className="h-full w-full flex flex-col bg-[#F5F9FC] text-slate-900 text-xs overflow-hidden"
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
    >
      {/* Translucent Vista Aero Breadcrumb & Search Bar */}
      <div
        dir="ltr"
        className="shrink-0 flex flex-wrap items-center gap-2 px-2.5 py-1.5 border-b border-teal-900/25"
        style={{ background: 'linear-gradient(180deg, #E6F4F3 0%, #CBE3E1 100%)' }}
      >
        <button
          type="button"
          onClick={() => setSection('home')}
          className="w-6 h-6 rounded-full bg-gradient-to-b from-teal-300 to-teal-700 text-white border border-teal-900/40 flex items-center justify-center cursor-pointer text-[11px]"
          title="Back"
        >
          ◄
        </button>
        <div className="flex-1 min-w-[140px] flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/90 border border-teal-700/35 text-[11px]">
          <button type="button" onClick={() => setSection('home')} className="hover:underline font-semibold cursor-pointer">
            Control Panel
          </button>
          {activeTitle && (
            <>
              <span>▸</span>
              <span className="truncate font-bold text-teal-900">{activeTitle}</span>
            </>
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Control Panel"
          className="w-40 px-2 py-1 rounded bg-white border border-teal-700/35 text-[11px] outline-none select-text"
        />
      </div>

      <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
        {/* Unmistakable Vista Emerald-Teal Aurora Left Sidebar */}
        <aside
          className="sm:w-48 shrink-0 p-3 text-white space-y-3 overflow-y-auto"
          style={{ background: 'linear-gradient(180deg, #0F5C52 0%, #1B7E74 58%, #0C413B 100%)' }}
        >
          <div className="space-y-1.5 text-[11px]">
            <button type="button" onClick={() => { setSection('home'); setClassic(false); }} className="block text-start hover:underline cursor-pointer font-bold">
              Control Panel Home
            </button>
            <button type="button" onClick={() => { setSection('home'); setClassic(true); }} className="block text-start hover:underline cursor-pointer">
              Classic View
            </button>
          </div>
          <div className="pt-2 border-t border-white/20 space-y-1.5 text-[11px]">
            <div className="text-[10px] uppercase tracking-wider text-teal-200/80">Recent Tasks</div>
            <button type="button" onClick={() => setSection('defender')} className="block text-start hover:underline cursor-pointer">
              Windows Defender
            </button>
            <button type="button" onClick={() => setSection('system')} className="block text-start hover:underline cursor-pointer">
              System (WEI 5.9)
            </button>
            <button type="button" onClick={() => setSection('personalize')} className="block text-start hover:underline cursor-pointer">
              Aero Glass Color
            </button>
          </div>
        </aside>

        <main className="flex-1 min-h-0 overflow-y-auto p-4">
          {section === 'home' && (
            <div className={classic ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3' : 'grid grid-cols-1 md:grid-cols-2 gap-3'}>
              {filtered.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    playSnapPop(ctx.muted);
                    setSection(cat.id);
                  }}
                  className={`p-2.5 rounded-lg hover:bg-teal-50 border border-transparent hover:border-teal-200 cursor-pointer flex items-center gap-3 ${
                    classic ? 'flex-col text-center' : 'text-start'
                  }`}
                >
                  {cat.id === 'defender' ? (
                    <DefenderBrickShieldSvg size={36} />
                  ) : cat.id === 'security' ? (
                    <VistaSecurityShieldSvg size={36} />
                  ) : (
                    <AeroIcon kind={cat.icon} size={36} />
                  )}
                  <span className="font-bold text-[#005B4F] text-xs">
                    {ctx.isFa ? cat.titleFa : cat.title}
                  </span>
                </button>
              ))}
            </div>
          )}
          {section === 'defender' && <DefenderScannerEngine variant="vista" isFa={ctx.isFa} muted={ctx.muted} onBack={() => setSection('home')} />}
          {section === 'security' && <ActionCenterView ctx={ctx} onOpenDefender={() => setSection('defender')} />}
          {section === 'personalize' && <AeroColorMixerView ctx={ctx} />}
          {section === 'network' && <NetworkMapView ctx={ctx} />}
          {section === 'system' && <SystemWeiDeviceMgrView ctx={ctx} startDevMgr={ctx.initialSection === 'device-manager'} />}
          {section === 'programs' && <ProgramsFeaturesView ctx={ctx} />}
          {section === 'power' && <PowerOptionsView ctx={ctx} />}
          {section === 'users' && <UserAccountsAeroView ctx={ctx} />}
          {(section === 'sound' || section === 'clock') && <SoundMouseRegionView ctx={ctx} mode={section} />}
        </main>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. WINDOWS 7 (2009) — Clean White Crystal Aero Canvas + View By Dropdown
 * ============================================================================ */
const WIN7_CATS: Array<{ id: AeroSection; icon: AeroIconKind; title: string; titleFa: string; desc: string }> = [
  { id: 'action-center', icon: 'systemSecurity', title: 'Action Center', titleFa: 'مرکز عملیات (پرچم سفید)', desc: 'Review security & maintenance messages' },
  { id: 'defender', icon: 'systemSecurity', title: 'Windows Defender', titleFa: 'ویندوز دیفندر', desc: 'Scan for spyware and malware' },
  { id: 'system', icon: 'deviceManager', title: 'System & WEI 7.9', titleFa: 'سیستم و بنچمارک WEI 7.9', desc: 'WEI score, activation & Device Manager' },
  { id: 'network', icon: 'networkInternet', title: 'Network and Sharing Center', titleFa: 'شبکه و نقشه اتصال', desc: 'Interactive PC → Router → Internet map' },
  { id: 'programs', icon: 'programs', title: 'Programs and Features', titleFa: 'برنامه‌ها و امکانات', desc: 'Uninstall or change installed programs' },
  { id: 'personalize', icon: 'appearance', title: 'Window Color and Appearance', titleFa: 'رنگ شیشه‌ای Aero (۱۶ رنگ)', desc: '16-swatch live Aero Glass Color Mixer' },
  { id: 'users', icon: 'userAccounts', title: 'User Accounts', titleFa: 'حساب‌های کاربری و UAC', desc: 'Manage user name, avatar & UAC' },
  { id: 'power', icon: 'powerOptions', title: 'Power Options', titleFa: 'گزینه‌های برق', desc: 'Balanced, Power saver, High performance' },
  { id: 'sound', icon: 'sound', title: 'Sound & Mouse', titleFa: 'صدا و ماوس', desc: 'Audio test & Pointer Trails' },
  { id: 'clock', icon: 'clockRegion', title: 'Clock, Language, and Region', titleFa: 'ساعت، زبان و منطقه', desc: 'Date, time & live FA/EN switcher' },
];

export const Win7ControlPanel: React.FC<AeroMetroContext> = (ctx) => {
  const [section, setSection] = useState<AeroSection>(() => {
    if (ctx.initialSection === 'defender') return 'defender';
    if (ctx.initialSection === 'security-center') return 'action-center';
    if (ctx.initialSection === 'device-manager') return 'system';
    return 'home';
  });
  const [viewMode, setViewMode] = useState<'category' | 'large' | 'small'>('category');
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? WIN7_CATS.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()) || c.titleFa.includes(query))
    : WIN7_CATS;

  const activeTitle = WIN7_CATS.find((c) => c.id === section)?.title;

  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="win7-control-panel"
      className="h-full w-full flex flex-col bg-white text-slate-900 text-xs overflow-hidden"
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
    >
      {/* Sky-Glass Windows 7 Breadcrumb & Live Search Bar */}
      <div
        dir="ltr"
        className="shrink-0 flex flex-wrap items-center gap-2 px-2.5 py-1.5 border-b border-sky-200"
        style={{ background: 'linear-gradient(180deg, #F0F7FD 0%, #D9E9F9 100%)' }}
      >
        <button
          type="button"
          onClick={() => setSection('home')}
          className="w-6 h-6 rounded-full bg-gradient-to-b from-sky-300 to-sky-600 text-white border border-sky-800/40 flex items-center justify-center cursor-pointer text-[11px]"
          title="Back"
        >
          ◄
        </button>
        <div className="flex-1 min-w-[140px] flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-sky-300 text-[11px]">
          <button type="button" onClick={() => setSection('home')} className="hover:underline font-semibold cursor-pointer">
            Control Panel
          </button>
          {activeTitle && (
            <>
              <span>▸</span>
              <span className="truncate font-bold text-sky-900">{activeTitle}</span>
            </>
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Control Panel"
          className="w-40 px-2 py-1 rounded bg-white border border-sky-300 text-[11px] outline-none select-text"
        />
      </div>

      {/* Crystal White Canvas (Visually Distinct from Vista Teal Sidebar!) */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 bg-white">
        {section === 'home' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <h2 className="text-base font-normal text-[#006E12]">
                {ctx.isFa ? 'تنظیمات رایانه خود را تغییر دهید' : 'Adjust your computer’s settings'}
              </h2>
              <label className="inline-flex items-center gap-1.5 text-[11px]">
                <span>View by:</span>
                <select
                  value={viewMode}
                  onChange={(e) => setViewMode(e.target.value as 'category' | 'large' | 'small')}
                  className="bg-white border border-slate-300 px-1.5 py-0.5 rounded-sm text-[11px]"
                >
                  <option value="category">Category</option>
                  <option value="large">Large icons</option>
                  <option value="small">Small icons</option>
                </select>
              </label>
            </div>

            <div
              className={
                viewMode === 'category'
                  ? 'grid grid-cols-1 md:grid-cols-2 gap-3'
                  : viewMode === 'large'
                    ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3'
                    : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5'
              }
            >
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSnapPop(ctx.muted);
                    setSection(item.id);
                  }}
                  className={`p-2 rounded hover:bg-[#EAF3FC] border border-transparent hover:border-[#BBD5F2] cursor-pointer flex items-center gap-2.5 text-start ${
                    viewMode === 'large' ? 'flex-col text-center' : ''
                  }`}
                >
                  {item.id === 'action-center' ? (
                    <ActionCenterFlagSvg size={viewMode === 'small' ? 20 : 36} />
                  ) : item.id === 'defender' ? (
                    <DefenderBrickShieldSvg size={viewMode === 'small' ? 20 : 36} />
                  ) : (
                    <AeroIcon kind={item.icon} size={viewMode === 'small' ? 20 : 36} />
                  )}
                  <div className="min-w-0">
                    <div className={`font-semibold ${viewMode === 'category' ? 'text-[#006E12] text-xs' : 'text-[#003399] text-[11px]'}`}>
                      {ctx.isFa ? item.titleFa : item.title}
                    </div>
                    {viewMode === 'category' && (
                      <div className="text-[10.5px] text-slate-600 truncate">{item.desc}</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {section !== 'defender' && (
              <button
                type="button"
                onClick={() => setSection('home')}
                className="text-[11px] font-semibold text-[#0284C7] hover:underline cursor-pointer"
              >
                {ctx.isFa ? '← بازگشت به کنترل پنل' : '← Back to Control Panel Home'}
              </button>
            )}
            {section === 'defender' && <DefenderScannerEngine variant="win7" isFa={ctx.isFa} muted={ctx.muted} onBack={() => setSection('home')} />}
            {section === 'action-center' && <ActionCenterView ctx={ctx} onOpenDefender={() => setSection('defender')} />}
            {section === 'personalize' && <AeroColorMixerView ctx={ctx} />}
            {section === 'network' && <NetworkMapView ctx={ctx} />}
            {section === 'system' && <SystemWeiDeviceMgrView ctx={ctx} startDevMgr={ctx.initialSection === 'device-manager'} />}
            {section === 'programs' && <ProgramsFeaturesView ctx={ctx} />}
            {section === 'power' && <PowerOptionsView ctx={ctx} />}
            {section === 'users' && <UserAccountsAeroView ctx={ctx} />}
            {(section === 'sound' || section === 'clock') && <SoundMouseRegionView ctx={ctx} mode={section} />}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. WINDOWS 8 / 8.1 (2012–13) — TRUE DUAL ARCHITECTURE
 *    Mode A: Full-Bleed Metro PC Settings (adapts live 8.0 vs 8.1!)
 *    Mode B: Classic Desktop Control Panel (w/ Fortress Defender Shield!)
 * ============================================================================ */
type MetroNavItem = { id: string; glyph: MetroGlyphKind; label: string; labelFa: string };

const WIN80_NAV: MetroNavItem[] = [
  { id: 'personalize', glyph: 'personalize', label: 'Personalize', labelFa: 'شخصی‌سازی' },
  { id: 'users', glyph: 'users', label: 'Users', labelFa: 'کاربران' },
  { id: 'notifications', glyph: 'notifications', label: 'Notifications', labelFa: 'اعلان‌ها' },
  { id: 'search', glyph: 'search', label: 'Search', labelFa: 'جستجو' },
  { id: 'general', glyph: 'general', label: 'General', labelFa: 'عمومی' },
  { id: 'devices', glyph: 'devices', label: 'Devices', labelFa: 'دستگاه‌ها' },
  { id: 'wireless', glyph: 'wireless', label: 'Wireless', labelFa: 'شبکه بی‌سیم' },
  { id: 'ease', glyph: 'easeOfAccess', label: 'Ease of Access', labelFa: 'دسترسی‌پذیری' },
  { id: 'update', glyph: 'updateRecovery', label: 'Windows Update', labelFa: 'به‌روزرسانی' },
];

const WIN81_NAV: MetroNavItem[] = [
  { id: 'personalize', glyph: 'personalize', label: 'PC and devices', labelFa: 'رایانه و دستگاه‌ها' },
  { id: 'users', glyph: 'users', label: 'Accounts', labelFa: 'حساب‌های کاربری' },
  { id: 'onedrive', glyph: 'onedrive', label: 'OneDrive', labelFa: 'وان‌درایو' },
  { id: 'search', glyph: 'search', label: 'Search and apps', labelFa: 'جستجو و اپ‌ها' },
  { id: 'notifications', glyph: 'privacy', label: 'Privacy', labelFa: 'حریم خصوصی' },
  { id: 'wireless', glyph: 'wireless', label: 'Network', labelFa: 'شبکه' },
  { id: 'time', glyph: 'timeLanguage', label: 'Time and language', labelFa: 'زمان و زبان' },
  { id: 'update', glyph: 'updateRecovery', label: 'Update and recovery', labelFa: 'به‌روزرسانی و بازیابی' },
];

export const Win8ControlPanel: React.FC<AeroMetroContext> = (ctx) => {
  const [archMode, setArchMode] = useState<'metro' | 'classic'>(() =>
    ctx.initialSection === 'defender' || ctx.initialSection === 'device-manager' || ctx.initialSection === 'security-center'
      ? 'classic'
      : 'metro',
  );
  const [metroTab, setMetroTab] = useState('personalize');
  const [metroAccent, setMetroAccent] = useState(ctx.accentColor || '#4617B4');
  const [startPattern, setStartPattern] = useState('ribs');
  const [classicSection, setClassicSection] = useState<AeroSection>(() => {
    if (ctx.initialSection === 'defender') return 'defender';
    if (ctx.initialSection === 'device-manager') return 'system';
    if (ctx.initialSection === 'security-center') return 'action-center';
    return 'home';
  });
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateNote, setUpdateNote] = useState<string | null>(null);
  const profile = useUserProfile();

  const navItems = ctx.win8Edition === '8' ? WIN80_NAV : WIN81_NAV;

  const toggleSwitch = (label: string, checked: boolean, onToggle: () => void) => (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-200 max-w-md">
      <span className="text-xs font-medium">{label}</span>
      <button
        type="button"
        onClick={onToggle}
        className="relative w-12 h-5 border border-black/35 cursor-pointer transition-colors"
        style={{ background: checked ? metroAccent : '#CBD5E1' }}
      >
        <span
          className="absolute top-0 bottom-0 w-3.5 bg-black transition-all"
          style={{ left: checked ? 'calc(100% - 14px)' : '0px' }}
        />
      </button>
    </div>
  );

  // Mode A: Full-Bleed Metro PC Settings (Win 8.0 vs Win 8.1)
  if (archMode === 'metro') {
    return (
      <div
        dir={ctx.isFa ? 'rtl' : 'ltr'}
        data-testid="win8-metro-settings"
        className="h-full w-full flex flex-col sm:flex-row bg-white text-slate-900 overflow-hidden"
        style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI Light", "Segoe UI", sans-serif' }}
      >
        {/* Flat Razor-Sharp Metro Accent Left Rail */}
        <aside
          className="sm:w-52 shrink-0 text-white flex flex-col overflow-y-auto"
          style={{ background: metroAccent }}
        >
          <div className="px-4 pt-4 pb-2 flex items-center justify-between">
            <h2 className="text-lg font-light tracking-tight">
              {ctx.win8Edition === '8' ? 'PC settings' : 'PC settings 8.1'}
            </h2>
          </div>
          <div className="px-4 pb-2 flex gap-1" dir="ltr">
            {(['8', '8.1'] as const).map((ed) => (
              <button
                key={ed}
                type="button"
                onClick={() => ctx.onChangeWin8Edition(ed)}
                className={`px-2 py-0.5 text-[10px] font-bold border border-white/40 cursor-pointer ${
                  ctx.win8Edition === ed ? 'bg-white text-slate-900' : 'text-white/90 hover:bg-white/15'
                }`}
              >
                {ed}
              </button>
            ))}
          </div>
          <nav className="flex-1 py-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMetroTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-4 py-2 text-xs text-start cursor-pointer transition-colors ${
                  metroTab === item.id ? 'bg-black/25 font-semibold' : 'hover:bg-white/10'
                }`}
              >
                <MetroGlyph kind={item.glyph} size={15} />
                <span className="truncate">{ctx.isFa ? item.labelFa : item.label}</span>
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setArchMode('classic')}
            className="m-3 px-3 py-2 bg-white/15 hover:bg-white/25 border border-white/40 text-[11px] font-semibold flex items-center justify-between cursor-pointer"
          >
            <span>{ctx.isFa ? 'کنترل پنل کلاسیک' : 'Classic Control Panel'}</span>
            <span>→</span>
          </button>
        </aside>

        {/* Full-Bleed Metro Right Pane */}
        <main className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          {metroTab === 'personalize' && (
            <div className="space-y-4">
              <h3 className="text-2xl font-light">
                {ctx.isFa ? 'شخصی‌سازی و صفحه شروع' : 'Personalize'}
              </h3>
              {/* Start Screen Accent Color Palette */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-600">
                  {ctx.isFa ? 'رنگ تاکیدی (Accent Color):' : 'Accent color'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {METRO_ACCENTS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        setMetroAccent(hex);
                        ctx.setAccentColor(hex);
                        playSnapPop(ctx.muted);
                      }}
                      className={`w-9 h-9 cursor-pointer ${metroAccent === hex ? 'ring-2 ring-black' : ''}`}
                      style={{ background: hex }}
                    />
                  ))}
                </div>
              </div>
              {/* 6 Start Screen Background Tattoos */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-600">
                  {ctx.isFa ? 'الگوی صفحه شروع (Start Screen Pattern):' : 'Start screen background motif'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-md">
                  {WIN8_START_PATTERNS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setStartPattern(p.id)}
                      className={`h-14 relative overflow-hidden border text-[10px] font-semibold text-white flex items-end p-1.5 cursor-pointer ${
                        startPattern === p.id ? 'border-2 border-black' : 'border-transparent'
                      }`}
                      style={{ background: metroAccent }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 opacity-25"
                        style={{
                          backgroundImage:
                            p.id === 'ribs'
                              ? 'repeating-linear-gradient(-45deg, #fff 0 3px, transparent 3px 10px)'
                              : p.id === 'tartan'
                                ? 'linear-gradient(90deg, rgba(255,255,255,.4) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.4) 1px, transparent 1px)'
                                : 'radial-gradient(circle, #fff 1.5px, transparent 1.5px)',
                          backgroundSize: p.id === 'tartan' ? '10px 10px' : '12px 12px',
                        }}
                      />
                      <span className="relative z-10">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {metroTab === 'users' && (
            <div className="space-y-4">
              <h3 className="text-2xl font-light">{ctx.isFa ? 'حساب کاربری' : 'Your account'}</h3>
              <div className="flex items-center gap-3">
                <EraAvatarSvg era="8" avatarId={profile.eraAvatars['8']} displayName={profile.displayName} size={56} />
                <div>
                  <div className="text-base font-semibold">{profile.displayName}</div>
                  <div className="text-xs text-slate-500 font-mono">{profile.computerName} · Picture password ready</div>
                </div>
              </div>
              <div className="p-3 bg-[#F3F3F3] max-w-md text-xs text-slate-700">
                Picture password gesture preview: 3-step tap/circle/line sequence enabled on Lock Screen.
              </div>
            </div>
          )}

          {(metroTab === 'notifications' || metroTab === 'general' || metroTab === 'ease') && (
            <div className="space-y-2">
              <h3 className="text-2xl font-light mb-2">
                {ctx.isFa ? 'تنظیمات سیستم' : 'System Controls'}
              </h3>
              {toggleSwitch(ctx.isFa ? 'فیلتر نور شب (Night Light)' : 'Night Light', ctx.nightLight, () => ctx.setNightLight(!ctx.nightLight))}
              {toggleSwitch(ctx.isFa ? 'ردپای اشاره‌گر ماوس' : 'Mouse Pointer Trails', ctx.pointerTrails, () => ctx.setPointerTrails(!ctx.pointerTrails))}
              {toggleSwitch(ctx.isFa ? 'خطوط مانیتور CRT' : 'CRT Scanlines', ctx.crtEnabled, () => ctx.setCrtEnabled(!ctx.crtEnabled))}
              {toggleSwitch(ctx.isFa ? 'انیمیشن بوت اصیل' : 'Authentic Boot Animation', ctx.authenticBoot, () => ctx.setAuthenticBoot(!ctx.authenticBoot))}
            </div>
          )}

          {metroTab === 'devices' && <SystemWeiDeviceMgrView ctx={ctx} startDevMgr />}
          {metroTab === 'wireless' && <NetworkMapView ctx={ctx} />}
          {metroTab === 'time' && <SoundMouseRegionView ctx={ctx} mode="clock" />}
          {(metroTab === 'onedrive' || metroTab === 'search') && (
            <div className="space-y-2 max-w-md">
              <h3 className="text-2xl font-light">{metroTab === 'onedrive' ? 'OneDrive' : 'Search & Apps'}</h3>
              <p className="text-xs text-slate-600">
                {metroTab === 'onedrive'
                  ? 'OneDrive (formerly SkyDrive) cloud sync active in Windows 8.1 Museum edition.'
                  : 'Bing Smart Search & local VFS indexing enabled across C:\\ and D:\\.'}
              </p>
            </div>
          )}

          {metroTab === 'update' && (
            <div className="space-y-3 max-w-md">
              <h3 className="text-2xl font-light">
                {ctx.win8Edition === '8' ? 'Windows Update' : 'Update and recovery'}
              </h3>
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={() => {
                  setCheckingUpdate(true);
                  window.setTimeout(() => {
                    setCheckingUpdate(false);
                    setUpdateNote(`No updates are available (${ctx.win8Edition === '8' ? 'Build 9200' : 'Build 9600'}).`);
                    playHardwarePlugChime(ctx.muted);
                  }, 1100);
                }}
                className="px-4 py-2 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                style={{ background: metroAccent }}
              >
                {checkingUpdate ? 'Checking...' : 'Check now'}
              </button>
              {updateNote && <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-xs">{updateNote}</div>}
              <div className="p-3 bg-[#F3F3F3] border border-slate-200 text-[11px] space-y-1">
                <div className="font-bold">Refresh your PC without affecting your files</div>
                <div className="text-slate-600">Use ChronoDock → Tools → Reset Desktop anytime for a clean reset.</div>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // Mode B: Classic Desktop Control Panel (Win 8 Flat Explorer w/ Fortress Defender)
  return (
    <div
      dir={ctx.isFa ? 'rtl' : 'ltr'}
      data-testid="win8-classic-control-panel"
      className="h-full w-full flex flex-col bg-white text-slate-900 text-xs overflow-hidden"
      style={{ fontFamily: ctx.isFa ? 'Vazirmatn, Tahoma, Segoe UI, sans-serif' : '"Segoe UI", Tahoma, sans-serif' }}
    >
      <div className="shrink-0 px-3 py-1.5 bg-[#F3F3F3] border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setClassicSection('home')}
            className="px-2 py-0.5 bg-white border border-slate-300 cursor-pointer font-semibold"
          >
            Control Panel
          </button>
          {classicSection !== 'home' && <span className="font-bold text-[#0072C6]">▸ {classicSection}</span>}
        </div>
        <button
          type="button"
          onClick={() => setArchMode('metro')}
          className="px-3 py-1 bg-[#0072C6] text-white text-[11px] font-semibold cursor-pointer"
        >
          {ctx.isFa ? 'تنظیمات مترو (PC Settings) →' : 'Switch to Metro PC Settings →'}
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        {classicSection === 'home' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {[
              { id: 'defender' as AeroSection, label: 'Windows Defender', node: <DefenderFortressShieldSvg size={36} /> },
              { id: 'action-center' as AeroSection, label: 'Action Center', node: <ActionCenterFlagSvg size={36} /> },
              { id: 'system' as AeroSection, label: 'System & Device Mgr', node: <AeroIcon kind="deviceManager" size={36} /> },
              { id: 'programs' as AeroSection, label: 'Programs & Features', node: <AeroIcon kind="programs" size={36} /> },
              { id: 'network' as AeroSection, label: 'Network & Sharing', node: <AeroIcon kind="networkInternet" size={36} /> },
              { id: 'power' as AeroSection, label: 'Power Options', node: <AeroIcon kind="powerOptions" size={36} /> },
              { id: 'sound' as AeroSection, label: 'Sound & Mouse', node: <AeroIcon kind="sound" size={36} /> },
              { id: 'users' as AeroSection, label: 'User Accounts', node: <AeroIcon kind="userAccounts" size={36} /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setClassicSection(item.id)}
                className="p-3 border border-transparent hover:border-[#0072C6] hover:bg-sky-50 flex flex-col items-center gap-2 cursor-pointer"
              >
                {item.node}
                <span className="font-semibold text-[11px] text-center">{item.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {classicSection !== 'defender' && (
              <button type="button" onClick={() => setClassicSection('home')} className="text-[#0072C6] font-semibold hover:underline cursor-pointer">
                ← Back to Classic Control Panel
              </button>
            )}
            {classicSection === 'defender' && <DefenderScannerEngine variant="win8" isFa={ctx.isFa} muted={ctx.muted} onBack={() => setClassicSection('home')} />}
            {classicSection === 'action-center' && <ActionCenterView ctx={ctx} onOpenDefender={() => setClassicSection('defender')} />}
            {classicSection === 'system' && <SystemWeiDeviceMgrView ctx={ctx} startDevMgr={ctx.initialSection === 'device-manager'} />}
            {classicSection === 'programs' && <ProgramsFeaturesView ctx={ctx} />}
            {classicSection === 'network' && <NetworkMapView ctx={ctx} />}
            {classicSection === 'power' && <PowerOptionsView ctx={ctx} />}
            {classicSection === 'users' && <UserAccountsAeroView ctx={ctx} />}
            {(classicSection === 'sound' || classicSection === 'clock') && <SoundMouseRegionView ctx={ctx} mode={classicSection} />}
          </div>
        )}
      </div>
    </div>
  );
};

export const AeroMetroControlPanelRouter: React.FC<AeroMetroContext> = (props) => {
  if (props.era === 'vista') return <WinVistaControlPanel {...props} />;
  if (props.era === '7') return <Win7ControlPanel {...props} />;
  return <Win8ControlPanel {...props} />;
};
