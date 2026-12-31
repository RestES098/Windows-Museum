/**
 * Phase 5A-R2: Final Clean-Slate 9-Era Control Panel, Settings & Security Router
 * ZERO legacy generic fallback left anywhere! Every single era ('1.0' through '11')
 * renders its own dedicated, ground-up bespoke Control Panel / Settings experience:
 * - '1.0' | '3.1' | '95' (95 & 98 SE) -> ClassicControlPanelRouter (verified read-only)
 * - 'xp'                              -> WinXpAuthenticCP (Luna Explorer + SP2 4-Color Security Center)
 * - 'vista'                           -> WinVistaAuthenticCP (Aurora Teal Rail + 4-Pillar + Brick-Wall Defender)
 * - '7'                               -> Win7AuthenticCP (Crystal Aero + White Flag Action Center + 16-Swatch Mixer)
 * - '8' (8.0 & 8.1)                   -> Win8AuthenticCP (Dual Metro PC Settings + Classic Fortress Defender)
 * - '10'                              -> Win10AuthenticSettings (13-Cat Grid Home + Storage Sense + Flat-Shield Security + Classic CP)
 * - '11'                              -> Win11AuthenticSettings (Fluent 2 Mica + Bento Home + 6 Theme Cards + 3D-Shield Security + Classic CP)
 */
import React, { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useRealismStore } from '../components/realismStore';
import type { AppComponentProps } from '../kernel/appRegistry';
import { useEraSetting, useSimSetting } from '../kernel/registry';
import { useSystem } from '../kernel/system';
import { useWindowManager } from '../kernel/windowManager';
import { useSystemSettings } from '../system/systemSettingsStore';
import { ClassicControlPanelRouter } from './controlPanel/ClassicControlPanels';
import { Win10AuthenticSettings } from './controlPanel/Win10AuthenticSettings';
import { Win11AuthenticSettings } from './controlPanel/Win11AuthenticSettings';
import { Win7AuthenticCP } from './controlPanel/Win7AuthenticCP';
import { Win8AuthenticCP } from './controlPanel/Win8AuthenticCP';
import { WinVistaAuthenticCP } from './controlPanel/WinVistaAuthenticCP';
import { WinXpAuthenticCP } from './controlPanel/WinXpAuthenticCP';

function normalizeSection(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim().toLowerCase();
  if (!s || s === 'home') return undefined;
  if (s === 'devmgr' || s === 'device-manager') return 'device-manager';
  if (s === 'security' || s === 'security-center') return 'security-center';
  if (s === 'defender' || s === 'windowsdefender' || s === 'msascui') return 'defender';
  if (s === 'pc-settings' || s === 'ms-settings') return 'pc-settings';
  if (s === 'action-center') return 'action-center';
  if (s === 'classic-cp') return 'classic-cp';
  if (s === 'windows-update') return 'windows-update';
  if (s === 'wei') return 'wei';
  return undefined;
}

