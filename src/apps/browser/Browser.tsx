import React, { useEffect, useState } from 'react';
import { ModernBrowserShell } from '../../browser/ModernBrowserShell';
import type { ModernEraId } from '../../browser/modernBrowserTypes';
import { RetroBrowserShell } from '../../browser/RetroBrowserShell';
import type { ClassicEraId } from '../../browser/browserTypes';
import { useRealismStore } from '../../components/realismStore';
import { useUserProfile } from '../../data/eraAvatars';
import { useEraSetting, useSimSetting } from '../../kernel/registry';
import { useSystem } from '../../kernel/system';
import type { AppId } from '../../kernel/types';
import { useWindowManager } from '../../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

function isClassicEra(era: string): era is ClassicEraId {
  return era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
}

export const Browser: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const era = useSystem((s) => s.era);
  const lang = useRealismStore((s) => s.lang);
  const [muted] = useSimSetting<number>('Muted', 0);
  const [darkMode] = useSimSetting<number>('DarkMode', 0);
  const [xpTheme] = useEraSetting('xp', 'ThemeVariant', 'Luna Blue');
  const userProfile = useUserProfile();
  const [pageTitle, setPageTitle] = useState<string>('');

  const [win9xEdition, setWin9xEdition] = useState<'95' | '98'>(() => {
    try {
      const ds = document.documentElement.dataset.win9xEdition;
      if (ds === '95' || ds === '98') return ds;
      return sessionStorage.getItem('wes.win9xEdition') === '95' ? '95' : '98';
    } catch {
      return '98';
    }
  });

  const [win8Edition, setWin8Edition] = useState<'8' | '8.1'>(() => {
    try {
      const ds = document.documentElement.dataset.win8Edition;
      if (ds === '8' || ds === '8.1') return ds;
      return sessionStorage.getItem('wes.win8Edition') === '8' ? '8' : '8.1';
    } catch {
      return '8.1';
    }
  });

  useEffect(() => {
    const on9x = (e: Event) => {
      const detail = (e as CustomEvent<'95' | '98'>).detail;
      if (detail === '95' || detail === '98') setWin9xEdition(detail);
    };
    const on8 = (e: Event) => {
      const detail = (e as CustomEvent<'8' | '8.1'>).detail;
      if (detail === '8' || detail === '8.1') setWin8Edition(detail);
    };
    window.addEventListener('wes:win9x-edition', on9x);
    window.addEventListener('wes:win8-edition', on8);
    return () => {
      window.removeEventListener('wes:win9x-edition', on9x);
      window.removeEventListener('wes:win8-edition', on8);
    };
  }, []);

  const initialUrl = typeof props?.url === 'string' ? props.url : undefined;
  const navNonce = typeof props?.nonce === 'number' ? props.nonce : undefined;

  const handleLaunchApp = (target: AppId | 'floppy' | 'bios' | 'setup') => {
    const real = useRealismStore.getState();
    if (target === 'floppy') {
      real.setFloppyModalOpen(true);
      return;
    }
    if (target === 'bios') {
      real.setBiosOpen(true);
      return;
    }
    if (target === 'setup') {
      real.setSetupWizardTarget(useSystem.getState().era);
      return;
    }
    useWindowManager.getState().open(target as AppId);
  };

  // Sync authentic era browser name + active page title into Window Titlebar & Taskbar button
  useEffect(() => {
    const clean = pageTitle.trim();
    const withPage = (suffix: string) => (clean ? `${clean} - ${suffix}` : suffix);
    let nextTitle = '';
    switch (era) {
      case '1.0':
        nextTitle = 'MS-DOS Terminal · 2400 Baud BBS';
        break;
      case '3.1':
        nextTitle = clean ? `Netscape Navigator 1.0 - ${clean}` : 'Netscape Navigator 1.0';
        break;
      case '95':
        nextTitle = withPage(win9xEdition === '95' ? 'Microsoft Internet Explorer 4.0' : 'Microsoft Internet Explorer 5.0');
        break;
      case 'xp':
        nextTitle = withPage('Microsoft Internet Explorer 6');
        break;
      case 'vista':
        nextTitle = withPage('Windows Internet Explorer 7');
        break;
      case '7':
        nextTitle = withPage('Windows Internet Explorer 8');
        break;
      case '8':
        nextTitle = withPage('Internet Explorer');
        break;
      case '10':
        nextTitle = withPage('Google Chrome');
        break;
      case '11':
      default:
        nextTitle = withPage('Microsoft Edge');
        break;
    }
    useWindowManager.getState().setTitle(windowId, nextTitle);
  }, [windowId, era, win9xEdition, win8Edition, pageTitle]);

  if (isClassicEra(era)) {
    return (
      <RetroBrowserShell
        era={era}
        win9xEdition={win9xEdition}
        xpTheme={xpTheme}
        lang={lang}
        isMuted={muted === 1}
        initialUrl={initialUrl}
        userProfile={userProfile}
        onLaunchApp={handleLaunchApp}
        onTitleChange={setPageTitle}
      />
    );
  }

  return (
    <ModernBrowserShell
      era={era as ModernEraId}
      win8Edition={win8Edition}
      darkMode={darkMode === 1}
      lang={lang}
      isMuted={muted === 1}
      initialUrl={initialUrl}
      navNonce={navNonce}
      userProfile={userProfile}
      onLaunchApp={handleLaunchApp}
      onTitleChange={setPageTitle}
    />
  );
};
