import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { ERA_THEME_VARIANTS } from '../../eras';
import { ERA_WALLPAPERS } from '../../eras/wallpapers';
import { ERA_CONFIG } from '../../kernel/eraConfig';
import { useEraSetting, useSimSetting } from '../../kernel/registry';
import { ScreensaverId, useSystem } from '../../kernel/system';
import { ERA_ORDER, EraId, IconSizeVariant } from '../../kernel/types';
import { VFS_IDS, getChildren, useVFS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const Settings: React.FC<AppWindowProps> = ({ windowId }) => {
  const era = useSystem((s) => s.era);
  const authenticBoot = useSystem((s) => s.authenticBoot);
  const xray = useSystem((s) => s.xray);
  const switchEra = useSystem((s) => s.switchEra);
  const setAuthenticBoot = useSystem((s) => s.setAuthenticBoot);
  const setXray = useSystem((s) => s.setXray);
  const startScreensaver = useSystem((s) => s.startScreensaver);
  const triggerDegauss = useSystem((s) => s.triggerDegauss);
  const setDialUpOpen = useSystem((s) => s.setDialUpOpen);
  const triggerBSOD = useSystem((s) => s.triggerBSOD);

  const close = useWindowManager((s) => s.close);
  const open = useWindowManager((s) => s.open);

  const nodes = useVFS((s) => s.nodes);
  const [eraWallpaper, setEraWallpaper] = useEraSetting(era, 'ActiveWallpaper', 'default');
  const [customWallpaper, setCustomWallpaper] = useSimSetting<string>('CustomWallpaper', '');
  const wallpaper = customWallpaper || eraWallpaper;
  const setWallpaper = (next: string) => {
    if (next.startsWith('vfs:')) {
      setCustomWallpaper(next);
      setEraWallpaper(next);
    } else {
      setCustomWallpaper('');
      setEraWallpaper(next);
    }
  };
  const variants = ERA_THEME_VARIANTS[era];
  const [themeVariant, setThemeVariant] = useEraSetting(era, 'ThemeVariant', variants[0]);

  const [iconSize, setIconSize] = useSimSetting<IconSizeVariant>('DesktopIconSize', 'medium');
  const [autoArrange, setAutoArrange] = useSimSetting<number>('AutoArrange', 0);
  const [showSeconds, setShowSeconds] = useSimSetting<number>('ShowClockSeconds', 0);
  const [nightLight, setNightLight] = useSimSetting<number>('NightLight', 0);
  const [brightness, setBrightness] = useSimSetting<number>('ScreenBrightness', 100);
  const [showGadgets, setShowGadgets] = useSimSetting<number>('ShowGadgets', 1);
  const [aeroGlass, setAeroGlass] = useSimSetting<number>('EnableAeroGlass', 1);

  // Audio & Hardware / Nostalgia settings
  const [volume, setVolume] = useSimSetting<number>('SoundVolume', 70);
  const [muted, setMuted] = useSimSetting<number>('Muted', 0);
  const [crtBezel, setCrtBezel] = useSimSetting<number>('CRTBezel', 0);
  const [crtCurvature, setCrtCurvature] = useSimSetting<number>('CRTCurvature', 1);
  const [crtScanlines, setCrtScanlines] = useSimSetting<number>('CRTScanlines', 1);
  const [enableClippy, setEnableClippy] = useSimSetting<number>('EnableClippy', 0);
  const [freezeTrail, setFreezeTrail] = useSimSetting<number>('FreezeTrailMode', 0);
  const [uacPrompt, setUacPrompt] = useSimSetting<number>('UACPrompt', 1);
  const [hddSounds, setHddSounds] = useSimSetting<number>('HDDSeekSounds', 0);

  const [screensaverChoice, setScreensaverChoice] = useState<ScreensaverId>('starfield');

  const customPictures = getChildren(nodes, VFS_IDS.pictures, era).filter(
    (n) => n.kind === 'file' && n.fileType === 'image' && n.content?.startsWith('data:image/'),
  );

  return (
    <div className="flex flex-col justify-between h-full p-4 text-xs">
      <div className="space-y-3.5 overflow-auto pr-1">
        {/* Era Switcher */}
        <div>
          <div className="font-bold mb-1">Windows Era (Temporal Hypervisor)</div>
          <select
            aria-label="Windows Era"
            value={era}
            onChange={(e) => switchEra(e.target.value as EraId)}
            className="w-full px-2 py-1 bg-white text-black border border-black/35"
          >
            {ERA_ORDER.map((id) => (
              <option key={id} value={id}>
                {ERA_CONFIG[id].label} ({ERA_CONFIG[id].year})
              </option>
            ))}
          </select>
        </div>

        {/* Wallpaper, Screensaver & Theme Variant */}
        <div className="border-t border-black/15 pt-3 space-y-2">
          <div className="font-bold">Personalization, Themes & Screensavers</div>

          <div className="flex items-center justify-between gap-2">
            <span>Desktop Wallpaper:</span>
            <select
              aria-label="Desktop Wallpaper"
              value={wallpaper}
              onChange={(e) => setWallpaper(e.target.value)}
              className="px-2 py-0.5 bg-white text-black border border-black/35 max-w-[210px]"
            >
              {ERA_WALLPAPERS[era].map((wp) => (
                <option key={wp.id} value={wp.id}>
                  {wp.label}
                </option>
              ))}
              {customPictures.map((pic) => (
                <option key={pic.id} value={`vfs:${pic.id}`}>
                  Paint: {pic.name}
                </option>
              ))}
            </select>
          </div>

          {variants.length > 1 && (
            <div className="flex items-center justify-between gap-2">
              <span>Color Scheme / Theme:</span>
              <select
                aria-label="Color Scheme"
                value={themeVariant}
                onChange={(e) => setThemeVariant(e.target.value)}
                className="px-2 py-0.5 bg-white text-black border border-black/35"
              >
                {variants.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Screensaver Selector + Preview */}
          <div className="flex items-center justify-between gap-2">
            <span>Screensaver:</span>
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Screensaver"
                data-testid="screensaver-select"
                value={screensaverChoice}
                onChange={(e) => setScreensaverChoice(e.target.value as ScreensaverId)}
                className="px-2 py-0.5 bg-white text-black border border-black/35"
              >
                <option value="starfield">3D Starfield</option>
                <option value="mystify">Mystify Polygons</option>
                <option value="logo">Bouncing Windows Logo</option>
              </select>
              <button
                type="button"
                data-testid="screensaver-preview-btn"
                onClick={() => startScreensaver(screensaverChoice)}
                className="win-btn"
              >
                Preview
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span>Brightness ({brightness}%):</span>
            <input
              type="range"
              min={35}
              max={100}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-36 cursor-pointer"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={nightLight === 1}
              onChange={(e) => setNightLight(e.target.checked ? 1 : 0)}
            />
            <span>Night Light (Warm Screen Filter)</span>
          </label>

          {(era === 'vista' || era === '7' || era === '11') && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={aeroGlass === 1}
                onChange={(e) => setAeroGlass(e.target.checked ? 1 : 0)}
              />
              <span>Enable Aero Glass / Acrylic Translucency</span>
            </label>
          )}

          {era === '7' && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showGadgets === 1}
                onChange={(e) => setShowGadgets(e.target.checked ? 1 : 0)}
              />
              <span>Show Windows 7 Desktop Gadgets</span>
            </label>
          )}
        </div>

        {/* Procedural Audio & Sound Scheme */}
        <div className="border-t border-black/15 pt-3 space-y-2">
          <div className="font-bold">Procedural Sound & Web Audio Synthesizer</div>
          <div className="flex items-center justify-between gap-2">
            <span>Master Volume ({muted === 1 ? 'Muted' : `${volume}%`}):</span>
            <div className="flex items-center gap-2">
              <input
                type="range"
                aria-label="Master Volume"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-28 cursor-pointer"
              />
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={muted === 1}
                  onChange={(e) => setMuted(e.target.checked ? 1 : 0)}
                />
                <span>Mute</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="settings-test-chime-btn"
              onClick={() => soundEngine.playStartupChime(era)}
              className="win-btn"
            >
              Play {ERA_CONFIG[era].shortLabel} Startup Chime
            </button>
            <button
              type="button"
              data-testid="settings-dialup-btn"
              onClick={() => setDialUpOpen(true)}
              className="win-btn"
            >
              56k Dial-Up Modem...
            </button>
          </div>
        </div>

        {/* Hardware Emulation & Nostalgia Layer */}
        <div className="border-t border-black/15 pt-3 space-y-2">
          <div className="font-bold">Hardware Emulation & Nostalgia Layer</div>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                data-testid="settings-crt-toggle"
                checked={crtBezel === 1}
                onChange={(e) => setCrtBezel(e.target.checked ? 1 : 0)}
              />
              <span>CRT Monitor Bezel (1985–1998 Frame)</span>
            </label>
            <button
              type="button"
              data-testid="settings-degauss-btn"
              onClick={() => {
                soundEngine.playDegauss();
                triggerDegauss();
              }}
              className="win-btn"
            >
              Degauss
            </button>
          </div>

          {crtBezel === 1 && (
            <div className="pl-5 flex items-center gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={crtScanlines === 1}
                  onChange={(e) => setCrtScanlines(e.target.checked ? 1 : 0)}
                />
                <span>CRT Scanlines</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={crtCurvature === 1}
                  onChange={(e) => setCrtCurvature(e.target.checked ? 1 : 0)}
                />
                <span>Tube Curvature</span>
              </label>
            </div>
          )}

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              data-testid="settings-clippy-toggle"
              checked={enableClippy === 1}
              onChange={(e) => setEnableClippy(e.target.checked ? 1 : 0)}
            />
            <span>Clippy Companion (Context-Aware SVG Assistant)</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              data-testid="settings-freezetrail-toggle"
              checked={freezeTrail === 1}
              onChange={(e) => setFreezeTrail(e.target.checked ? 1 : 0)}
            />
            <span>1998 "Not Responding" Window Trail Freeze Mode</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              data-testid="settings-uac-toggle"
              checked={uacPrompt === 1}
              onChange={(e) => setUacPrompt(e.target.checked ? 1 : 0)}
            />
            <span>Windows Vista UAC Secure-Desktop Prompts</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hddSounds === 1}
              onChange={(e) => setHddSounds(e.target.checked ? 1 : 0)}
            />
            <span>Retro Mechanical HDD Seek Ticks on File Writes</span>
          </label>

          <div className="pt-1">
            <button
              type="button"
              data-testid="settings-bsod-btn"
              onClick={triggerBSOD}
              className="win-btn"
            >
              Trigger Era BSOD & Boot Menu...
            </button>
          </div>
        </div>

        {/* Desktop & Taskbar */}
        <div className="border-t border-black/15 pt-3 space-y-2">
          <div className="font-bold">Desktop & Taskbar</div>
          <div className="flex items-center justify-between">
            <span>Desktop icon size:</span>
            <select
              value={iconSize}
              onChange={(e) => setIconSize(e.target.value as IconSizeVariant)}
              className="px-2 py-0.5 bg-white text-black border border-black/35"
            >
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoArrange === 1}
              onChange={(e) => setAutoArrange(e.target.checked ? 1 : 0)}
            />
            <span>Auto arrange desktop icons</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showSeconds === 1}
              onChange={(e) => setShowSeconds(e.target.checked ? 1 : 0)}
            />
            <span>Show seconds in taskbar clock</span>
          </label>
        </div>

        {/* Hypervisor Options */}
        <div className="border-t border-black/15 pt-3 space-y-2">
          <div className="font-bold">Hypervisor Options</div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={authenticBoot}
              onChange={(e) => setAuthenticBoot(e.target.checked)}
            />
            <span>Authentic Boot Sequence on era switch</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={xray}
              onChange={(e) => setXray(e.target.checked)}
            />
            <span>Design DNA X-Ray Inspector HUD</span>
          </label>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-black/15">
        <button
          type="button"
          onClick={() => open('winver')}
          className="win-btn"
        >
          About Windows...
        </button>
        <button
          type="button"
          onClick={() => void close(windowId)}
          className="win-btn min-w-[74px] font-medium"
        >
          OK
        </button>
      </div>
    </div>
  );
};