export const ControlPanelApp: React.FC<AppComponentProps> = ({ windowId, props }) => {
  const era = useSystem((s) => s.era);
  const { settings: sysSettings, update: updateSysSettings } = useSystemSettings();
  const authenticBoot = useSystem((s) => s.authenticBoot);
  const setAuthenticBoot = useSystem((s) => s.setAuthenticBoot);
  const triggerDegauss = useSystem((s) => s.triggerDegauss);

  const lang = useRealismStore((s) => s.lang);
  const setLang = useRealismStore((s) => s.setLang);
  const isFa = lang === 'fa';
  const bezelEnabled = useRealismStore((s) => s.bezelEnabled);
  const setBezelEnabled = useRealismStore((s) => s.setBezelEnabled);
  const hwAcousticsEnabled = useRealismStore((s) => s.hwAcousticsEnabled);
  const setHwAcousticsEnabled = useRealismStore((s) => s.setHwAcousticsEnabled);
  const pointerTrailsEnabled = useRealismStore((s) => s.pointerTrailsEnabled);
  const setPointerTrailsEnabled = useRealismStore((s) => s.setPointerTrailsEnabled);
  const ctrlSonarEnabled = useRealismStore((s) => s.ctrlSonarEnabled);
  const setCtrlSonarEnabled = useRealismStore((s) => s.setCtrlSonarEnabled);
  const aeroGlassTint = useRealismStore((s) => s.aeroGlassTint);
  const setAeroGlassTint = useRealismStore((s) => s.setAeroGlassTint);
  const aeroGlassAlpha = useRealismStore((s) => s.aeroGlassAlpha);
  const setAeroGlassAlpha = useRealismStore((s) => s.setAeroGlassAlpha);
  const accentColor = useRealismStore((s) => s.accentColor);
  const setAccentColor = useRealismStore((s) => s.setAccentColor);

  const [crtBezel, setCrtBezel] = useSimSetting<number>('CRTBezel', 0);
  const [nightLight, setNightLight] = useSimSetting<number>('NightLight', 0);
  const [darkMode, setDarkMode] = useSimSetting<number>('DarkMode', 0);
  const [aeroGlass, setAeroGlass] = useSimSetting<number>('EnableAeroGlass', 1);
  const [muted, setMuted] = useSimSetting<number>('Muted', 0);
  const [soundVolume, setSoundVolume] = useSimSetting<number>('SoundVolume', 70);
  const [xpVariant, setXpVariant] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');

  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => {
    try {
      return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  });
  const [win8Edition, setWin8Edition] = useState<'8' | '8.1'>(() => {
    try {
      return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
    } catch {
      return '8.1';
    }
  });

  useEffect(() => {
    const on9x = (e: Event) => {
      const ed = (e as CustomEvent<'95' | '98'>).detail;
      if (ed === '95' || ed === '98') setWin9xEdition(ed);
    };
    const on8 = (e: Event) => {
      const ed = (e as CustomEvent<'8' | '8.1'>).detail;
      if (ed === '8' || ed === '8.1') setWin8Edition(ed);
    };
    window.addEventListener('wes:win9x-edition', on9x);
    window.addEventListener('wes:win8-edition', on8);
    return () => {
      window.removeEventListener('wes:win9x-edition', on9x);
      window.removeEventListener('wes:win8-edition', on8);
    };
  }, []);

  const switchEdition9x = (next: '95' | '98') => {
    setWin9xEdition(next);
    try {
      sessionStorage.setItem('wes.win9xEdition', next);
      document.documentElement.dataset.win9xEdition = next;
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent('wes:win9x-edition', { detail: next }));
    try {
      soundEngine.unlock();
      soundEngine.playStartupChime(next);
    } catch {
      /* ignore */
    }
  };

  const switchEdition8 = (next: '8' | '8.1') => {
    setWin8Edition(next);
    try {
      sessionStorage.setItem('wes.win8Edition', next);
      document.documentElement.dataset.win8Edition = next;
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent('wes:win8-edition', { detail: next }));
    try {
      soundEngine.unlock();
      soundEngine.playStartupChime('8');
    } catch {
      /* ignore */
    }
  };

  const section = normalizeSection(props.initialSection ?? props.initialTab);

  const handleModeTitleChange = useCallback(
    (mode: 'settings' | 'pc-settings' | 'control-panel') => {
      let nextTitle = isFa ? 'کنترل پنل' : 'Control Panel';
      if (era === '1.0') {
        nextTitle = 'CONTROL.EXE';
      } else if (era === '8') {
        nextTitle =
          mode === 'control-panel'
            ? isFa
              ? 'کنترل پنل'
              : 'Control Panel'
            : isFa
              ? 'تنظیمات رایانه'
              : 'PC Settings';
      } else if (era === '10' || era === '11') {
        nextTitle =
          mode === 'control-panel'
            ? isFa
              ? 'کنترل پنل'
              : 'Control Panel'
            : isFa
              ? 'تنظیمات'
              : 'Settings';
      }
      useWindowManager.getState().setTitle(windowId, nextTitle);
    },
    [era, isFa, windowId],
  );

  useEffect(() => {
    if (era === '8') {
      const startClassic =
        section === 'defender' || section === 'device-manager' || section === 'action-center';
      handleModeTitleChange(startClassic ? 'control-panel' : 'pc-settings');
    } else if (era === '10' || era === '11') {
      handleModeTitleChange(section === 'classic-cp' ? 'control-panel' : 'settings');
    } else {
      handleModeTitleChange('control-panel');
    }
  }, [era, section, handleModeTitleChange]);

  const aeroMetroProps = {
    win8Edition,
    onChangeWin8Edition: switchEdition8,
    aeroGlassTint,
    setAeroGlassTint,
    aeroGlassAlpha,
    setAeroGlassAlpha,
    aeroGlass: aeroGlass === 1,
    setAeroGlass: (on: boolean) => setAeroGlass(on ? 1 : 0),
    accentColor,
    setAccentColor,
    crtEnabled: crtBezel === 1,
    setCrtEnabled: (on: boolean) => setCrtBezel(on ? 1 : 0),
    onTriggerDegauss: triggerDegauss,
    nightLight: nightLight === 1,
    setNightLight: (on: boolean) => setNightLight(on ? 1 : 0),
    pointerTrails: pointerTrailsEnabled,
    setPointerTrails: setPointerTrailsEnabled,
    authenticBoot,
    setAuthenticBoot,
    isFa,
    setLang,
    muted: muted === 1,
    setMuted: (m: boolean) => setMuted(m ? 1 : 0),
    soundVolume,
    setSoundVolume,
    initialSection: section,
    onModeTitleChange: handleModeTitleChange,
  };

  const win8Props = {
    ...aeroMetroProps,
    accentColor: sysSettings.win8Accent,
    setAccentColor: (hex: string) => updateSysSettings({ win8Accent: hex }),
  };

  const modernBaseProps = {
    darkMode: darkMode === 1,
    setDarkMode: (on: boolean) => setDarkMode(on ? 1 : 0),
    crtEnabled: crtBezel === 1,
    setCrtEnabled: (on: boolean) => setCrtBezel(on ? 1 : 0),
    onTriggerDegauss: triggerDegauss,
    nightLight: nightLight === 1,
    setNightLight: (on: boolean) => setNightLight(on ? 1 : 0),
    pointerTrails: pointerTrailsEnabled,
    setPointerTrails: setPointerTrailsEnabled,
    authenticBoot,
    setAuthenticBoot,
    isFa,
    setLang,
    muted: muted === 1,
    setMuted: (m: boolean) => setMuted(m ? 1 : 0),
    soundVolume,
    setSoundVolume,
    initialSection: section,
    onModeTitleChange: handleModeTitleChange,
  };

  const win10Props = {
    ...modernBaseProps,
    accentColor: sysSettings.win10Accent,
    setAccentColor: (hex: string) => {
      updateSysSettings({ win10Accent: hex });
      useRealismStore.getState().setAccentColor(hex);
    },
  };

  const win11Props = {
    ...modernBaseProps,
    accentColor: sysSettings.win11Accent,
    setAccentColor: (hex: string) => {
      updateSysSettings({ win11Accent: hex });
      useRealismStore.getState().setAccentColor(hex);
    },
  };

  const renderByEra = () => {
    switch (era) {
      case '1.0':
      case '3.1':
      case '95':
        return (
          <ClassicControlPanelRouter
            era={era}
            win9xEdition={win9xEdition}
            onChangeWin9xEdition={switchEdition9x}
            xpVariant={xpVariant}
            onChangeXpVariant={setXpVariant}
            isFa={isFa}
            setLang={setLang}
            muted={muted === 1}
            setMuted={(m) => setMuted(m ? 1 : 0)}
            soundVolume={soundVolume}
            setSoundVolume={setSoundVolume}
            crtEnabled={crtBezel === 1}
            setCrtEnabled={(on) => setCrtBezel(on ? 1 : 0)}
            bezelEnabled={bezelEnabled}
            setBezelEnabled={setBezelEnabled}
            onTriggerDegauss={triggerDegauss}
            nightLight={nightLight === 1}
            setNightLight={(on) => setNightLight(on ? 1 : 0)}
            pointerTrails={pointerTrailsEnabled}
            setPointerTrails={setPointerTrailsEnabled}
            ctrlSonar={ctrlSonarEnabled}
            setCtrlSonar={setCtrlSonarEnabled}
            authenticBoot={authenticBoot}
            setAuthenticBoot={setAuthenticBoot}
            hwAcoustics={hwAcousticsEnabled}
            setHwAcoustics={setHwAcousticsEnabled}
            initialSection={section}
          />
        );
      case 'xp':
        return (
          <WinXpAuthenticCP
            xpVariant={xpVariant}
            onChangeXpVariant={setXpVariant}
            isFa={isFa}
            setLang={setLang}
            muted={muted === 1}
            setMuted={(m) => setMuted(m ? 1 : 0)}
            soundVolume={soundVolume}
            setSoundVolume={setSoundVolume}
            crtEnabled={crtBezel === 1}
            setCrtEnabled={(on) => setCrtBezel(on ? 1 : 0)}
            onTriggerDegauss={triggerDegauss}
            nightLight={nightLight === 1}
            setNightLight={(on) => setNightLight(on ? 1 : 0)}
            pointerTrails={pointerTrailsEnabled}
            setPointerTrails={setPointerTrailsEnabled}
            authenticBoot={authenticBoot}
            setAuthenticBoot={setAuthenticBoot}
            initialSection={section}
          />
        );
      case 'vista':
        return <WinVistaAuthenticCP {...aeroMetroProps} />;
      case '7':
        return <Win7AuthenticCP {...aeroMetroProps} />;
      case '8':
        return <Win8AuthenticCP {...win8Props} />;
      case '10':
        return <Win10AuthenticSettings {...win10Props} />;
      case '11':
      default:
        return <Win11AuthenticSettings {...win11Props} />;
    }
  };

  return (
    <div
      data-testid="control-panel-app"
      className="h-full w-full min-h-0 flex flex-col overflow-hidden"
    >
      {renderByEra()}
    </div>
  );
};
